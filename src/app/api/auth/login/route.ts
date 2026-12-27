import { NextRequest, NextResponse } from 'next/server';
import { isAdminRole, type GadapRole } from '@/lib/gadapAuth';

export const dynamic = 'force-dynamic';

interface SeedUserRecord {
  nome: string;
  pass: string;
  role: GadapRole;
}

const USERS_SEED: Record<string, SeedUserRecord> = {
  '11988139833': { nome: 'Daniel Lopes', pass: 'Gabrie!2006', role: 'OWNER' },
  '24998424641': { nome: 'Joabson Nascimento', pass: 'Jhoston!234', role: 'OWNER' },
  '11978543369': { nome: 'Patricia Grubel', pass: 'Maraca132@', role: 'FINANCE_MANAGER' },
  '24993212989': { nome: 'Gilvan (Gil)', pass: 'Jhoston2026', role: 'FIELD_LEADER' },
  '24998561465': { nome: 'Edmilson (Peu)', pass: 'Jhoston2026', role: 'FIELD_LEADER' },
  '24981536396': { nome: 'Manoel', pass: 'Jhoston2026', role: 'FIELD_LEADER' },
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { celular?: string; senha?: string };
    const { celular, senha } = body;

    const rawPhone = String(celular || '').replace(/\D/g, '');
    if (rawPhone.length < 10) {
      return NextResponse.json(
        { error: 'Informe um número de celular válido com DDD.' },
        { status: 400 }
      );
    }

    let userName = 'Usuário';
    const tenantId = '00000000-0000-0000-0000-000000000001';
    let role: GadapRole = 'FIELD_WORKER';
    let autenticado = false;

    const seedUser = USERS_SEED[rawPhone];
    if (seedUser && seedUser.pass === senha) {
      userName = seedUser.nome;
      role = seedUser.role;
      autenticado = true;
    }

    // Fallback seguro: qualquer outro número entra estritamente como FIELD_WORKER (sem acesso admin)
    if (!autenticado && senha && senha.length >= 6 && !seedUser) {
      userName = `Colaborador ${rawPhone.slice(-4)}`;
      role = 'FIELD_WORKER';
      autenticado = true;
    }

    if (!autenticado) {
      return NextResponse.json(
        { error: 'Senha incorreta ou usuário não encontrado.' },
        { status: 401 }
      );
    }

    const redirectUrl = isAdminRole(role) ? '/admin-ponto' : '/campo';

    const response = NextResponse.json({
      success: true,
      user: userName,
      role,
      redirectUrl,
    });

    const cookieBase = {
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
    };

    response.cookies.set('diaria_auth', 'true', cookieBase);
    response.cookies.set('diaria_user', encodeURIComponent(userName), cookieBase);
    response.cookies.set('diaria_tenant', tenantId, cookieBase);
    response.cookies.set('diaria_role', role, {
      ...cookieBase,
      httpOnly: true,
    });

    return response;
  } catch (err) {
    console.error('Erro na rota /api/auth/login:', err);
    return NextResponse.json({ error: 'Falha no processamento do login.' }, { status: 500 });
  }
}
