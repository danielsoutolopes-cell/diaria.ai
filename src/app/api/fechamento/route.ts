import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

const JHOSTON_TENANT_ID = TENANTS.jhoston.id;

interface RegistrarPagamentoBody {
  nome_trabalhador: string;
  funcionario_id?: string | null;
  data_pagamento: string;
  periodo_inicio?: string | null;
  periodo_fim?: string | null;
  quem_pagou: string;
  forma_pagamento: string;
  dias_pagos: number;
  valor_diarias: number;
  valor_vales: number;
  valor_adiantamentos: number;
  valor_pago: number;
  observacao?: string;
  lancamentos_ids: string[];
  adiantamentos_ids: string[];
}

export async function GET(req: NextRequest) {
  try {
    const inicio = req.nextUrl.searchParams.get('inicio');
    const fim = req.nextUrl.searchParams.get('fim');

    let qLanc = supabaseAdmin
      .from('lancamentos_financeiros')
      .select(
        'id, obra_id, nome_trabalhador, tipo_lancamento, fracao_dia, valor_monetario, status, data_referencia, obras_config(nome)'
      )
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .in('status', ['VALIDADO', 'PENDENTE']);

    if (inicio) qLanc = qLanc.gte('data_referencia', inicio);
    if (fim) qLanc = qLanc.lte('data_referencia', fim);

    const [
      { data: lancs },
      { data: funcs },
      { data: advs },
      { data: caixinha },
      { data: historico },
    ] = await Promise.all([
      qLanc,
      supabaseAdmin
        .from('funcionarios_obra')
        .select('id, nome_trabalhador, chave_pix, telefone')
        .eq('tenant_id', JHOSTON_TENANT_ID),
      supabaseAdmin
        .from('adiantamentos_diarias')
        .select('id, funcionario_id, quantidade_restante, valor_unitario')
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .eq('status', 'ATIVO'),
      supabaseAdmin
        .from('caixinha_movimentacoes')
        .select('obra_nome, tipo, valor')
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .eq('tipo', 'NOTA_DESPESA'),
      supabaseAdmin
        .from('pagamentos_folha')
        .select('*')
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .order('data_pagamento', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(60),
    ]);

    const mapaFunc = new Map<string, { id: string; chave_pix: string | null; telefone: string | null }>();
    const mapaFuncPorId = new Map<string, string>();
    for (const f of funcs || []) {
      mapaFunc.set(f.nome_trabalhador.trim().toLowerCase(), {
        id: f.id,
        chave_pix: f.chave_pix,
        telefone: f.telefone,
      });
      mapaFuncPorId.set(f.id, f.nome_trabalhador);
    }

    const porFunc = new Map<
      string,
      {
        nome_trabalhador: string;
        funcionario_id: string | null;
        chave_pix: string | null;
        telefone: string | null;
        dias: number;
        bruto_diarias: number;
        total_vales: number;
        total_adiantamentos: number;
        liquido: number;
        lancamentos_ids: string[];
        adiantamentos_ids: string[];
      }
    >();

    const porObra = new Map<
      string,
      { obra: string; dias: number; diarias: number; caixinha: number; total: number }
    >();

    for (const l of lancs || []) {
      const nome = (l.nome_trabalhador || '').trim();
      if (!nome) continue;
      const chave = nome.toLowerCase();
      if (!porFunc.has(chave)) {
        const info = mapaFunc.get(chave);
        porFunc.set(chave, {
          nome_trabalhador: nome,
          funcionario_id: info?.id || null,
          chave_pix: info?.chave_pix || null,
          telefone: info?.telefone || null,
          dias: 0,
          bruto_diarias: 0,
          total_vales: 0,
          total_adiantamentos: 0,
          liquido: 0,
          lancamentos_ids: [],
          adiantamentos_ids: [],
        });
      }
      const acc = porFunc.get(chave)!;
      acc.lancamentos_ids.push(l.id);

      if (l.tipo_lancamento === 'PONTO') {
        acc.dias += Number(l.fracao_dia || 0);
        acc.bruto_diarias += Number(l.valor_monetario || 0);

        const obraRel = l.obras_config as unknown as { nome?: string } | null;
        const nomeObra = obraRel?.nome || 'GERAL';
        if (!porObra.has(nomeObra)) {
          porObra.set(nomeObra, { obra: nomeObra, dias: 0, diarias: 0, caixinha: 0, total: 0 });
        }
        const ob = porObra.get(nomeObra)!;
        ob.dias += Number(l.fracao_dia || 0);
        ob.diarias += Number(l.valor_monetario || 0);
      } else if (l.tipo_lancamento === 'VALE') {
        acc.total_vales += Number(l.valor_monetario || 0);
      }
    }

    for (const adv of advs || []) {
      const nome = mapaFuncPorId.get(adv.funcionario_id);
      if (!nome) continue;
      const acc = porFunc.get(nome.trim().toLowerCase());
      if (!acc) continue;
      const valAdv = Number(adv.quantidade_restante || 0) * Number(adv.valor_unitario || 0);
      acc.total_adiantamentos += valAdv;
      acc.adiantamentos_ids.push(adv.id);
    }

    for (const c of caixinha || []) {
      const nomeObra = (c.obra_nome || 'GERAL').toUpperCase();
      if (!porObra.has(nomeObra)) {
        porObra.set(nomeObra, { obra: nomeObra, dias: 0, diarias: 0, caixinha: 0, total: 0 });
      }
      porObra.get(nomeObra)!.caixinha += Number(c.valor || 0);
    }

    const aPagar = Array.from(porFunc.values())
      .map((item) => ({
        ...item,
        dias: Number(item.dias.toFixed(2)),
        bruto_diarias: Number(item.bruto_diarias.toFixed(2)),
        total_vales: Number(item.total_vales.toFixed(2)),
        total_adiantamentos: Number(item.total_adiantamentos.toFixed(2)),
        liquido: Number(
          (item.bruto_diarias - item.total_vales - item.total_adiantamentos).toFixed(2)
        ),
      }))
      .sort((a, b) => b.liquido - a.liquido);

    const custoObras = Array.from(porObra.values())
      .map((o) => ({
        ...o,
        dias: Number(o.dias.toFixed(2)),
        diarias: Number(o.diarias.toFixed(2)),
        caixinha: Number(o.caixinha.toFixed(2)),
        total: Number((o.diarias + o.caixinha).toFixed(2)),
      }))
      .sort((a, b) => b.total - a.total);

    return NextResponse.json({
      aPagar,
      custoObras,
      historico: historico || [],
    });
  } catch (err) {
    console.error('[GET /api/fechamento]', err);
    return NextResponse.json({ aPagar: [], custoObras: [], historico: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RegistrarPagamentoBody;
    if (!body.nome_trabalhador || !body.lancamentos_ids?.length) {
      return NextResponse.json(
        { error: 'Funcionário e lançamentos são obrigatórios.' },
        { status: 400 }
      );
    }

    // 1. Marcar lançamentos como LIQUIDADO
    const { error: errUpd } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .update({ status: 'LIQUIDADO' })
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .in('id', body.lancamentos_ids);

    if (errUpd) {
      return NextResponse.json({ error: errUpd.message }, { status: 500 });
    }

    // 2. Quitar adiantamentos incluídos
    if (body.adiantamentos_ids?.length) {
      await supabaseAdmin
        .from('adiantamentos_diarias')
        .update({ quantidade_restante: 0, status: 'QUITADO' })
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .in('id', body.adiantamentos_ids);
    }

    // 3. Registrar no histórico oficial (pagamentos_folha)
    const { data: pag, error: errPag } = await supabaseAdmin
      .from('pagamentos_folha')
      .insert({
        tenant_id: JHOSTON_TENANT_ID,
        funcionario_id: body.funcionario_id || null,
        nome_trabalhador: body.nome_trabalhador,
        data_pagamento: body.data_pagamento,
        periodo_inicio: body.periodo_inicio || null,
        periodo_fim: body.periodo_fim || null,
        quem_pagou: body.quem_pagou || 'Patrícia',
        forma_pagamento: body.forma_pagamento || 'PIX',
        dias_pagos: body.dias_pagos || 0,
        valor_diarias: body.valor_diarias || 0,
        valor_vales: body.valor_vales || 0,
        valor_adiantamentos: body.valor_adiantamentos || 0,
        valor_pago: body.valor_pago || 0,
        observacao: body.observacao?.trim() || null,
        lancamentos_ids: body.lancamentos_ids,
        adiantamentos_ids: body.adiantamentos_ids || [],
        estornado: false,
      })
      .select('*')
      .single();

    if (errPag) {
      console.warn('[POST /api/fechamento] tabela pagamentos_folha:', errPag.message);
    }

    return NextResponse.json({ ok: true, pagamento: pag || null });
  } catch (err) {
    console.error('[POST /api/fechamento]', err);
    return NextResponse.json({ error: 'Erro interno ao registrar pagamento.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id: string; estornar?: boolean };
    if (!body.id || !body.estornar) {
      return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
    }

    const { data: pag } = await supabaseAdmin
      .from('pagamentos_folha')
      .select('id, lancamentos_ids')
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('id', body.id)
      .single();

    if (!pag) {
      return NextResponse.json({ error: 'Pagamento não encontrado.' }, { status: 404 });
    }

    const ids = Array.isArray(pag.lancamentos_ids) ? (pag.lancamentos_ids as string[]) : [];
    if (ids.length > 0) {
      await supabaseAdmin
        .from('lancamentos_financeiros')
        .update({ status: 'VALIDADO' })
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .in('id', ids);
    }

    await supabaseAdmin
      .from('pagamentos_folha')
      .update({ estornado: true })
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('id', body.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[PATCH /api/fechamento]', err);
    return NextResponse.json({ error: 'Erro ao estornar.' }, { status: 500 });
  }
}
