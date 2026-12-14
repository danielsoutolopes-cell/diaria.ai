import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

const JHOSTON_TENANT_ID = TENANTS.jhoston.id;

interface WhatsAppImageMessage {
  caption?: string;
}

interface WhatsAppWebhookBody {
  messageId?: string;
  id?: string;
  from?: string;
  participant?: string;
  pushName?: string;
  text?: string;
  message?: string | { imageMessage?: WhatsAppImageMessage };
  imageMessage?: WhatsAppImageMessage;
  base64?: string;
  mediaUrl?: string;
  url?: string;
  data?: {
    key?: {
      id?: string;
      remoteJid?: string;
      participant?: string;
      fromMe?: boolean;
    };
    pushName?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
      imageMessage?: WhatsAppImageMessage;
      documentMessage?: { caption?: string; fileName?: string };
      audioMessage?: Record<string, unknown>;
    };
    base64?: string;
    mediaUrl?: string;
  };
}

const processedIds = new Set<string>();

/**
 * Webhook WhatsApp — Modo Radar (Jhoston Revest v2.0)
 * Não executa IA nem cria lançamentos automáticos.
 * Apenas registra um aviso leve em `whatsapp_avisos` para notificar a equipe no painel.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as WhatsAppWebhookBody;

    if (body?.data?.key?.fromMe) {
      return NextResponse.json({ status: 'ignored', reason: 'fromMe' });
    }

    const messageId =
      body?.data?.key?.id || body?.messageId || body?.id || `msg-${Date.now()}`;

    if (processedIds.has(messageId)) {
      return NextResponse.json({ status: 'duplicate', messageId });
    }
    processedIds.add(messageId);
    if (processedIds.size > 1000) {
      const first = processedIds.values().next().value;
      if (first) processedIds.delete(first);
    }

    const remoteJid = body?.data?.key?.remoteJid || body?.from || '';
    const participant =
      body?.data?.key?.participant || body?.participant || remoteJid;
    const numeroLimpo = participant.replace(/[^0-9]/g, '');
    const pushName = body?.data?.pushName || body?.pushName || '';
    const remetente = pushName
      ? `${pushName}${numeroLimpo ? ` (${numeroLimpo.slice(-4)})` : ''}`
      : numeroLimpo || 'Grupo Jhoston';

    const msgObj =
      typeof body?.message === 'object' && body.message !== null
        ? body.message
        : undefined;
    const imageMsg =
      body?.data?.message?.imageMessage ||
      msgObj?.imageMessage ||
      body?.imageMessage;
    const docMsg = body?.data?.message?.documentMessage;
    const audioMsg = body?.data?.message?.audioMessage;

    const temMidia = Boolean(
      imageMsg ||
        docMsg ||
        audioMsg ||
        body?.data?.base64 ||
        body?.base64 ||
        body?.data?.mediaUrl ||
        body?.mediaUrl ||
        body?.url
    );

    const textoBruto =
      body?.data?.message?.conversation ||
      body?.data?.message?.extendedTextMessage?.text ||
      imageMsg?.caption ||
      docMsg?.caption ||
      body?.text ||
      (typeof body?.message === 'string' ? body.message : '') ||
      (audioMsg
        ? '[Áudio recebido no grupo]'
        : docMsg
          ? `[Documento: ${docMsg.fileName || 'arquivo'}]`
          : temMidia
            ? '[Imagem / Comprovante recebido no grupo]'
            : '');

    if (!textoBruto && !temMidia) {
      return NextResponse.json({ status: 'ignored', reason: 'empty' });
    }

    const { error } = await supabaseAdmin.from('whatsapp_avisos').insert({
      tenant_id: JHOSTON_TENANT_ID,
      mensagem_id: messageId,
      remetente,
      grupo_jid: remoteJid || null,
      texto: textoBruto.slice(0, 2000),
      tem_midia: temMidia,
      lido: false,
      recebido_em: new Date().toISOString(),
    });

    if (error) {
      console.error('[WEBHOOK RADAR] Erro ao gravar whatsapp_avisos:', error);
      return NextResponse.json({ status: 'error', error: error.message }, { status: 200 });
    }

    return NextResponse.json({
      status: 'success',
      mode: 'RADAR_ONLY',
      remetente,
      temMidia,
    });
  } catch (err) {
    console.error('[WEBHOOK RADAR] Exceção:', err);
    return NextResponse.json({ status: 'error' }, { status: 200 });
  }
}
