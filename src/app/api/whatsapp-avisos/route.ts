import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

const JHOSTON_TENANT_ID = TENANTS.jhoston.id;

export interface WhatsAppAvisoRow {
  id: string;
  mensagem_id: string | null;
  remetente: string;
  grupo_jid: string | null;
  texto: string | null;
  tem_midia: boolean;
  lido: boolean;
  recebido_em: string;
}

export async function GET(req: NextRequest) {
  try {
    const apenasNaoLidos = req.nextUrl.searchParams.get('nao_lidos') === '1';
    let query = supabaseAdmin
      .from('whatsapp_avisos')
      .select('id, mensagem_id, remetente, grupo_jid, texto, tem_midia, lido, recebido_em')
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .order('recebido_em', { ascending: false })
      .limit(50);

    if (apenasNaoLidos) {
      query = query.eq('lido', false);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ avisos: [], naoLidos: 0, error: error.message }, { status: 200 });
    }

    const avisos = (data || []) as WhatsAppAvisoRow[];
    const naoLidos = avisos.filter((a) => !a.lido).length;
    return NextResponse.json({ avisos, naoLidos });
  } catch (err) {
    console.error('[GET /api/whatsapp-avisos]', err);
    return NextResponse.json({ avisos: [], naoLidos: 0 }, { status: 200 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: string; marcarTodos?: boolean; lido?: boolean };
    const novoLido = body.lido ?? true;

    if (body.marcarTodos) {
      const { error } = await supabaseAdmin
        .from('whatsapp_avisos')
        .update({ lido: novoLido })
        .eq('tenant_id', JHOSTON_TENANT_ID)
        .eq('lido', !novoLido);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (!body.id) {
      return NextResponse.json({ error: 'id obrigatório' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('whatsapp_avisos')
      .update({ lido: novoLido })
      .eq('tenant_id', JHOSTON_TENANT_ID)
      .eq('id', body.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[PATCH /api/whatsapp-avisos]', err);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
