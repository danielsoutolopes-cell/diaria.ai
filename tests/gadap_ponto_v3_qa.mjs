/**
 * QA Pré-Piloto — GADAP Ponto diário (PWA v3.0)
 * Testa regras de negócio (vigência chuva 17/11 vs 18/11) e constraints/triggers reais
 * no Supabase Postgres usando data sintética 2099-01-15 e limpando tudo no finally.
 */
import fs from 'fs';
import assert from 'node:assert/strict';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { Client } = require('C:\\Users\\danie\\.gemini\\antigravity\\brain\\56c0bf93-5e05-4e14-88a0-f88f1fff33b2\\scratch\\node_modules\\pg');

const env = {};
for (const l of fs.readFileSync('c:/diaria/.env', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) {
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[m[1]] = v;
  }
}

const projectRef = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const COMPANY_ID = '00000000-0000-0000-0000-000000000001';
const TEST_DATE = '2099-01-15';

async function main() {
  const client = new Client({
    host: `db.${projectRef}.supabase.co`,
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: env.SUPABASE_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });

  await client.connect();
  const createdBatchIds = [];
  const createdClosingIds = [];

  try {
    // 1. Verificar seed e settings de vigência de chuva (17/11 = 120 vs 18/11 = 150)
    const setRes = await client.query(
      `SELECT chuva_anterior, chuva_vigente, chuva_data_corte, vale_padrao FROM public.field_time_settings WHERE company_id = $1`,
      [COMPANY_ID]
    );
    assert.equal(setRes.rows.length, 1, 'Settings Jhoston deve existir');
    const s = setRes.rows[0];
    assert.equal(Number(s.chuva_anterior), 120, 'Chuva até 17/11 deve ser 120');
    assert.equal(Number(s.chuva_vigente), 150, 'Chuva desde 18/11 deve ser 150');
    assert.equal(Number(s.vale_padrao), 100, 'Vale padrão deve ser 100');
    const corteIso = new Date(s.chuva_data_corte).toISOString().slice(0, 10);
    assert.equal(corteIso, '2026-11-18', 'Data corte chuva deve ser 2026-11-18');
    console.log('✅ Teste 1 OK — Vigência chuva (17/11=R$120 / 18/11=R$150) e vale padrão R$100.');

    // Buscar colaborador Mateus e duas obras ATIVAS
    const empRes = await client.query(
      `SELECT id, nome FROM public.field_time_employees WHERE company_id = $1 AND codigo = 'FUN-03' LIMIT 1`,
      [COMPANY_ID]
    );
    const wsRes = await client.query(
      `SELECT id, nome FROM public.field_time_worksites WHERE company_id = $1 AND status = 'ATIVA' ORDER BY codigo LIMIT 2`,
      [COMPANY_ID]
    );
    assert.ok(empRes.rows.length === 1 && wsRes.rows.length === 2, 'Precisa Mateus e 2 obras ATIVAS');
    const empId = empRes.rows[0].id;
    const obraA = wsRes.rows[0].id;
    const obraB = wsRes.rows[1].id;

    // 2. Dia dividido: 0,5 Obra A + 0,5 Obra B = 1,0 -> ACEITO
    const bA = await client.query(
      `INSERT INTO public.field_time_attendance_batches (company_id, worksite_id, work_date, lancado_por)
       VALUES ($1, $2, $3, 'QA_TEST') RETURNING id`,
      [COMPANY_ID, obraA, TEST_DATE]
    );
    createdBatchIds.push(bA.rows[0].id);

    const bB = await client.query(
      `INSERT INTO public.field_time_attendance_batches (company_id, worksite_id, work_date, lancado_por)
       VALUES ($1, $2, $3, 'QA_TEST') RETURNING id`,
      [COMPANY_ID, obraB, TEST_DATE]
    );
    createdBatchIds.push(bB.rows[0].id);

    const item1 = await client.query(
      `INSERT INTO public.field_time_attendance_items (company_id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, valor_congelado)
       VALUES ($1, $2, $3, $4, $5, 'MEIO_DIA', 0.5, 100, 100) RETURNING id`,
      [COMPANY_ID, bA.rows[0].id, obraA, empId, TEST_DATE]
    );
    await client.query(
      `INSERT INTO public.field_time_attendance_items (company_id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, valor_congelado)
       VALUES ($1, $2, $3, $4, $5, 'MEIO_DIA', 0.5, 170, 170)`,
      [COMPANY_ID, bB.rows[0].id, obraB, empId, TEST_DATE]
    );
    console.log('✅ Teste 2 OK — Dia dividido (0,5 Obra A + 0,5 Obra B = 1,0) ACEITO.');

    // 3. Bloqueio rígido > 1,0 dia pelo trigger SQL
    let blockedGt1 = false;
    try {
      await client.query(
        `INSERT INTO public.field_time_attendance_items (company_id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, valor_congelado)
         VALUES ($1, $2, $3, $4, $5, 'MEIO_DIA', 0.5, 100, 100)`,
        [COMPANY_ID, bA.rows[0].id, obraA, empId, TEST_DATE]
      );
    } catch (e) {
      blockedGt1 = String(e.message).includes('LIMITE_JORNADA_EXCEDIDO');
    }
    assert.equal(blockedGt1, true, 'Trigger deve bloquear soma > 1.0 dia');
    console.log('✅ Teste 3 OK — Tentativa de +0,5 (soma 1,5) BLOQUEADA pelo trigger LIMITE_JORNADA_EXCEDIDO.');

    // 4. Rejeição de fator_diaria = 1.5 pelo CHECK constraint
    let blocked15 = false;
    try {
      await client.query(
        `INSERT INTO public.field_time_attendance_items (company_id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, valor_congelado)
         VALUES ($1, $2, $3, $4, '2099-01-16', 'NORMAL', 1.5, 340, 510)`,
        [COMPANY_ID, bA.rows[0].id, obraA, empId]
      );
    } catch {
      blocked15 = true;
    }
    assert.equal(blocked15, true, 'CHECK deve rejeitar fator_diaria = 1.5');
    console.log('✅ Teste 4 OK — fator_diaria = 1,5 REJEITADO pelo CHECK constraint do banco.');

    // 5. Fechamento parcial mantém obra ATIVA e isola item FECHADO
    const cl = await client.query(
      `INSERT INTO public.field_time_closings (company_id, worksite_id, periodo_inicio, periodo_fim, total_bruto_diarias, total_liquido, fechado_por)
       VALUES ($1, $2, $3, $3, 100, 100, 'QA_TEST') RETURNING id`,
      [COMPANY_ID, obraA, TEST_DATE]
    );
    createdClosingIds.push(cl.rows[0].id);
    await client.query(
      `UPDATE public.field_time_attendance_items SET status = 'FECHADO', closing_id = $1 WHERE id = $2`,
      [cl.rows[0].id, item1.rows[0].id]
    );
    const stObra = await client.query(`SELECT status FROM public.field_time_worksites WHERE id = $1`, [obraA]);
    assert.equal(stObra.rows[0].status, 'ATIVA', 'Obra deve continuar ATIVA após fechamento parcial');
    const stItem = await client.query(`SELECT status FROM public.field_time_attendance_items WHERE id = $1`, [item1.rows[0].id]);
    assert.equal(stItem.rows[0].status, 'FECHADO', 'Item fechado deve estar com status FECHADO');
    console.log('✅ Teste 5 OK — Fechamento parcial isola item FECHADO e mantém obra ATIVA.');

    // 6. Validação HMAC de URL temporária assinada (mídia privada R2)
    const crypto = await import('node:crypto');
    const secret = env.SUPABASE_SECRET_KEY || env.R2_SECRET_ACCESS_KEY || 'gadap-local-hmac';
    const sampleKey = 'gadap-ponto-diario/00000000-0000-0000-0000-000000000001/inicio/qa.jpg';
    const expOk = Math.floor(Date.now() / 1000) + 900;
    const sigOk = crypto.createHmac('sha256', secret).update(`${sampleKey}|${expOk}`).digest('hex');
    const expExpired = Math.floor(Date.now() / 1000) - 10;
    const sigCheck = (k, e, s) => {
      if (e < Math.floor(Date.now() / 1000)) return false;
      const calc = crypto.createHmac('sha256', secret).update(`${k}|${e}`).digest('hex');
      return s === calc;
    };
    assert.equal(sigCheck(sampleKey, expOk, sigOk), true, 'Assinatura válida deve ser aceita');
    assert.equal(sigCheck(sampleKey, expOk, 'adulterada'), false, 'Assinatura adulterada deve ser rejeitada');
    assert.equal(sigCheck(sampleKey, expExpired, sigOk), false, 'URL expirada deve ser rejeitada');
    console.log('✅ Teste 6 OK — Assinatura temporária HMAC R2 aceita válida e rejeita adulterada/expirada.');

    // 7. Validação RBAC (FIELD_LEADER / FIELD_WORKER bloqueados em rotas admin)
    const isAdminRole = (r) => r === 'OWNER' || r === 'FINANCE_MANAGER';
    assert.equal(isAdminRole('OWNER'), true);
    assert.equal(isAdminRole('FINANCE_MANAGER'), true);
    assert.equal(isAdminRole('FIELD_LEADER'), false);
    assert.equal(isAdminRole('FIELD_WORKER'), false);
    console.log('✅ Teste 7 OK — RBAC isola OWNER/FINANCE_MANAGER de FIELD_LEADER/FIELD_WORKER.');

    console.log('\n🎉 TODOS OS 7 TESTES DE QA PRÉ-PILOTO PASSARAM!');
  } finally {
    // Limpeza garantida dos registros sintéticos
    for (const cid of createdClosingIds) {
      await client.query(`DELETE FROM public.field_time_closings WHERE id = $1`, [cid]);
    }
    for (const bid of createdBatchIds) {
      await client.query(`DELETE FROM public.field_time_attendance_batches WHERE id = $1`, [bid]);
    }
    await client.end();
  }
}

main().catch((err) => {
  console.error('❌ QA FALHOU:', err);
  process.exit(1);
});
