import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { assinarUrlMidia, verificarAssinaturaMidia } from '@/lib/gadapAuth';
import { GADAP_COMPANY_ID, getErrorMessage } from '@/lib/gadapServerHelpers';
import { downloadPrivateFromR2, uploadGadapPrivateToR2 } from '@/services/r2Storage';

export const dynamic = 'force-dynamic';

interface MidiaPostBody {
  base64: string;
  tipo: 'INICIO' | 'FIM' | 'NOTA';
  batch_id?: string;
  expense_request_id?: string;
  enviado_por?: string;
  latitude?: number | null;
  longitude?: number | null;
  file_name?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as MidiaPostBody;
    if (!body.base64 || !body.tipo) {
      return NextResponse.json(
        { error: 'Imagem (base64) e tipo são obrigatórios.' },
        { status: 400 }
      );
    }

    const matchMime = body.base64.match(/^data:([^;]+);base64,/);
    const contentType = matchMime?.[1] || 'image/jpeg';
    const cleanBase64 = body.base64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');

    const subpasta = body.tipo === 'INICIO' ? 'inicio' : body.tipo === 'FIM' ? 'fim' : 'nota';
    const ext = contentType.includes('png') ? 'png' : 'jpg';
    const upload = await uploadGadapPrivateToR2(
      buffer,
      GADAP_COMPANY_ID,
      subpasta,
      body.file_name || `${subpasta}-${Date.now()}.${ext}`,
      contentType
    );

    if (!upload.success) {
      return NextResponse.json(
        { error: upload.error || 'Falha no upload privado para o R2.' },
        { status: 500 }
      );
    }

    if ((body.tipo === 'INICIO' || body.tipo === 'FIM') && body.batch_id) {
      await supabaseAdmin.from('field_time_worksite_day_photos').insert({
        company_id: GADAP_COMPANY_ID,
        batch_id: body.batch_id,
        tipo_foto: body.tipo,
        r2_key: upload.key,
        enviado_por: body.enviado_por || 'Líder',
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        selo_geo: body.latitude ? 'DENTRO_OBRA' : 'SEM_GPS',
      });

      const statusCol = body.tipo === 'INICIO' ? 'foto_inicio_status' : 'foto_fim_status';
      await supabaseAdmin
        .from('field_time_attendance_batches')
        .update({ [statusCol]: 'OK' })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.batch_id);
    }

    if (body.tipo === 'NOTA' && body.expense_request_id) {
      await supabaseAdmin
        .from('field_time_expense_requests')
        .update({ nota_r2_key: upload.key })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.expense_request_id);
    }

    return NextResponse.json({
      ok: true,
      r2_key: upload.key,
      signedUrl: assinarUrlMidia(upload.key, 900),
    });
  } catch (err) {
    console.error('[POST /api/gadap/midia]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const sp = req.nextUrl.searchParams;
  const key = sp.get('key') || '';
  const exp = sp.get('exp');
  const sig = sp.get('sig');

  if (!key.startsWith('gadap-ponto-diario/')) {
    return NextResponse.json({ error: 'Chave inválida.' }, { status: 400 });
  }
  if (!verificarAssinaturaMidia(key, exp, sig)) {
    return NextResponse.json(
      { error: 'URL temporária inválida ou expirada.' },
      { status: 403 }
    );
  }

  const obj = await downloadPrivateFromR2(key);
  if (!obj) {
    return NextResponse.json({ error: 'Mídia não encontrada.' }, { status: 404 });
  }

  return new NextResponse(Buffer.from(obj.bytes), {
    status: 200,
    headers: {
      'Content-Type': obj.contentType,
      'Cache-Control': 'private, max-age=300',
    },
  });
}
