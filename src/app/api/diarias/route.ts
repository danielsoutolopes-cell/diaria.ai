import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

const JHOSTON_TENANT_ID = TENANTS.jhoston.id;

export type TipoDiariaV2 =
  | 'CHEIA'
  | 'MEIA'
  | 'CHUVA'
  | 'VIAGEM'
  | 'BONIFICADA_2X'
  | 'BONIFICADA_3X';

interface LancarDiariasBody {
  obra_id: string;
  data_referencia: string;
  tipo_diaria: TipoDiariaV2;
  motorista?: boolean;
  observacao?: string;
  funcionarios: Array<{
    id: string;
    nome_trabalhador: string;
    motorista?: boolean;
  }>;
}

export async function GET(req: NextRequest) {
  try {
    const limite = Number(req.nextUrl.searchParams.get('limit') || 120);
    const dataInicio = req.nextUrl.searchParams.get('inicio');
    const dataFim = req.nextUrl.searchParams.get('fim');

    let query = supabaseAdmin
      .from('lancamentos_financeiros')
      .select(
        'id, obra_id, nome_trabalhador, fracao_dia, valor_monetario, status, data_referencia, observacao, created_at, obras_config(nome, tipo_obra)'
      )
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('tipo_lancamento', 'PONTO')
      .neq('status', 'DESCARTADO')
      .order('data_referencia', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(Math.min(limite, 400));

    if (dataInicio) query = query.gte('data_referencia', dataInicio);
    if (dataFim) query = query.lte('data_referencia', dataFim);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ diarias: [], error: error.message }, { status: 500 });
    }

    return NextResponse.json({ diarias: data || [] });
  } catch (err) {
    console.error('[GET /api/diarias]', err);
    return NextResponse.json({ diarias: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LancarDiariasBody;
    if (!body.obra_id || !body.data_referencia || !body.funcionarios?.length) {
      return NextResponse.json(
        { error: 'Obra, data e ao menos um funcionário são obrigatórios.' },
        { status: 400 }
      );
    }

    const [{ data: obra }, { data: funcs }] = await Promise.all([
      supabaseAdmin
        .from('obras_config')
        .select('id, nome, tipo_obra')
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .eq('id', body.obra_id)
        .single(),
      supabaseAdmin
        .from('funcionarios_obra')
        .select('id, nome_trabalhador, valor_diaria, valor_diaria_piscina, valor_diaria_obra')
        .eq('tenant_id', JHOSTON_TENANT_ID),
    ]);

    if (!obra) {
      return NextResponse.json({ error: 'Obra não encontrada.' }, { status: 404 });
    }

    const isObraCivil = obra.tipo_obra === 'OBRA_CIVIL';
    const mapaFunc = new Map(
      (funcs || []).map((f) => [f.id, f])
    );

    const registros = body.funcionarios.map((item) => {
      const f = mapaFunc.get(item.id);
      const diariaBase = isObraCivil
        ? Number(f?.valor_diaria_obra ?? f?.valor_diaria ?? 180)
        : Number(f?.valor_diaria_piscina ?? f?.valor_diaria ?? 150);

      let fracao = 1.0;
      let valor = diariaBase;
      let rotulo = 'DIÁRIA CHEIA';

      const isMotorista = Boolean(item.motorista ?? body.motorista);

      switch (body.tipo_diaria) {
        case 'MEIA':
          fracao = 0.5;
          valor = Number((diariaBase * 0.5).toFixed(2));
          rotulo = '1/2 DIÁRIA';
          break;
        case 'CHUVA':
          fracao = 1.0;
          valor = 120.0;
          rotulo = 'CHUVA';
          break;
        case 'VIAGEM':
          fracao = 1.0;
          valor = isMotorista ? diariaBase : 150.0;
          rotulo = isMotorista ? 'VIAGEM (MOTORISTA)' : 'VIAGEM';
          break;
        case 'BONIFICADA_2X':
          fracao = 2.0;
          valor = Number((diariaBase * 2).toFixed(2));
          rotulo = 'DIÁRIA 2x';
          break;
        case 'BONIFICADA_3X':
          fracao = 3.0;
          valor = Number((diariaBase * 3).toFixed(2));
          rotulo = 'DIÁRIA 3x';
          break;
        default:
          fracao = 1.0;
          valor = diariaBase;
          rotulo = 'DIÁRIA CHEIA';
      }

      const obsFinal = [
        rotulo,
        body.observacao?.trim() || null,
        `obra=${obra.nome}`,
      ]
        .filter(Boolean)
        .join(' | ');

      return {
        tenant_id: JHOSTON_TENANT_ID,
        obra_id: obra.id,
        nome_trabalhador: item.nome_trabalhador,
        tipo_lancamento: 'PONTO',
        fracao_dia: fracao,
        valor_monetario: valor,
        status: 'VALIDADO',
        data_referencia: body.data_referencia,
        observacao: obsFinal,
      };
    });

    const { data: inserted, error } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .insert(registros)
      .select('id, nome_trabalhador, data_referencia, fracao_dia, valor_monetario, status');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, inseridos: inserted || [] });
  } catch (err) {
    console.error('[POST /api/diarias]', err);
    return NextResponse.json({ error: 'Erro interno ao salvar diárias.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id obrigatório' }, { status: 400 });
    }
    const { error } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .update({ status: 'DESCARTADO' })
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/diarias]', err);
    return NextResponse.json({ error: 'Erro ao excluir.' }, { status: 500 });
  }
}
