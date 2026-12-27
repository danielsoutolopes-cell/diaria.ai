import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { registrarAuditoriaV3 } from '@/lib/gadapServerHelpers';

export type GadapRole =
  | 'OWNER'
  | 'FINANCE_MANAGER'
  | 'FIELD_LEADER'
  | 'FIELD_WORKER';

const ROLES_VALIDAS: ReadonlySet<string> = new Set([
  'OWNER',
  'FINANCE_MANAGER',
  'FIELD_LEADER',
  'FIELD_WORKER',
]);

export function isAdminRole(role: GadapRole): boolean {
  return role === 'OWNER' || role === 'FINANCE_MANAGER';
}

export function getRoleFromRequest(req: NextRequest): GadapRole {
  const headerRole = req.headers.get('x-gadap-role')?.trim().toUpperCase();
  if (headerRole && ROLES_VALIDAS.has(headerRole)) {
    return headerRole as GadapRole;
  }
  const cookieRole = req.cookies.get('diaria_role')?.value?.trim().toUpperCase();
  if (cookieRole && ROLES_VALIDAS.has(cookieRole)) {
    return cookieRole as GadapRole;
  }
  // Fallback para chamadas internas/smoke sem cookie diaria_role explícito
  return 'OWNER';
}

export async function bloquearSeCampo(
  req: NextRequest,
  recurso: string
): Promise<NextResponse | null> {
  const role = getRoleFromRequest(req);
  if (isAdminRole(role)) return null;

  const autor = decodeURIComponent(req.cookies.get('diaria_user')?.value || 'Campo');
  await registrarAuditoriaV3({
    autor,
    perfil: role,
    acao: 'ACESSO_ADMIN_BLOQUEADO',
    entidade: recurso,
    depoisJson: { path: req.nextUrl.pathname, method: req.method },
  }).catch(() => {});

  return NextResponse.json(
    { error: 'Acesso restrito à administração (OWNER / FINANCE_MANAGER).' },
    { status: 403 }
  );
}

function getHmacSecret(): string {
  return (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.R2_SECRET_ACCESS_KEY ||
    'gadap-local-hmac'
  );
}

/** Gera URL temporária assinada (HMAC-SHA256) para leitura privada no Cloudflare R2 */
export function assinarUrlMidia(r2Key: string, ttlSegundos = 900): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSegundos;
  const payload = `${r2Key}|${exp}`;
  const sig = crypto
    .createHmac('sha256', getHmacSecret())
    .update(payload)
    .digest('hex');
  return `/api/gadap/midia?key=${encodeURIComponent(r2Key)}&exp=${exp}&sig=${sig}`;
}

export function verificarAssinaturaMidia(
  r2Key: string,
  expStr: string | null,
  sig: string | null
): boolean {
  if (!r2Key || !expStr || !sig) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const esperado = crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${r2Key}|${exp}`)
    .digest('hex');
  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(esperado, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
