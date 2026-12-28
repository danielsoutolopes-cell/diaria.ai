import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { assinarUrlMidia, bloquearSeCampo } from '@/lib/gadapAuth';
import {
  formatarDataBR,
  formatarMoedaBR,
  type SubcategoriaDespesaV3,
  type TipoDiariaV3,
  type TipoServicoObra,
} from '@/lib/gadapPontoDomain';
import {
  GADAP_COMPANY_ID,
  getErrorMessage,
  getHojeBrasiliaIso,
  getHoraBrasiliaHHMM,
  registrarAuditoriaV3,
} from '@/lib/gadapServerHelpers';
import type {
  AdminPontoItemDTO,
  AdminResponseDTO,
  AdminValeDTO,
  CampoPedidoDTO,
} from '@/lib/gadapApiContracts';

export const dynamic = 'force-dynamic';

interface BatchRow {
  id: string;
  codigo_curto: string;
  worksite_id: string;
  work_date: string;
  foto_inicio_status: 'OK' | 'PENDENTE';
  foto_fim_status: 'OK' | 'PENDENTE';
  selo_geo: string;
  distancia_obra_metros: number | string | null;
  status: string;
}

interface ItemRow {
  id: string;
  batch_id: string;
  worksite_id: string;
  employee_id: string;
  work_date: string;
  tipo_diaria: TipoDiariaV3;
  fator_diaria: number | string;
  valor_base: number | string;
  multiplicador_bonificacao: number;
  abono_bonificacao: number | string;
  motivo_bonificacao: string | null;
  valor_congelado: number | string;
  observacao_campo: string | null;
  status: string;
}

interface ValeRow {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  employee_id: string;
  request_date: string;
  solicitado_por: string;
  valor_padrao: number | string;
  valor_final: number | string;
  excecao: boolean;
  motivo_excecao: string | null;
  status: string;
}

interface PedidoRow {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  employee_id: string | null;
  tipo_pedido: 'REEMBOLSO' | 'ADIANT_VIAGEM' | 'ADIANT_FORMAL';
  subcategoria: SubcategoriaDespesaV3;
  request_date: string;
  solicitado_por: string;
  valor: number | string;
  motivo: string;
  prestacao_status: 'NAO_APLICAVEL' | 'PENDENTE' | 'ENVIADA' | 'CONFERIDA';
  valor_nota_prestada: number | string | null;
  nota_r2_key?: string | null;
  exige_aprovacao_dono: boolean;
  aprovado_dono_por: string | null;
  selo_geo: string;
  status: string;
}

interface CashboxRow {
  responsavel_nome: string;
  tipo_movimento: string;
  valor: number | string;
}

interface AuditRow {
  id: string;
  autor: string;
  perfil: string;
  acao: string;
  entidade: string;
  entidade_id: string | null;
  created_at: string;
}

interface AdminPatchBody {
  entidade: 'PONTO_BATCH' | 'PONTO_ITEM' | 'VALE' | 'PEDIDO';
  id: string;
  acao:
    | 'CONFIRMAR'
    | 'RECUSAR'
    | 'BONIFICACAO'
    | 'EXCECAO'
    | 'APROVAR'
    | 'PAGAR'
    | 'CONFERIR_NOTA'
    | 'EDITAR_SOLICITANTE';
  autor?: string;
  perfil?: string;
  solicitado_por?: string;
  multiplicador_bonificacao?: number;
  abono_bonificacao?: number;
  motivo_bonificacao?: string;
  valor_final?: number;
  motivo_excecao?: string;
}

type TipoMovimentoCaixinha =
  | 'SAIDA_ADIANTAMENTO'
  | 'PRESTACAO_NOTA'
  | 'DEVOLUCAO'
  | 'REEMBOLSO_DIFERENCA';

const TIPOS_MOVIMENTO_VALIDOS: TipoMovimentoCaixinha[] = [
  'SAIDA_ADIANTAMENTO',
  'PRESTACAO_NOTA',
  'DEVOLUCAO',
  'REEMBOLSO_DIFERENCA',
];

interface AdminPostCaixinhaBody {
  acao: 'MOVIMENTO_CAIXINHA';
  responsavel_nome: string;
  tipo_movimento: TipoMovimentoCaixinha;
  valor: number;
  descricao: string;
  criado_por?: string;
  expense_request_id?: string | null;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_admin');
  if (denied) return denied;
  try {
    const dataFiltro = req.nextUrl.searchParams.get('data') || getHojeBrasiliaIso();

    const [
      { data: wsRaw },
      { data: empRaw },
      { data: batchRaw },
      { data: itemRaw },
      { data: valeRaw },
      { data: pedidoRaw },
      { data: photosRaw },
      { data: cashRaw },
      { data: auditRaw },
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
        .select(
          'id, codigo_curto, worksite_id, work_date, foto_inicio_status, foto_fim_status, selo_geo, distancia_obra_metros, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('work_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(80),
      supabaseAdmin
        .from('field_time_attendance_items')
        .select(
          'id, batch_id, worksite_id, employee_id, work_date, tipo_diaria, fator_diaria, valor_base, multiplicador_bonificacao, abono_bonificacao, motivo_bonificacao, valor_congelado, observacao_campo, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('work_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(200),
      supabaseAdmin
        .from('field_time_voucher_requests')
        .select(
          'id, codigo_curto, worksite_id, employee_id, request_date, solicitado_por, valor_padrao, valor_final, excecao, motivo_excecao, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('request_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(120),
      supabaseAdmin
        .from('field_time_expense_requests')
        .select(
          'id, codigo_curto, worksite_id, employee_id, tipo_pedido, subcategoria, request_date, solicitado_por, valor, motivo, prestacao_status, valor_nota_prestada, nota_r2_key, exige_aprovacao_dono, aprovado_dono_por, selo_geo, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('request_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(120),
      supabaseAdmin
        .from('field_time_worksite_day_photos')
        .select('batch_id, tipo_foto, r2_key')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(200),
      supabaseAdmin
        .from('field_time_cashbox_movements')
        .select('responsavel_nome, tipo_movimento, valor')
        .eq('company_id', GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_audit_log')
        .select('id, autor, perfil, acao, entidade, entidade_id, created_at')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    const wsMap = new Map<string, { nome: string; tipo_servico: TipoServicoObra }>(
      ((wsRaw || []) as Array<{ id: string; nome: string; tipo_servico: TipoServicoObra }>).map(
        (w) => [w.id, { nome: w.nome, tipo_servico: w.tipo_servico }]
      )
    );
    const empMap = new Map<string, string>(
      ((empRaw || []) as Array<{ id: string; nome: string }>).map((e) => [e.id, e.nome])
    );

    const batches = (batchRaw || []) as BatchRow[];
    const batchMap = new Map<string, BatchRow>(batches.map((b) => [b.id, b]));
    const fotosPorBatch = new Map<string, Array<{ tipo: string; url: string }>>();
    for (const ph of (photosRaw || []) as Array<{ batch_id: string; tipo_foto: string; r2_key: string }>) {
      if (!ph.r2_key || !ph.r2_key.startsWith('gadap-ponto-diario/')) continue;
      const list = fotosPorBatch.get(ph.batch_id) || [];
      list.push({ tipo: ph.tipo_foto, url: assinarUrlMidia(ph.r2_key, 900) });
      fotosPorBatch.set(ph.batch_id, list);
    }

    const filaPontos: AdminPontoItemDTO[] = ((itemRaw || []) as ItemRow[]).map((i) => {
      const b = batchMap.get(i.batch_id);
      const ws = wsMap.get(i.worksite_id);
      return {
        id: i.id,
        batch_id: i.batch_id,
        codigo_curto: b?.codigo_curto || '#LOT',
        worksite_id: i.worksite_id,
        obra_nome: ws?.nome || 'Obra',
        tipo_servico: ws?.tipo_servico || 'PISCINA',
        employee_id: i.employee_id,
        employee_nome: empMap.get(i.employee_id) || 'Colaborador',
        work_date: i.work_date,
        tipo_diaria: i.tipo_diaria,
        fator_diaria: Number(i.fator_diaria) === 0.5 ? 0.5 : 1.0,
        valor_base: Number(i.valor_base || 0),
        multiplicador_bonificacao: Number(i.multiplicador_bonificacao || 1),
        abono_bonificacao: Number(i.abono_bonificacao || 0),
        motivo_bonificacao: i.motivo_bonificacao,
        valor_congelado: Number(i.valor_congelado || 0),
        observacao_campo: i.observacao_campo,
        foto_inicio_status: b?.foto_inicio_status || 'PENDENTE',
        foto_fim_status: b?.foto_fim_status || 'PENDENTE',
        fotos_urls: fotosPorBatch.get(i.batch_id) || [],
        selo_geo: b?.selo_geo || 'SEM_GPS',
        distancia_obra_metros:
          b?.distancia_obra_metros === null || b?.distancia_obra_metros === undefined
            ? null
            : Number(b.distancia_obra_metros),
        status: i.status,
      };
    });

    const filaVales: AdminValeDTO[] = ((valeRaw || []) as ValeRow[]).map((v) => ({
      id: v.id,
      codigo_curto: v.codigo_curto,
      worksite_id: v.worksite_id,
      obra_nome: v.worksite_id ? wsMap.get(v.worksite_id)?.nome || 'Obra' : 'Geral',
      employee_id: v.employee_id,
      employee_nome: empMap.get(v.employee_id) || 'Colaborador',
      request_date: v.request_date,
      solicitado_por: v.solicitado_por,
      valor_padrao: Number(v.valor_padrao || 100),
      valor_final: Number(v.valor_final || 100),
      excecao: Boolean(v.excecao),
      motivo_excecao: v.motivo_excecao,
      status: v.status,
    }));

    const filaPedidos: CampoPedidoDTO[] = ((pedidoRaw || []) as PedidoRow[]).map((p) => ({
      id: p.id,
      codigo_curto: p.codigo_curto,
      worksite_id: p.worksite_id,
      obra_nome: p.worksite_id ? wsMap.get(p.worksite_id)?.nome || 'Obra' : 'Geral',
      employee_id: p.employee_id,
      employee_nome: p.employee_id ? empMap.get(p.employee_id) || 'Colaborador' : null,
      tipo_pedido: p.tipo_pedido,
      subcategoria: p.subcategoria,
      request_date: p.request_date,
      solicitado_por: p.solicitado_por,
      valor: Number(p.valor || 0),
      motivo: p.motivo,
      prestacao_status: p.prestacao_status,
      valor_nota_prestada:
        p.valor_nota_prestada === null ? null : Number(p.valor_nota_prestada),
      exige_aprovacao_dono: Boolean(p.exige_aprovacao_dono),
      aprovado_dono_por: p.aprovado_dono_por,
      selo_geo: p.selo_geo,
      nota_url:
        p.nota_r2_key && p.nota_r2_key.startsWith('gadap-ponto-diario/')
          ? assinarUrlMidia(p.nota_r2_key, 900)
          : null,
      status: p.status,
    }));

    const auditoriaRecente = (auditRaw || []) as AuditRow[];

    // Saldo Caixinha por responsável
    const cashMap = new Map<string, number>();
    for (const c of (cashRaw || []) as CashboxRow[]) {
      const atual = cashMap.get(c.responsavel_nome) || 0;
      const v = Number(c.valor || 0);
      if (c.tipo_movimento === 'SAIDA_ADIANTAMENTO' || c.tipo_movimento === 'REEMBOLSO_DIFERENCA') {
        cashMap.set(c.responsavel_nome, Number((atual + v).toFixed(2)));
      } else {
        cashMap.set(c.responsavel_nome, Number((atual - v).toFixed(2)));
      }
    }
    const saldoCaixinhaPorResponsavel = Array.from(cashMap.entries()).map(
      ([responsavel, saldo]) => ({ responsavel, saldo })
    );

    const bloqueiosDia = auditoriaRecente.filter(
      (a) => a.acao === 'BLOQUEIO_JORNADA_EXCEDIDA' && a.created_at.startsWith(dataFiltro)
    ).length;

    const kpis = {
      pontosAguardando: filaPontos.filter((p) => p.status === 'AGUARDANDO').length,
      fotosPendentes: batches.filter(
        (b) => b.status !== 'RECUSADO' && (b.foto_inicio_status === 'PENDENTE' || b.foto_fim_status === 'PENDENTE')
      ).length,
      valesFila: filaVales.filter((v) => v.status === 'AGUARDANDO').length,
      valesExcecao: filaVales.filter((v) => v.excecao).length,
      notasPendentes: filaPedidos.filter(
        (p) => p.tipo_pedido === 'ADIANT_VIAGEM' && p.prestacao_status === 'PENDENTE'
      ).length,
      exigeJoabson: filaPedidos.filter(
        (p) => p.exige_aprovacao_dono && p.status === 'AGUARDANDO'
      ).length,
      bloqueiosDia,
      saldoCaixinhaPorResponsavel,
    };

    // Consolidado do Dia (Template 7 — Diretoria com R$ e Operacional sem R$)
    const pontosDia = filaPontos.filter((p) => p.work_date === dataFiltro && p.status !== 'RECUSADO');
    const valesDia = filaVales.filter((v) => v.request_date === dataFiltro && v.status !== 'RECUSADO');
    const pedidosDia = filaPedidos.filter((p) => p.request_date === dataFiltro && p.status !== 'RECUSADO');

    const porObraDia = new Map<string, AdminPontoItemDTO[]>();
    for (const p of pontosDia) {
      const list = porObraDia.get(p.obra_nome) || [];
      list.push(p);
      porObraDia.set(p.obra_nome, list);
    }

    let totalConfirmadoDia = 0;
    let totalAguardandoDia = 0;
    const linhasObraDir: string[] = [];
    const linhasObraOp: string[] = [];

    for (const [obraNome, itensObra] of Array.from(porObraDia.entries())) {
      const conf = itensObra
        .filter((i) => i.status === 'CONFIRMADO' || i.status === 'FECHADO')
        .reduce((acc, i) => acc + i.valor_congelado, 0);
      const agu = itensObra
        .filter((i) => i.status === 'AGUARDANDO')
        .reduce((acc, i) => acc + i.valor_congelado, 0);
      const base = itensObra.reduce((acc, i) => acc + i.valor_base, 0);
      const bonus = itensObra.reduce((acc, i) => acc + (i.valor_congelado - i.valor_base), 0);
      totalConfirmadoDia += conf;
      totalAguardandoDia += agu;

      const amostra = itensObra[0];
      const seloLabel =
        amostra.selo_geo === 'DENTRO_OBRA'
          ? 'dentro da obra'
          : amostra.selo_geo === 'FORA_RAIO'
            ? `A ${amostra.distancia_obra_metros ?? '?'} m da obra`
            : 'sem GPS';
      const fotosLabel = `início ${amostra.foto_inicio_status} / fim ${amostra.foto_fim_status}`;

      linhasObraDir.push(
        `• *${obraNome} (${amostra.tipo_servico})* — ${itensObra.length} pessoa(s) | Confirmado: ${formatarMoedaBR(conf)} | Aguardando: ${formatarMoedaBR(agu)} (${amostra.codigo_curto})\n` +
          `  ↳ Base: ${formatarMoedaBR(base)}${bonus > 0 ? ` + Bonificação: ${formatarMoedaBR(bonus)}` : ''}\n` +
          `  ↳ Selo: ${seloLabel} | Fotos: ${fotosLabel}`
      );
      linhasObraOp.push(
        `• *${obraNome}* — ${itensObra.length} pessoa(s) (${amostra.codigo_curto})\n` +
          `  ↳ Fotos: ${fotosLabel} | Selo: ${seloLabel}`
      );
    }

    const valesAprovDia = valesDia.filter((v) => v.status === 'APROVADO' || v.status === 'PAGO' || v.status === 'FECHADO');
    const valesPendDia = valesDia.filter((v) => v.status === 'AGUARDANDO');
    const reembAguDia = pedidosDia
      .filter((p) => p.tipo_pedido === 'REEMBOLSO' && p.status === 'AGUARDANDO')
      .reduce((a, b) => a + b.valor, 0);
    const adiantPendNota = filaPedidos
      .filter((p) => p.tipo_pedido === 'ADIANT_VIAGEM' && p.prestacao_status === 'PENDENTE')
      .reduce((a, b) => a + b.valor, 0);

    const horaAgora = getHoraBrasiliaHHMM();
    const consolidadoDiretoria = [
      `*CONSOLIDADO DO DIA — GADAP Ponto diário | Jhoston Revest*`,
      `Data: ${formatarDataBR(dataFiltro)} | Gerado às ${horaAgora}`,
      ``,
      `*OBRAS COM MOVIMENTO (${porObraDia.size})*`,
      ...(linhasObraDir.length ? linhasObraDir : ['• Nenhum ponto registrado nesta data.']),
      ``,
      `*FINANCEIRO DO DIA*`,
      `• Vales aprovados/pagos: ${valesAprovDia.length} (${formatarMoedaBR(valesAprovDia.reduce((a, b) => a + b.valor_final, 0))}) — ${valesDia.filter((v) => v.excecao).length} exceção(ões) | Pendentes: ${valesPendDia.length}`,
      `• Reembolsos aguardando: ${formatarMoedaBR(reembAguDia)} | Adiant. viagem pend. nota: ${formatarMoedaBR(adiantPendNota)}`,
      `• Alertas limite Joabson: ${kpis.exigeJoabson} | Tentativas bloqueadas (>1,0 dia): ${bloqueiosDia}`,
      ``,
      `*RESUMO RÁPIDO*`,
      `Confirmado (diárias + bônus): ${formatarMoedaBR(totalConfirmadoDia)} | Em fila p/ aprovar: ${formatarMoedaBR(totalAguardandoDia + reembAguDia)}`,
    ].join('\n');

    const consolidadoOperacional = [
      `*RESUMO OPERACIONAL — GADAP Ponto diário | Jhoston Revest*`,
      `Data: ${formatarDataBR(dataFiltro)} | Atualizado às ${horaAgora}`,
      ``,
      `*OBRAS DO DIA (${porObraDia.size})*`,
      ...(linhasObraOp.length ? linhasObraOp : ['• Nenhum ponto registrado nesta data.']),
      ``,
      `• Lotes com foto pendente: ${kpis.fotosPendentes}`,
      `• Notas de viagem pendentes: ${kpis.notasPendentes}`,
      `(Valores financeiros disponíveis apenas no app administrativo.)`,
    ].join('\n');

    const response: AdminResponseDTO = {
      data: dataFiltro,
      kpis,
      filaPontos,
      filaVales,
      filaPedidos,
      auditoriaRecente,
      consolidadoDiretoria,
      consolidadoOperacional,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('[GET /api/gadap/admin]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_admin');
  if (denied) return denied;
  try {
    const body = (await req.json()) as AdminPatchBody;
    const autor = body.autor?.trim() || 'Patrícia';
    const perfil = body.perfil?.trim() || 'FINANCE_MANAGER';

    if (!body.id || !body.entidade || !body.acao) {
      return NextResponse.json({ error: 'Parâmetros obrigatórios ausentes.' }, { status: 400 });
    }

    if (body.entidade === 'PONTO_BATCH') {
      const novoStatus = body.acao === 'RECUSAR' ? 'RECUSADO' : 'CONFIRMADO';
      await supabaseAdmin
        .from('field_time_attendance_batches')
        .update({ status: novoStatus })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id);
      await supabaseAdmin
        .from('field_time_attendance_items')
        .update({ status: novoStatus })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('batch_id', body.id)
        .neq('status', 'FECHADO');

      await registrarAuditoriaV3({
        autor,
        perfil,
        acao: `PONTO_BATCH_${novoStatus}`,
        entidade: 'field_time_attendance_batches',
        entidadeId: body.id,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.entidade === 'PONTO_ITEM') {
      const { data: itemRaw } = await supabaseAdmin
        .from('field_time_attendance_items')
        .select('id, valor_base, multiplicador_bonificacao, abono_bonificacao, valor_congelado, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id)
        .single();
      if (!itemRaw) {
        return NextResponse.json({ error: 'Item não encontrado.' }, { status: 404 });
      }
      if (itemRaw.status === 'FECHADO') {
        return NextResponse.json(
          { error: 'Item já FECHADO não pode ser alterado.' },
          { status: 409 }
        );
      }

      if (body.acao === 'BONIFICACAO') {
        const motivo = body.motivo_bonificacao?.trim() || '';
        const mult = Math.max(1, Math.floor(Number(body.multiplicador_bonificacao || 1)));
        const abono = Math.max(0, Number(body.abono_bonificacao || 0));
        if ((mult > 1 || abono > 0) && motivo.length < 3) {
          return NextResponse.json(
            { error: 'Motivo obrigatório para aplicar bonificação eventual.' },
            { status: 400 }
          );
        }
        const novoCongelado = Number((Number(itemRaw.valor_base) * mult + abono).toFixed(2));
        const { error } = await supabaseAdmin
          .from('field_time_attendance_items')
          .update({
            multiplicador_bonificacao: mult,
            abono_bonificacao: abono,
            motivo_bonificacao: mult === 1 && abono === 0 ? null : motivo,
            bonificacao_aplicada_por: autor,
            valor_congelado: novoCongelado,
          })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });

        await registrarAuditoriaV3({
          autor,
          perfil,
          acao: 'BONIFICACAO_EVENTUAL',
          entidade: 'field_time_attendance_items',
          entidadeId: body.id,
          antesJson: itemRaw as Record<string, unknown>,
          depoisJson: { mult, abono, motivo, valor_congelado: novoCongelado },
        });
        return NextResponse.json({ ok: true, valor_congelado: novoCongelado });
      }

      const novoStatus = body.acao === 'RECUSAR' ? 'RECUSADO' : 'CONFIRMADO';
      await supabaseAdmin
        .from('field_time_attendance_items')
        .update({ status: novoStatus })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id);

      await registrarAuditoriaV3({
        autor,
        perfil,
        acao: `PONTO_ITEM_${novoStatus}`,
        entidade: 'field_time_attendance_items',
        entidadeId: body.id,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.entidade === 'VALE') {
      const { data: valeRaw } = await supabaseAdmin
        .from('field_time_voucher_requests')
        .select('id, valor_padrao, valor_final, excecao, motivo_excecao, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id)
        .single();
      if (!valeRaw) return NextResponse.json({ error: 'Vale não encontrado.' }, { status: 404 });

      if (body.acao === 'EXCECAO') {
        const motivo = body.motivo_excecao?.trim() || '';
        const valorFinal = Number(body.valor_final);
        if (!valorFinal || valorFinal <= 0 || motivo.length < 3) {
          return NextResponse.json(
            { error: 'Valor positivo e motivo obrigatório para exceção de vale.' },
            { status: 400 }
          );
        }
        await supabaseAdmin
          .from('field_time_voucher_requests')
          .update({
            valor_final: valorFinal,
            excecao: valorFinal !== Number(valeRaw.valor_padrao),
            motivo_excecao: motivo,
          })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.id);

        await registrarAuditoriaV3({
          autor,
          perfil,
          acao: 'VALE_EXCECAO',
          entidade: 'field_time_voucher_requests',
          entidadeId: body.id,
          antesJson: valeRaw as Record<string, unknown>,
          depoisJson: { valor_final: valorFinal, motivo_excecao: motivo },
        });
        return NextResponse.json({ ok: true });
      }

      const novoStatus =
        body.acao === 'RECUSAR' ? 'RECUSADO' : body.acao === 'PAGAR' ? 'PAGO' : 'APROVADO';
      await supabaseAdmin
        .from('field_time_voucher_requests')
        .update({ status: novoStatus })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id);

      await registrarAuditoriaV3({
        autor,
        perfil,
        acao: `VALE_${novoStatus}`,
        entidade: 'field_time_voucher_requests',
        entidadeId: body.id,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.entidade === 'PEDIDO') {
      const { data: pedRaw } = await supabaseAdmin
        .from('field_time_expense_requests')
        .select('id, tipo_pedido, solicitado_por, valor, valor_nota_prestada, motivo, prestacao_status, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id)
        .single();
      if (!pedRaw) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });

      if (body.acao === 'EDITAR_SOLICITANTE') {
        const novoSolicitante = body.solicitado_por?.trim() || '';
        if (novoSolicitante.length < 2) {
          return NextResponse.json(
            { error: 'Informe o nome do solicitante.' },
            { status: 400 }
          );
        }
        await supabaseAdmin
          .from('field_time_expense_requests')
          .update({ solicitado_por: novoSolicitante })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.id);

        await registrarAuditoriaV3({
          autor,
          perfil,
          acao: 'PEDIDO_EDITAR_SOLICITANTE',
          entidade: 'field_time_expense_requests',
          entidadeId: body.id,
          antesJson: { solicitado_por: pedRaw.solicitado_por },
          depoisJson: { solicitado_por: novoSolicitante },
        });
        return NextResponse.json({ ok: true });
      }

      if (body.acao === 'CONFERIR_NOTA') {
        if (pedRaw.prestacao_status === 'CONFERIDA') {
          return NextResponse.json({ ok: true, idempotente: true });
        }

        const valorNota = Number(pedRaw.valor_nota_prestada ?? pedRaw.valor ?? 0);
        await supabaseAdmin
          .from('field_time_expense_requests')
          .update({
            prestacao_status: 'CONFERIDA',
            valor_nota_prestada: valorNota,
          })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.id);

        const { data: movExistente } = await supabaseAdmin
          .from('field_time_cashbox_movements')
          .select('id')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('expense_request_id', pedRaw.id)
          .eq('tipo_movimento', 'PRESTACAO_NOTA')
          .maybeSingle();

        if (!movExistente) {
          await supabaseAdmin.from('field_time_cashbox_movements').insert({
            company_id: GADAP_COMPANY_ID,
            responsavel_nome: pedRaw.solicitado_por,
            expense_request_id: pedRaw.id,
            tipo_movimento: 'PRESTACAO_NOTA',
            valor: valorNota,
            descricao: `Nota conferida — ${pedRaw.motivo}`,
            criado_por: autor,
          });
        }

        await registrarAuditoriaV3({
          autor,
          perfil,
          acao: 'NOTA_CONFERIDA',
          entidade: 'field_time_expense_requests',
          entidadeId: body.id,
        });
        return NextResponse.json({ ok: true });
      }

      // Idempotência para clique duplo em PAGAR
      if (
        body.acao === 'PAGAR' &&
        (pedRaw.status === 'PAGO' || pedRaw.status === 'FECHADO')
      ) {
        return NextResponse.json({ ok: true, idempotente: true });
      }

      const novoStatus =
        body.acao === 'RECUSAR' ? 'RECUSADO' : body.acao === 'PAGAR' ? 'PAGO' : 'APROVADO';
      const updatePayload: Record<string, unknown> = { status: novoStatus };
      if (perfil === 'OWNER' && (body.acao === 'APROVAR' || body.acao === 'PAGAR')) {
        updatePayload.aprovado_dono_por = autor;
      }

      await supabaseAdmin
        .from('field_time_expense_requests')
        .update(updatePayload)
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.id);

      // Ao pagar ADIANT_VIAGEM, registra saída no livro-razão da caixinha (sem duplicar)
      if (body.acao === 'PAGAR' && pedRaw.tipo_pedido === 'ADIANT_VIAGEM') {
        const { data: saidaExistente } = await supabaseAdmin
          .from('field_time_cashbox_movements')
          .select('id')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('expense_request_id', pedRaw.id)
          .eq('tipo_movimento', 'SAIDA_ADIANTAMENTO')
          .maybeSingle();

        if (!saidaExistente) {
          await supabaseAdmin.from('field_time_cashbox_movements').insert({
            company_id: GADAP_COMPANY_ID,
            responsavel_nome: pedRaw.solicitado_por,
            expense_request_id: pedRaw.id,
            tipo_movimento: 'SAIDA_ADIANTAMENTO',
            valor: Number(pedRaw.valor || 0),
            descricao: `Adiantamento viagem — ${pedRaw.motivo}`,
            criado_por: autor,
          });
        }
      }

      await registrarAuditoriaV3({
        autor,
        perfil,
        acao: `PEDIDO_${novoStatus}`,
        entidade: 'field_time_expense_requests',
        entidadeId: body.id,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Entidade inválida.' }, { status: 400 });
  } catch (err) {
    console.error('[PATCH /api/gadap/admin]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_admin');
  if (denied) return denied;
  try {
    const body = (await req.json()) as AdminPostCaixinhaBody;
    if (body.acao !== 'MOVIMENTO_CAIXINHA') {
      return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
    }

    const responsavelNome = body.responsavel_nome?.trim() || '';
    const descricao = body.descricao?.trim() || '';
    const criadoPor = body.criado_por?.trim() || 'Patrícia';
    const valor = Number(body.valor);

    if (!responsavelNome) {
      return NextResponse.json(
        { error: 'Informe o responsável do caixinha.' },
        { status: 400 }
      );
    }
    if (!TIPOS_MOVIMENTO_VALIDOS.includes(body.tipo_movimento)) {
      return NextResponse.json(
        { error: 'Tipo de movimento inválido.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json(
        { error: 'Informe um valor maior que zero.' },
        { status: 400 }
      );
    }
    if (descricao.length < 3) {
      return NextResponse.json(
        { error: 'Informe uma descrição com pelo menos 3 caracteres.' },
        { status: 400 }
      );
    }

    const { data: empMatch } = await supabaseAdmin
      .from('field_time_employees')
      .select('id')
      .eq('company_id', GADAP_COMPANY_ID)
      .ilike('nome', `%${responsavelNome}%`)
      .limit(1)
      .maybeSingle();

    const { data: movCriado, error: insertError } = await supabaseAdmin
      .from('field_time_cashbox_movements')
      .insert({
        company_id: GADAP_COMPANY_ID,
        responsavel_employee_id: empMatch?.id || null,
        responsavel_nome: responsavelNome,
        expense_request_id: body.expense_request_id || null,
        tipo_movimento: body.tipo_movimento,
        valor: Number(valor.toFixed(2)),
        descricao,
        criado_por: criadoPor,
      })
      .select('id, responsavel_nome, tipo_movimento, valor, descricao, criado_por, created_at')
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    if (body.expense_request_id && body.tipo_movimento === 'PRESTACAO_NOTA') {
      await supabaseAdmin
        .from('field_time_expense_requests')
        .update({
          prestacao_status: 'CONFERIDA',
          valor_nota_prestada: Number(valor.toFixed(2)),
        })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.expense_request_id);
    }

    await registrarAuditoriaV3({
      autor: criadoPor,
      perfil: 'OWNER',
      acao: `CAIXINHA_${body.tipo_movimento}`,
      entidade: 'field_time_cashbox_movements',
      entidadeId: movCriado?.id || null,
      depoisJson: {
        responsavel_nome: responsavelNome,
        tipo_movimento: body.tipo_movimento,
        valor: Number(valor.toFixed(2)),
        descricao,
        expense_request_id: body.expense_request_id || null,
      },
    });

    return NextResponse.json({ ok: true, movimento: movCriado }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/gadap/admin]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
