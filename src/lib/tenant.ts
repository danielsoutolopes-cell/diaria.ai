export type TenantSlug = 'jhoston';

export interface TenantConfig {
  id: string;
  slug: TenantSlug;
  nome: string;
  razaoSocial: string;
  subtitulo: string;
  modo: 'DIARISTA';
  corPrimaria: string;
  badge: string;
}

export const TENANTS: Record<TenantSlug, TenantConfig> = {
  jhoston: {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'jhoston',
    nome: 'Jhoston Revest',
    razaoSocial: 'JHOSTON REVEST',
    subtitulo: 'Diárias, Vales & Caixinha',
    modo: 'DIARISTA',
    corPrimaria: 'emerald',
    badge: 'Jhoston',
  },
};

export const TENANT_COOKIE_NAME = 'ponto_patricia_tenant';
export const TENANT_STORAGE_KEY = 'ponto_patricia_active_tenant';

export function normalizeTenantSlug(_raw?: string | null): TenantSlug {
  return 'jhoston';
}

export function getTenantBySlug(_slug?: string | null): TenantConfig {
  return TENANTS.jhoston;
}

export function getTenantById(_id?: string | null): TenantConfig {
  return TENANTS.jhoston;
}

export function getActiveTenantFromBrowser(): TenantConfig {
  return TENANTS.jhoston;
}

export function setActiveTenantInBrowser(_slug: TenantSlug): void {
  // Single-tenant exclusivo Jhoston Revest
}

export function getActiveTenantFromRequest(_req: {
  headers?: { get: (name: string) => string | null };
  cookies?: { get: (name: string) => { value: string } | undefined };
}): TenantConfig {
  return TENANTS.jhoston;
}

export function isDanielOuPatricia(nome?: string | null): boolean {
  if (!nome) return false;
  const norm = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return norm.includes('daniel') || norm.includes('patricia') || norm.includes('joabson');
}
