import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bloquearSeCampo } from '@/lib/gadapAuth';
import {
  GADAP_COMPANY_ID,
  getErrorMessage,
  registrarAuditoriaV3,
} from '@/lib/gadapServerHelpers';
import type {
  CashboxMovementDTO,
  ExtratoBancarioLinhaDTO,
  FechamentoGetResponseDTO,
  FechamentoPreviaItemDTO,
} from '@/lib/gadapApiContracts';

export const dynamic = 'force-dynamic';

interface ItemRow {
  id: string;
  batch_id: string;
  worksite_id: string;
  employee_id: string;
  work_date: string;
  tipo_diaria: string;
  fator_diaria: number | string;
  valor_base: number | string;
  multiplicador_bonificacao: number;
  abono_bonificacao: number | string;
  valor_congelado: number | string;
  status: string;
}

interface ValeRow {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  employee_id: string;
  request_date: string;
  valor_final: number | string;
  status: string;
}

interface PedidoRow {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  employee_id: string | null;
  tipo_pedido: string;
  subcategoria: string;
  request_date: string;
  solicitado_por: string;
  valor: number | string;
  motivo: string;
  prestacao_status: string;
  status: string;
}

interface LoanRow {
  id: string;
  codigo_curto: string;
  employee_id: string;
  saldo_devedor: number | string;
  status: string;
}

interface InstallmentRow {
  id: string;
  loan_id: string;
  numero_parcela: number;
  total_parcelas: number;
  competencia: string;
  valor: number | string;
  status: string;
}

interface ClosingRow {
  id: string;
  worksite_id: string | null;
  periodo_inicio: string;
  periodo_fim: string;
  incluiu_vales: boolean;
  incluiu_adiant_formais: boolean;
  incluiu_parcelas_emprestimo: boolean;
  total_bruto_diarias: number | string;
  total_bonificacoes: number | string;
  total_descontos: number | string;
  total_liquido: number | string;
  fechado_por: string;
  created_at: string;
}

interface FechamentoPostBody {
  worksite_id?: string | null;
  periodo_inicio: string;
  periodo_fim: string;
  incluir_vales: boolean;
  incluir_adiant_formais: boolean;
  incluir_parcelas_emprestimo: boolean;
  fechado_por?: string;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_fechamento');
  if (denied) return denied;
  try {
    const sp = req.nextUrl.searchParams;
    const worksiteId = sp.get('worksite_id') || '';
    const employeeId = sp.get('employee_id') || '';
    const inicio = sp.get('inicio') || '';
    const fim = sp.get('fim') || '';
    const incluirVales = sp.get('incluir_vales') === '1';
    const incluirAdiant = sp.get('incluir_adiant') === '1';
    const incluirEmprestimo = sp.get('incluir_emprestimo') === '1';

    let qItems = supabaseAdmin
      .from('field_time_attendance_items')
      .select(
        'id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, multiplicador_bonificacao, abono_bonificacao, valor_congelado, status'
      )
      .eq('company_id', GADAP_COMPANY_ID)
      .neq('status', 'RECUSADO');
    if (inicio) qItems = qItems.gte('work_date', inicio);
    if (fim) qItems = qItems.lte('work_date', fim);

    let qVales = supabaseAdmin
      .from('field_time_voucher_requests')
      .select('id, codigo_curto, worksite_id, employee_id, request_date, valor_final, status')
      .eq('company_id', GADAP_COMPANY_ID)
      .neq('status', 'RECUSADO');
    if (inicio) qVales = qVales.gte('request_date', inicio);
    if (fim) qVales = qVales.lte('request_date', fim);

    let qPedidos = supabaseAdmin
      .from('field_time_expense_requests')
      .select(
        'id, codigo_curto, worksite_id, employee_id, tipo_pedido, subcategoria, request_date, solicitado_por, valor, motivo, prestacao_status, status'
      )
      .eq('company_id', GADAP_COMPANY_ID)
      .neq('status', 'RECUSADO');
    if (inicio) qPedidos = qPedidos.gte('request_date', inicio);
    if (fim) qPedidos = qPedidos.lte('request_date', fim);

    const [
      { data: wsRaw },
      { data: empRaw },
      { data: batchRaw },
      { data: itemsRaw },
      { data: valesRaw },
      { data: pedidosRaw },
      { data: loansRaw },
      { data: instRaw },
      { data: cashRaw },
      { data: closingsRaw },
    ] = await Promise.all([
      supabaseAdmin
        .from('field_time_worksites')
        .select('id, nome, tipo_servico')
        .eq('company_id', GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_employees')
        .select('id, nome')
        .eq('company_id', GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_attendance_batches')
        .select('id, codigo_curto, foto_inicio_status, foto_fim_status, status')
        .eq('company_id', GADAP_COMPANY_ID),
      qItems,
      qVales,
      qPedidos,
      supabaseAdmin
        .from('field_time_employee_loans')
        .select('id, codigo_curto, employee_id, saldo_devedor, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('status', 'ATIVO'),
      supabaseAdmin
        .from('field_time_employee_loan_installments')
        .select('id, loan_id, numero_parcela, total_parcelas, competencia, valor, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('status', 'EM_ABERTO')
        .order('numero_parcela', { ascending: true }),
      supabaseAdmin
        .from('field_time_cashbox_movements')
        .select('id, responsavel_nome, expense_request_id, tipo_movimento, valor, descricao, criado_por, created_at')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('field_time_closings')
        .select('*')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    const wsMap = new Map<string, { nome: string; tipo_servico: string }>(
      ((wsRaw || []) as Array<{ id: string; nome: string; tipo_servico: string }>).map((w) => [
        w.id,
        { nome: w.nome, tipo_servico: w.tipo_servico },
      ])
    );
    const empMap = new Map<string, string>(
      ((empRaw || []) as Array<{ id: string; nome: string }>).map((e) => [e.id, e.nome])
    );
    const batches = (batchRaw || []) as Array<{
      id: string;
      codigo_curto: string;
      foto_inicio_status: string;
      foto_fim_status: string;
      status: string;
    }>;
    const batchCodeMap = new Map<string, string>(batches.map((b) => [b.id, b.codigo_curto]));

    const allItems = (itemsRaw || []) as ItemRow[];
    const allVales = (valesRaw || []) as ValeRow[];
    const allPedidos = (pedidosRaw || []) as PedidoRow[];
    const loans = (loansRaw || []) as LoanRow[];
    const openInsts = (instRaw || []) as InstallmentRow[];

    // Filtra itens abertos para Prévia de Fechamento Parcial
    const itemsAbertos = allItems.filter(
      (i) =>
        i.status !== 'FECHADO' &&
        (!worksiteId || i.worksite_id === worksiteId) &&
        (!employeeId || i.employee_id === employeeId)
    );
    const valesAbertos = allVales.filter(
      (v) =>
        v.status !== 'FECHADO' &&
        (!worksiteId || !v.worksite_id || v.worksite_id === worksiteId) &&
        (!employeeId || v.employee_id === employeeId)
    );
    const adiantFormaisAbertos = allPedidos.filter(
      (p) =>
        p.tipo_pedido === 'ADIANT_FORMAL' &&
        p.status !== 'FECHADO' &&
        (!employeeId || p.employee_id === employeeId)
    );

    const accMap = new Map<
      string,
      {
        dias: number;
        brutoDiarias: number;
        bonificacoes: number;
        vales: number;
        adiantFormais: number;
      }
    >();

    const ensureAcc = (empId: string) => {
      if (!accMap.has(empId)) {
        accMap.set(empId, {
          dias: 0,
          brutoDiarias: 0,
          bonificacoes: 0,
          vales: 0,
          adiantFormais: 0,
        });
      }
      return accMap.get(empId)!;
    };

    for (const i of itemsAbertos) {
      const a = ensureAcc(i.employee_id);
      a.dias += Number(i.fator_diaria || 0);
      a.brutoDiarias += Number(i.valor_base || 0);
      a.bonificacoes += Number(i.valor_congelado || 0) - Number(i.valor_base || 0);
    }
    for (const v of valesAbertos) {
      const a = ensureAcc(v.employee_id);
      a.vales += Number(v.valor_final || 0);
    }
    for (const ad of adiantFormaisAbertos) {
      if (!ad.employee_id) continue;
      const a = ensureAcc(ad.employee_id);
      a.adiantFormais += Number(ad.valor || 0);
    }

    const previaFechamento: FechamentoPreviaItemDTO[] = Array.from(accMap.entries())
      .map(([empId, a]) => {
        const empLoan = loans.find((l) => l.employee_id === empId);
        const proxParcela = empLoan
          ? openInsts.find((ins) => ins.loan_id === empLoan.id)
          : undefined;
        const parcelaValor = proxParcela ? Number(proxParcela.valor) : 0;
        const saldoEmp = empLoan ? Number(empLoan.saldo_devedor) : 0;

        const totalDiarias = Number((a.brutoDiarias + a.bonificacoes).toFixed(2));
        const descVales = incluirVales ? a.vales : 0;
        const descAdiant = incluirAdiant ? a.adiantFormais : 0;
        const descEmp = incluirEmprestimo ? parcelaValor : 0;

        return {
          employee_id: empId,
          employee_nome: empMap.get(empId) || 'Colaborador',
          dias: Number(a.dias.toFixed(2)),
          brutoDiarias: Number(a.brutoDiarias.toFixed(2)),
          bonificacoes: Number(a.bonificacoes.toFixed(2)),
          vales: Number(a.vales.toFixed(2)),
          adiantFormais: Number(a.adiantFormais.toFixed(2)),
          parcelaEmprestimo: Number(parcelaValor.toFixed(2)),
          liquido: Number((totalDiarias - descVales - descAdiant - descEmp).toFixed(2)),
          cenarios: {
            soDiarias: totalDiarias,
            comVales: Number((totalDiarias - a.vales).toFixed(2)),
            comValesEEmprestimo: Number((totalDiarias - a.vales - parcelaValor).toFixed(2)),
          },
          saldoEmprestimoRestante: Number(Math.max(0, saldoEmp - descEmp).toFixed(2)),
        };
      })
      .sort((a, b) => a.employee_nome.localeCompare(b.employee_nome));

    const pendencias = {
      pontosAguardando: itemsAbertos.filter((i) => i.status === 'AGUARDANDO').length,
      fotosPendentes: batches.filter(
        (b) => b.status !== 'RECUSADO' && (b.foto_inicio_status === 'PENDENTE' || b.foto_fim_status === 'PENDENTE')
      ).length,
      valesAguardando: valesAbertos.filter((v) => v.status === 'AGUARDANDO').length,
    };

    // 1. Extrato Tipo Conta Bancária (cronológico com Saldo Acumulado)
    const eventos: Array<Omit<ExtratoBancarioLinhaDTO, 'saldo'>> = [];
    const empFilter = employeeId || '';

    for (const i of allItems) {
      if (worksiteId && i.worksite_id !== worksiteId) continue;
      if (empFilter && i.employee_id !== empFilter) continue;
      const ws = wsMap.get(i.worksite_id);
      const bonus = Number(i.valor_congelado) - Number(i.valor_base);
      const extraBonus =
        i.multiplicador_bonificacao > 1
          ? ` + Bonif. ${i.multiplicador_bonificacao}×`
          : bonus > 0
            ? ` + Abono`
            : '';
      eventos.push({
        data: i.work_date,
        obra: ws?.nome || 'Obra',
        historico: `${empMap.get(i.employee_id) || ''} — Diária ${i.tipo_diaria} (${Number(i.fator_diaria).toFixed(1)} • ${ws?.tipo_servico || ''})${extraBonus}`,
        codigo: batchCodeMap.get(i.batch_id) || '#LOT',
        debito: 0,
        credito: Number(i.valor_congelado || 0),
        status: i.status,
      });
    }

    for (const v of allVales) {
      if (worksiteId && v.worksite_id && v.worksite_id !== worksiteId) continue;
      if (empFilter && v.employee_id !== empFilter) continue;
      eventos.push({
        data: v.request_date,
        obra: v.worksite_id ? wsMap.get(v.worksite_id)?.nome || 'Obra' : 'Geral',
        historico: `${empMap.get(v.employee_id) || ''} — Vale`,
        codigo: v.codigo_curto,
        debito: Number(v.valor_final || 0),
        credito: 0,
        status: v.status,
      });
    }

    eventos.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    let saldoCorr = 0;
    const extratoBancario: ExtratoBancarioLinhaDTO[] = eventos.map((ev) => {
      saldoCorr = Number((saldoCorr + ev.credito - ev.debito).toFixed(2));
      return { ...ev, saldo: saldoCorr };
    });

    // 2. Relatório por Obra (Custo Real)
    const obrasAgg = new Map<
      string,
      {
        worksite_id: string;
        obra_nome: string;
        tipo_servico: string;
        dias: number;
        diariasConfirmadas: number;
        diariasAguardando: number;
        bonificacoes: number;
        despesasTotal: number;
        despesasPorSubcategoria: Record<string, number>;
        total: number;
      }
    >();

    const ensureObra = (wId: string) => {
      if (!obrasAgg.has(wId)) {
        const ws = wsMap.get(wId);
        obrasAgg.set(wId, {
          worksite_id: wId,
          obra_nome: ws?.nome || 'Obra',
          tipo_servico: ws?.tipo_servico || 'PISCINA',
          dias: 0,
          diariasConfirmadas: 0,
          diariasAguardando: 0,
          bonificacoes: 0,
          despesasTotal: 0,
          despesasPorSubcategoria: {},
          total: 0,
        });
      }
      return obrasAgg.get(wId)!;
    };

    for (const i of allItems) {
      const o = ensureObra(i.worksite_id);
      o.dias += Number(i.fator_diaria || 0);
      const val = Number(i.valor_congelado || 0);
      const bonus = val - Number(i.valor_base || 0);
      o.bonificacoes += bonus;
      if (i.status === 'CONFIRMADO' || i.status === 'FECHADO') o.diariasConfirmadas += val;
      else o.diariasAguardando += val;
    }

    for (const p of allPedidos) {
      if (!p.worksite_id || p.tipo_pedido === 'ADIANT_FORMAL') continue;
      const o = ensureObra(p.worksite_id);
      const v = Number(p.valor || 0);
      o.despesasTotal += v;
      o.despesasPorSubcategoria[p.subcategoria] =
        Number(((o.despesasPorSubcategoria[p.subcategoria] || 0) + v).toFixed(2));
    }

    const relatorioObras = Array.from(obrasAgg.values())
      .map((o) => ({
        ...o,
        dias: Number(o.dias.toFixed(2)),
        diariasConfirmadas: Number(o.diariasConfirmadas.toFixed(2)),
        diariasAguardando: Number(o.diariasAguardando.toFixed(2)),
        bonificacoes: Number(o.bonificacoes.toFixed(2)),
        despesasTotal: Number(o.despesasTotal.toFixed(2)),
        total: Number((o.diariasConfirmadas + o.diariasAguardando + o.despesasTotal).toFixed(2)),
      }))
      .sort((a, b) => b.total - a.total);

    // 4. Relatório Caixinha & Prestações
    const cashRows = (cashRaw || []) as Array<{
      id: string;
      responsavel_nome: string;
      expense_request_id: string | null;
      tipo_movimento: 'SAIDA_ADIANTAMENTO' | 'PRESTACAO_NOTA' | 'DEVOLUCAO' | 'REEMBOLSO_DIFERENCA';
      valor: number | string;
      descricao: string;
      criado_por: string;
      created_at: string;
    }>;

    const cashAgg = new Map<
      string,
      { saidas: number; notasPrestadas: number; devolucoes: number; pendentesNota: number }
    >();
    for (const c of cashRows) {
      const k = c.responsavel_nome;
      if (!cashAgg.has(k)) {
        cashAgg.set(k, { saidas: 0, notasPrestadas: 0, devolucoes: 0, pendentesNota: 0 });
      }
      const entry = cashAgg.get(k)!;
      const v = Number(c.valor || 0);
      if (c.tipo_movimento === 'SAIDA_ADIANTAMENTO' || c.tipo_movimento === 'REEMBOLSO_DIFERENCA') {
        entry.saidas += v;
      } else if (c.tipo_movimento === 'PRESTACAO_NOTA') {
        entry.notasPrestadas += v;
      } else if (c.tipo_movimento === 'DEVOLUCAO') {
        entry.devolucoes += v;
      }
    }
    for (const p of allPedidos) {
      if (p.tipo_pedido === 'ADIANT_VIAGEM' && p.prestacao_status === 'PENDENTE') {
        const k = p.solicitado_por;
        if (!cashAgg.has(k)) {
          cashAgg.set(k, { saidas: 0, notasPrestadas: 0, devolucoes: 0, pendentesNota: 0 });
        }
        cashAgg.get(k)!.pendentesNota += 1;
      }
    }

    const relatorioCaixinha = Array.from(cashAgg.entries()).map(([responsavel, v]) => ({
      responsavel,
      saidas: Number(v.saidas.toFixed(2)),
      notasPrestadas: Number(v.notasPrestadas.toFixed(2)),
      devolucoes: Number(v.devolucoes.toFixed(2)),
      saldoEmMaos: Number((v.saidas - v.notasPrestadas - v.devolucoes).toFixed(2)),
      pendentesNota: v.pendentesNota,
    }));

    const movimentosCaixinha: CashboxMovementDTO[] = cashRows.map((c) => ({
      id: c.id,
      responsavel_nome: c.responsavel_nome,
      expense_request_id: c.expense_request_id,
      tipo_movimento: c.tipo_movimento,
      valor: Number(c.valor || 0),
      descricao: c.descricao,
      criado_por: c.criado_por,
      created_at: c.created_at,
    }));

    const fechamentosAnteriores = ((closingsRaw || []) as ClosingRow[]).map((cl) => ({
      id: cl.id,
      worksite_id: cl.worksite_id,
      obra_nome: cl.worksite_id ? wsMap.get(cl.worksite_id)?.nome || 'Obra' : 'Todas',
      periodo_inicio: cl.periodo_inicio,
      periodo_fim: cl.periodo_fim,
      incluiu_vales: cl.incluiu_vales,
      incluiu_adiant_formais: cl.incluiu_adiant_formais,
      incluiu_parcelas_emprestimo: cl.incluiu_parcelas_emprestimo,
      total_bruto_diarias: Number(cl.total_bruto_diarias || 0),
      total_bonificacoes: Number(cl.total_bonificacoes || 0),
      total_descontos: Number(cl.total_descontos || 0),
      total_liquido: Number(cl.total_liquido || 0),
      fechado_por: cl.fechado_por,
      created_at: cl.created_at,
    }));

    const resp: FechamentoGetResponseDTO = {
      previaFechamento,
      pendencias,
      extratoBancario,
      relatorioObras,
      relatorioCaixinha,
      movimentosCaixinha,
      fechamentosAnteriores,
    };

    return NextResponse.json(resp);
  } catch (err) {
    console.error('[GET /api/gadap/fechamento]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_fechamento');
  if (denied) return denied;
  try {
    const body = (await req.json()) as FechamentoPostBody;
    if (!body.periodo_inicio || !body.periodo_fim) {
      return NextResponse.json(
        { error: 'Período início e fim são obrigatórios.' },
        { status: 400 }
      );
    }

    const fechadoPor = body.fechado_por?.trim() || 'Patrícia';

    // Seleciona apenas itens NÃO fechados e NÃO recusados do período/obra
    let qItems = supabaseAdmin
      .from('field_time_attendance_items')
      .select('id, employee_id, valor_base, valor_congelado')
      .eq('company_id', GADAP_COMPANY_ID)
      .gte('work_date', body.periodo_inicio)
      .lte('work_date', body.periodo_fim)
      .in('status', ['AGUARDANDO', 'CONFIRMADO']);
    if (body.worksite_id) qItems = qItems.eq('worksite_id', body.worksite_id);

    const { data: itemsToClose } = await qItems;
    const itens = (itemsToClose || []) as Array<{
      id: string;
      employee_id: string;
      valor_base: number | string;
      valor_congelado: number | string;
    }>;

    const totalBruto = itens.reduce((a, i) => a + Number(i.valor_base || 0), 0);
    const totalBonus = itens.reduce(
      (a, i) => a + (Number(i.valor_congelado || 0) - Number(i.valor_base || 0)),
      0
    );

    const closingItems: Array<{
      company_id: string;
      closing_id: string;
      employee_id: string | null;
      tipo_item: 'DIARIA' | 'VALE' | 'ADIANT_FORMAL' | 'EMPRESTIMO';
      referencia_id: string;
      valor: number;
    }> = [];

    let totalDescontos = 0;
    const valeIds: string[] = [];
    const adiantIds: string[] = [];
    const parcelaIds: Array<{ instId: string; loanId: string; valor: number }> = [];

    if (body.incluir_vales) {
      let qV = supabaseAdmin
        .from('field_time_voucher_requests')
        .select('id, employee_id, valor_final')
        .eq('company_id', GADAP_COMPANY_ID)
        .gte('request_date', body.periodo_inicio)
        .lte('request_date', body.periodo_fim)
        .in('status', ['AGUARDANDO', 'APROVADO', 'PAGO']);
      if (body.worksite_id) qV = qV.eq('worksite_id', body.worksite_id);
      const { data: vales } = await qV;
      for (const v of (vales || []) as Array<{ id: string; employee_id: string; valor_final: number | string }>) {
        valeIds.push(v.id);
        totalDescontos += Number(v.valor_final || 0);
      }
    }

    if (body.incluir_adiant_formais) {
      const { data: adiant } = await supabaseAdmin
        .from('field_time_expense_requests')
        .select('id, employee_id, valor')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('tipo_pedido', 'ADIANT_FORMAL')
        .in('status', ['AGUARDANDO', 'APROVADO', 'PAGO']);
      for (const ad of (adiant || []) as Array<{ id: string; employee_id: string | null; valor: number | string }>) {
        adiantIds.push(ad.id);
        totalDescontos += Number(ad.valor || 0);
      }
    }

    if (body.incluir_parcelas_emprestimo) {
      const empIdsSet = new Set(itens.map((i) => i.employee_id));
      const { data: loans } = await supabaseAdmin
        .from('field_time_employee_loans')
        .select('id, employee_id, saldo_devedor')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('status', 'ATIVO');
      const { data: insts } = await supabaseAdmin
        .from('field_time_employee_loan_installments')
        .select('id, loan_id, valor, numero_parcela')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('status', 'EM_ABERTO')
        .order('numero_parcela', { ascending: true });

      for (const l of (loans || []) as Array<{ id: string; employee_id: string; saldo_devedor: number | string }>) {
        if (empIdsSet.size > 0 && !empIdsSet.has(l.employee_id)) continue;
        const prox = ((insts || []) as Array<{ id: string; loan_id: string; valor: number | string }>).find(
          (ins) => ins.loan_id === l.id
        );
        if (prox) {
          const valP = Number(prox.valor || 0);
          parcelaIds.push({ instId: prox.id, loanId: l.id, valor: valP });
          totalDescontos += valP;
        }
      }
    }

    const totalLiquido = Number((totalBruto + totalBonus - totalDescontos).toFixed(2));

    // Cria fechamento mantendo a obra ATIVA
    const { data: closing, error: errCl } = await supabaseAdmin
      .from('field_time_closings')
      .insert({
        company_id: GADAP_COMPANY_ID,
        worksite_id: body.worksite_id || null,
        periodo_inicio: body.periodo_inicio,
        periodo_fim: body.periodo_fim,
        incluiu_vales: body.incluir_vales,
        incluiu_adiant_formais: body.incluir_adiant_formais,
        incluiu_parcelas_emprestimo: body.incluir_parcelas_emprestimo,
        total_bruto_diarias: Number(totalBruto.toFixed(2)),
        total_bonificacoes: Number(totalBonus.toFixed(2)),
        total_descontos: Number(totalDescontos.toFixed(2)),
        total_liquido: totalLiquido,
        snapshot_json: {
          itensCount: itens.length,
          valesCount: valeIds.length,
          adiantCount: adiantIds.length,
          parcelasCount: parcelaIds.length,
        },
        fechado_por: fechadoPor,
      })
      .select('id')
      .single();

    if (errCl || !closing) {
      return NextResponse.json(
        { error: errCl?.message || 'Erro ao criar fechamento.' },
        { status: 500 }
      );
    }

    if (itens.length > 0) {
      await supabaseAdmin
        .from('field_time_attendance_items')
        .update({ status: 'FECHADO', closing_id: closing.id })
        .eq('company_id', GADAP_COMPANY_ID)
        .in(
          'id',
          itens.map((i) => i.id)
        );
      for (const i of itens) {
        closingItems.push({
          company_id: GADAP_COMPANY_ID,
          closing_id: closing.id,
          employee_id: i.employee_id,
          tipo_item: 'DIARIA',
          referencia_id: i.id,
          valor: Number(i.valor_congelado || 0),
        });
      }
    }

    if (valeIds.length > 0) {
      await supabaseAdmin
        .from('field_time_voucher_requests')
        .update({ status: 'FECHADO', closing_id: closing.id })
        .eq('company_id', GADAP_COMPANY_ID)
        .in('id', valeIds);
    }

    if (adiantIds.length > 0) {
      await supabaseAdmin
        .from('field_time_expense_requests')
        .update({ status: 'FECHADO', closing_id: closing.id })
        .eq('company_id', GADAP_COMPANY_ID)
        .in('id', adiantIds);
    }

    for (const p of parcelaIds) {
      await supabaseAdmin
        .from('field_time_employee_loan_installments')
        .update({ status: 'ABATIDA', closing_id: closing.id, abatida_em: new Date().toISOString() })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', p.instId);

      const { data: loanCur } = await supabaseAdmin
        .from('field_time_employee_loans')
        .select('saldo_devedor')
        .eq('id', p.loanId)
        .single();
      const novoSaldo = Math.max(0, Number(loanCur?.saldo_devedor || 0) - p.valor);
      await supabaseAdmin
        .from('field_time_employee_loans')
        .update({
          saldo_devedor: Number(novoSaldo.toFixed(2)),
          status: novoSaldo <= 0.01 ? 'QUITADO' : 'ATIVO',
        })
        .eq('id', p.loanId);
    }

    if (closingItems.length > 0) {
      await supabaseAdmin.from('field_time_closing_items').insert(closingItems);
    }

    await registrarAuditoriaV3({
      autor: fechadoPor,
      perfil: 'FINANCE_MANAGER',
      acao: 'FECHAMENTO_PARCIAL',
      entidade: 'field_time_closings',
      entidadeId: closing.id,
      depoisJson: {
        worksite_id: body.worksite_id || 'TODAS',
        periodo: `${body.periodo_inicio} a ${body.periodo_fim}`,
        totalLiquido,
      },
    });

    return NextResponse.json({
      ok: true,
      closing_id: closing.id,
      total_liquido: totalLiquido,
    });
  } catch (err) {
    console.error('[POST /api/gadap/fechamento]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
