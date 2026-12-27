#!/usr/bin/env node
/**
 * ROBÔ 2 — SMOKE TEST DE TELAS E APIS (Jhoston Revest v2.0)
 * Verifica todas as 9 páginas oficiais + redirects + APIs essenciais em produção
 * (ou na URL definida em ROBO_BASE_URL).
 */
const BASE_URL = (
  process.env.ROBO_BASE_URL || 'https://diaria-ai.danielsoutolopes.workers.dev'
).replace(/\/+$/, '');

const PAGES = [
  '/',
  '/campo',
  '/admin-ponto',
  '/diarias',
  '/vales',
  '/caixinha',
  '/adiantamentos',
  '/cadastros',
  '/fechamento',
  '/relatorios',
  '/whatsapp-bot',
  '/ajuda',
  '/login',
];

const REDIRECTS_CHECK = [
  '/validacao/diarias',
  '/bordero',
  '/setup',
];

const APIS = [
  '/api/gadap/campo',
  '/api/gadap/admin',
  '/api/gadap/fechamento',
  '/api/gadap/config',
  '/api/diarias',
  '/api/vales-v2',
  '/api/caixa-campo',
  '/api/adiantamentos-diarias',
  '/api/obras',
  '/api/funcionarios',
  '/api/fechamento',
  '/api/whatsapp-avisos',
  '/api/whatsapp/status',
];

async function checkUrl(pathUrl, tipo) {
  const url = `${BASE_URL}${pathUrl}`;
  const t0 = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow' });
    const ms = Date.now() - t0;
    const text = await res.text();

    const is404 = res.status === 404 || text.includes('<title>404:');
    const is500 = res.status >= 500 || text.includes('<title>500:');

    const ok = !is404 && !is500 && (res.status < 400 || (tipo === 'API' && res.status === 401));
    return { pathUrl, tipo, status: res.status, ms, ok, is404, is500 };
  } catch (err) {
    return {
      pathUrl,
      tipo,
      status: 0,
      ms: Date.now() - t0,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  console.log(`=== ROBÔ 2: SMOKE TEST (${BASE_URL}) ===`);
  const results = [];

  for (const p of PAGES) results.push(await checkUrl(p, 'TELA'));
  for (const r of REDIRECTS_CHECK) results.push(await checkUrl(r, 'REDIRECT'));
  for (const a of APIS) results.push(await checkUrl(a, 'API'));

  let falhas = 0;
  for (const r of results) {
    const icon = r.ok ? '✅' : '❌';
    if (!r.ok) falhas++;
    console.log(
      `${icon} [${r.tipo.padEnd(8)}] ${r.pathUrl.padEnd(28)} HTTP ${String(r.status).padEnd(4)} (${r.ms}ms)${r.error ? ` — ${r.error}` : ''}`
    );
  }

  console.log(`\nResumo: ${results.length - falhas}/${results.length} OK.`);
  if (falhas > 0) {
    console.error(`❌ ${falhas} rota(s) falharam no Smoke Test.`);
    process.exit(1);
  }
  console.log('✅ Todas as telas, redirects e APIs estão saudáveis!');
}

main();
