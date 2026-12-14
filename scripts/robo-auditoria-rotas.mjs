#!/usr/bin/env node
/**
 * ROBÔ 1 — AUDITORIA ESTÁTICA DE LINKS E ROTAS (Jhoston Revest v2.0)
 * Varre todos os arquivos .ts/.tsx em src/app e src/components procurando
 * links internos (href="/..." ou router.push('/...')) que apontam para rotas
 * inexistentes (404) ou não cobertas pelos redirects de next.config.mjs.
 */
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, 'src', 'app');
const COMPONENTS_DIR = path.join(ROOT, 'src', 'components');
const NEXT_CONFIG = path.join(ROOT, 'next.config.mjs');

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

// 1. Descobrir todas as rotas válidas existentes em src/app/**/page.tsx
const validRoutes = new Set(['/']);
for (const file of walk(APP_DIR)) {
  if (path.basename(file) === 'page.tsx') {
    const rel = path.relative(APP_DIR, path.dirname(file)).replace(/\\/g, '/');
    validRoutes.add(rel ? `/${rel}` : '/');
  }
}

// 2. Ler redirects oficiais do next.config.mjs
const redirectSources = new Set();
if (fs.existsSync(NEXT_CONFIG)) {
  const cfgText = fs.readFileSync(NEXT_CONFIG, 'utf8');
  const re = /source:\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(cfgText)) !== null) {
    redirectSources.add(m[1]);
  }
}

// 3. Inspecionar apenas arquivos ativos em src/app (fora api) e componentes usados
const targets = [
  ...walk(APP_DIR).filter((f) => !f.includes(`${path.sep}api${path.sep}`)),
  ...walk(COMPONENTS_DIR),
];

const linkRegex = /(?:href=|router\.push\()\s*['"](\/[a-zA-Z0-9_\-\/]*)['"]/g;
const problemas = [];

for (const file of targets) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    let m;
    linkRegex.lastIndex = 0;
    while ((m = linkRegex.exec(line)) !== null) {
      const rota = m[1].split('?')[0].replace(/\/+$/, '') || '/';
      if (rota.startsWith('/api') || rota.startsWith('/manifest') || rota.startsWith('/icons') || rota.startsWith('/sw')) {
        continue;
      }
      if (!validRoutes.has(rota) && !redirectSources.has(rota)) {
        problemas.push({
          file: path.relative(ROOT, file),
          line: idx + 1,
          rota,
        });
      }
    }
  });
}

console.log('=== ROBÔ 1: AUDITORIA DE ROTAS E LINKS ===');
console.log(`Rotas válidas encontradas (${validRoutes.size}):`, [...validRoutes].sort().join(', '));
console.log(`Redirects anti-404 configurados: ${redirectSources.size}`);

if (problemas.length === 0) {
  console.log('✅ ZERO links quebrados encontrados!');
  process.exit(0);
} else {
  console.error(`❌ Encontrados ${problemas.length} link(s) apontando para rota inexistente:`);
  for (const p of problemas) {
    console.error(`   - ${p.file}:${p.line} -> "${p.rota}"`);
  }
  process.exit(1);
}
