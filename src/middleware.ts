import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rotas públicas que não exigem autenticação
  if (
    pathname.startsWith('/login') ||
    pathname === '/ponto' ||
    pathname.startsWith('/ponto/') ||
    pathname.startsWith('/extrato/') ||
    pathname === '/manifest.json' ||
    pathname === '/manifest-ponto.json' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/public')
  ) {
    return NextResponse.next();
  }

  const authCookie = request.cookies.get('diaria_auth')?.value;
  const tenantCookie = request.cookies.get('diaria_tenant')?.value;
  const roleCookie = request.cookies.get('diaria_role')?.value?.toUpperCase();

  if (!authCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Isolamento RBAC: perfis de campo (FIELD_LEADER / FIELD_WORKER) acessam exclusivamente /campo e /ajuda
  if (
    (roleCookie === 'FIELD_LEADER' || roleCookie === 'FIELD_WORKER') &&
    pathname !== '/campo' &&
    !pathname.startsWith('/campo/') &&
    pathname !== '/ajuda' &&
    !pathname.startsWith('/ajuda/')
  ) {
    return NextResponse.redirect(new URL('/campo', request.url));
  }

  const response = NextResponse.next();
  response.headers.set(
    'x-tenant-id',
    tenantCookie || '00000000-0000-0000-0000-000000000001'
  );
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
