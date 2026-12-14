import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

const JHOSTON_TENANT_ID = TENANTS.jhoston.id;

interface LancarValesBody {
  data_referencia: string;
  quem_pagou: string;
  observacao?: string;
  itens: Array<{
    nome_trabalhador: string;
    valor: number;
  }>;
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .select('id, nome_trabalhador, valor_monetario, status, data_referencia, observacao, created_at')
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('tipo_lancamento', 'VALE')
      .neq('status', 'DESCARTADO')
      .order('data_referencia', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) {
      return NextResponse.json({ vales: [], error: error.message }, { status: 500 });
    }
    return NextResponse.json({ vales: data || [] });
  } catch (err) {
    console.error('[GET /api/vales-v2]', err);
    return NextResponse.json({ vales: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LancarValesBody;
    if (!body.data_referencia || !body.itens?.length) {
      return NextResponse.json(
        { error: 'Data e ao menos um funcionário são obrigatórios.' },
        { status: 400 }
      );
    }

    const pagador = body.quem_pagou?.trim() || 'Patrícia';
    const registros = body.itens
      .filter((i) => Number(i.valor) > 0 && i.nome_trabalhador.trim())
      .map((i) => ({
        tenant_id: JHOSTON_TENANT_ID,
        nome_trabalhador: i.nome_trabalhador.trim(),
        tipo_lancamento: 'VALE',
        fracao_dia: 0,
        valor_monetario: Number(Number(i.valor).toFixed(2)),
        status: 'VALIDADO',
        data_referencia: body.data_referencia,
        observacao: [
          `VALE PIX (${pagador})`,
          body.observacao?.trim() || null,
        ]
          .filter(Boolean)
          .join(' | '),
      }));

    if (registros.length === 0) {
      return NextResponse.json({ error: 'Informe um valor maior que zero.' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .insert(registros)
      .select('id, nome_trabalhador, valor_monetario, data_referencia, status');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, inseridos: data || [] });
  } catch (err) {
    console.error('[POST /api/vales-v2]', err);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id obrigatório' }, { status: 400 });
    const { error } = await supabaseAdmin
      .from('lancamentos_financeiros')
      .update({ status: 'DESCARTADO' })
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('id', id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/vales-v2]', err);
    return NextResponse.json({ error: 'Erro ao excluir' }, { status: 500 });
  }
}
