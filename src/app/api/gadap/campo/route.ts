import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import {
  avaliarSeloGeo,
  calcularValorDiariaServerV3,
  SUBCATEGORIAS_DESPESA_V3,
  templatePedidoWhatsApp,
  templatePontoWhatsApp,
  templateValeWhatsApp,
  type RateV3,
  type SubcategoriaDespesaV3,
  type TipoDiariaV3,
  type TipoServicoObra,
} from '@/lib/gadapPontoDomain';
import {
  carregarSettingsV3,
  GADAP_COMPANY_ID,
  getErrorMessage,
  getHojeBrasiliaIso,
  getHoraBrasiliaHHMM,
  registrarAuditoriaV3,
} from '@/lib/gadapServerHelpers';
import type {
  CampoBatchDTO,
  CampoEmployeeDTO,
  CampoGetResponseDTO,
  CampoPedidoDTO,
  CampoValeDTO,
  CampoWorksiteDTO,
} from '@/lib/gadapApiContracts';

export const dynamic = 'force-dynamic';

interface WorksiteRow {
  id: string;
  codigo: string;
  nome: string;
  cidade: string | null;
  tipo_servico: TipoServicoObra;
  latitude: number | null;
  longitude: number | null;
  raio_metros: number;
  equipe_padrao: string;
  status: 'ATIVA' | 'ENCERRADA';
}

interface EmployeeRow {
  id: string;
  codigo: string;
  nome: string;
  funcao: string;
  equipe_codigo: string;
  motorista: boolean;
  regime: 'DIARISTA' | 'MENSALISTA';
}

interface RateRow {
  employee_id: string;
  vigencia_inicio: string;
  vigencia_fim: string | null;
  valor_obra: number | string | null;
  valor_piscina: number | string | null;
  valor_impermeabilizacao: number | string | null;
  valor_chuva_custom: number | string | null;
}

interface BatchDbRow {
  id: string;
  codigo_curto: string;
  worksite_id: string;
  work_date: string;
  lancado_por: string;
  selo_geo: 'DENTRO_OBRA' | 'FORA_RAIO' | 'SEM_GPS';
  distancia_obra_metros: number | string | null;
  foto_inicio_status: 'OK' | 'PENDENTE';
  foto_fim_status: 'OK' | 'PENDENTE';
  status: string;
}

interface ItemDbRow {
  id: string;
  batch_id: string;
  employee_id: string;
  tipo_diaria: TipoDiariaV3;
  fator_diaria: number | string;
  observacao_campo: string | null;
  status: string;
}

interface ValeDbRow {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  employee_id: string;
  request_date: string;
  solicitado_por: string;
  status: string;
}

interface PedidoDbRow {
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
  exige_aprovacao_dono: boolean;
  aprovado_dono_por: string | null;
  selo_geo: string;
  status: string;
}

type CampoPostBody =
  | {
      acao: 'PONTO';
      id_requisicao?: string;
      worksite_id: string;
      work_date: string;
      lancado_por: string;
      hora_ato?: string;
      latitude?: number | null;
      longitude?: number | null;
      precisao_metros?: number | null;
      foto_inicio_ok?: boolean;
      foto_fim_ok?: boolean;
      observacao?: string;
      itens: Array<{
        employee_id: string;
        tipo_diaria: TipoDiariaV3;
        fator_diaria?: number;
        observacao_campo?: string;
      }>;
    }
  | {
      acao: 'VALE';
      id_requisicao?: string;
      worksite_id?: string | null;
      request_date: string;
      solicitado_por: string;
      hora_ato?: string;
      employee_ids: string[];
    }
  | {
      acao: 'PEDIDO';
      id_requisicao?: string;
      worksite_id?: string | null;
      employee_id?: string | null;
      tipo_pedido: 'REEMBOLSO' | 'ADIANT_VIAGEM' | 'ADIANT_FORMAL';
      subcategoria: SubcategoriaDespesaV3;
      request_date?: string;
      solicitado_por: string;
      valor: number;
      motivo: string;
      nota_anexada?: boolean;
      latitude?: number | null;
      longitude?: number | null;
    }
  | {
      acao: 'FOTO_TARDIA';
      batch_id: string;
      enviado_por?: string;
      r2_key?: string;
      latitude?: number | null;
      longitude?: number | null;
    }
  | {
      acao: 'PRESTACAO_NOTA';
      expense_request_id: string;
      valor_nota_prestada: number;
      nota_r2_key?: string;
      enviado_por?: string;
    };

function pickRateVigente(rates: RateRow[], employeeId: string, workDate: string): RateV3 | null {
  const candidates = rates
    .filter(
      (r) =>
        r.employee_id === employeeId &&
        r.vigencia_inicio <= workDate &&
        (!r.vigencia_fim || r.vigencia_fim >= workDate)
    )
    .sort((a, b) => (a.vigencia_inicio < b.vigencia_inicio ? 1 : -1));

  const picked = candidates[0] || rates.find((r) => r.employee_id === employeeId);
  if (!picked) return null;

  return {
    valor_obra: picked.valor_obra === null ? null : Number(picked.valor_obra),
    valor_piscina: picked.valor_piscina === null ? null : Number(picked.valor_piscina),
    valor_impermeabilizacao:
      picked.valor_impermeabilizacao === null ? null : Number(picked.valor_impermeabilizacao),
    valor_chuva_custom:
      picked.valor_chuva_custom === null ? null : Number(picked.valor_chuva_custom),
  };
}

export async function GET(): Promise<NextResponse> {
  try {
    const [
      settings,
      { data: wsData },
      { data: allWsData },
      { data: empData },
      { data: batchData },
      { data: itemData },
      { data: valeData },
      { data: pedidoData },
    ] = await Promise.all([
      carregarSettingsV3(GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_worksites')
        .select('id, codigo, nome, cidade, tipo_servico, latitude, longitude, raio_metros, equipe_padrao, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('status', 'ATIVA')
        .order('codigo', { ascending: true }),
      supabaseAdmin
        .from('field_time_worksites')
        .select('id, nome')
        .eq('company_id', GADAP_COMPANY_ID),
      // ZERO valores financeiros nem PIX nesta consulta (segurança de campo)
      supabaseAdmin
        .from('field_time_employees')
        .select('id, codigo, nome, funcao, equipe_codigo, motorista, regime')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('ativo', true)
        .order('nome', { ascending: true }),
      supabaseAdmin
        .from('field_time_attendance_batches')
        .select(
          'id, codigo_curto, worksite_id, work_date, lancado_por, selo_geo, distancia_obra_metros, foto_inicio_status, foto_fim_status, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(30),
      supabaseAdmin
        .from('field_time_attendance_items')
        .select('id, batch_id, employee_id, tipo_diaria, fator_diaria, observacao_campo, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(250),
      supabaseAdmin
        .from('field_time_voucher_requests')
        .select('id, codigo_curto, worksite_id, employee_id, request_date, solicitado_por, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(30),
      supabaseAdmin
        .from('field_time_expense_requests')
        .select(
          'id, codigo_curto, worksite_id, employee_id, tipo_pedido, subcategoria, request_date, solicitado_por, valor, motivo, prestacao_status, valor_nota_prestada, exige_aprovacao_dono, aprovado_dono_por, selo_geo, status'
        )
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    const worksites = (wsData || []) as WorksiteRow[];
    const allWsMap = new Map<string, string>(
      ((allWsData || []) as Array<{ id: string; nome: string }>).map((w) => [w.id, w.nome])
    );
    const employees = (empData || []) as EmployeeRow[];
    const empMap = new Map<string, string>(employees.map((e) => [e.id, e.nome]));
    const items = (itemData || []) as ItemDbRow[];

    const meusLotes: CampoBatchDTO[] = ((batchData || []) as BatchDbRow[]).map((b) => ({
      id: b.id,
      codigo_curto: b.codigo_curto,
      worksite_id: b.worksite_id,
      obra_nome: allWsMap.get(b.worksite_id) || 'Obra',
      work_date: b.work_date,
      lancado_por: b.lancado_por,
      selo_geo: b.selo_geo,
      distancia_obra_metros:
        b.distancia_obra_metros === null ? null : Number(b.distancia_obra_metros),
      foto_inicio_status: b.foto_inicio_status,
      foto_fim_status: b.foto_fim_status,
      status: b.status,
      itens: items
        .filter((i) => i.batch_id === b.id)
        .map((i) => ({
          id: i.id,
          employee_id: i.employee_id,
          employee_nome: empMap.get(i.employee_id) || 'Colaborador',
          tipo_diaria: i.tipo_diaria,
          fator_diaria: Number(i.fator_diaria) === 0.5 ? 0.5 : 1.0,
          observacao_campo: i.observacao_campo,
          status: i.status,
        })),
    }));

    const meusVales: CampoValeDTO[] = ((valeData || []) as ValeDbRow[]).map((v) => ({
      id: v.id,
      codigo_curto: v.codigo_curto,
      worksite_id: v.worksite_id,
      obra_nome: v.worksite_id ? allWsMap.get(v.worksite_id) || 'Obra' : 'Geral',
      employee_id: v.employee_id,
      employee_nome: empMap.get(v.employee_id) || 'Colaborador',
      request_date: v.request_date,
      solicitado_por: v.solicitado_por,
      status: v.status,
    }));

    const meusPedidos: CampoPedidoDTO[] = ((pedidoData || []) as PedidoDbRow[]).map((p) => ({
      id: p.id,
      codigo_curto: p.codigo_curto,
      worksite_id: p.worksite_id,
      obra_nome: p.worksite_id ? allWsMap.get(p.worksite_id) || 'Obra' : 'Geral',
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
      status: p.status,
    }));

    const payload: CampoGetResponseDTO = {
      worksites: worksites as CampoWorksiteDTO[],
      employees: employees as CampoEmployeeDTO[],
      meusLotes,
      meusVales,
      meusPedidos,
      settingsPublic: {
        copiar_whatsapp_transicao: settings.copiar_whatsapp_transicao,
      },
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error('[GET /api/gadap/campo]', err);
    return NextResponse.json(
      { error: 'Não foi possível carregar dados de campo.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as CampoPostBody;
    const settings = await carregarSettingsV3(GADAP_COMPANY_ID);

    if (body.acao === 'PONTO') {
      if (!body.worksite_id || !body.work_date || !body.itens?.length) {
        return NextResponse.json(
          { error: 'Obra, data e ao menos um colaborador são obrigatórios.' },
          { status: 400 }
        );
      }

      // Validação estrita: rejeita qualquer fator_diaria fora de {0.5, 1.0} (zero 1.5!)
      for (const it of body.itens) {
        if (it.fator_diaria !== undefined && it.fator_diaria !== 0.5 && it.fator_diaria !== 1.0) {
          return NextResponse.json(
            {
              error:
                'Jornada inválida: permitido apenas 0,5 (meio dia) ou 1,0 (dia cheio). Não existe tipo 1,5.',
            },
            { status: 400 }
          );
        }
      }

      // Idempotência offline por id_requisicao
      if (body.id_requisicao) {
        const { data: existente } = await supabaseAdmin
          .from('field_time_attendance_batches')
          .select('id, codigo_curto')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id_requisicao', body.id_requisicao)
          .maybeSingle();

        if (existente) {
          return NextResponse.json({
            ok: true,
            idempotente: true,
            batch_id: existente.id,
            codigo_curto: existente.codigo_curto,
            waText: '',
          });
        }
      }

      const [{ data: wsRaw }, { data: empRaw }, { data: rateRaw }] = await Promise.all([
        supabaseAdmin
          .from('field_time_worksites')
          .select('id, nome, tipo_servico, latitude, longitude, raio_metros')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.worksite_id)
          .single(),
        supabaseAdmin
          .from('field_time_employees')
          .select('id, nome, motorista')
          .eq('company_id', GADAP_COMPANY_ID)
          .in(
            'id',
            body.itens.map((i) => i.employee_id)
          ),
        supabaseAdmin
          .from('field_time_employee_rates')
          .select(
            'employee_id, vigencia_inicio, vigencia_fim, valor_obra, valor_piscina, valor_impermeabilizacao, valor_chuva_custom'
          )
          .eq('company_id', GADAP_COMPANY_ID)
          .in(
            'employee_id',
            body.itens.map((i) => i.employee_id)
          ),
      ]);

      const ws = wsRaw as {
        id: string;
        nome: string;
        tipo_servico: TipoServicoObra;
        latitude: number | null;
        longitude: number | null;
        raio_metros: number;
      } | null;

      if (!ws) {
        return NextResponse.json({ error: 'Obra não encontrada.' }, { status: 404 });
      }

      const empMap = new Map<string, { id: string; nome: string; motorista: boolean }>(
        ((empRaw || []) as Array<{ id: string; nome: string; motorista: boolean }>).map((e) => [
          e.id,
          e,
        ])
      );
      const rates = (rateRaw || []) as RateRow[];
      const geo = avaliarSeloGeo(
        body.latitude,
        body.longitude,
        ws.latitude,
        ws.longitude,
        ws.raio_metros || 300
      );

      const { data: batch, error: errBatch } = await supabaseAdmin
        .from('field_time_attendance_batches')
        .insert({
          company_id: GADAP_COMPANY_ID,
          id_requisicao: body.id_requisicao || null,
          worksite_id: ws.id,
          work_date: body.work_date,
          lancado_por: body.lancado_por?.trim() || 'Líder',
          lancado_perfil: 'FIELD_LEADER',
          hora_ato: body.hora_ato || new Date().toISOString(),
          sincronizado_em: new Date().toISOString(),
          latitude: body.latitude ?? null,
          longitude: body.longitude ?? null,
          precisao_metros: body.precisao_metros ?? null,
          distancia_obra_metros: geo.distanciaMetros,
          selo_geo: geo.selo,
          foto_inicio_status: body.foto_inicio_ok ? 'OK' : 'PENDENTE',
          foto_fim_status: body.foto_fim_ok ? 'OK' : 'PENDENTE',
          observacao: body.observacao?.trim() || null,
          status: 'AGUARDANDO',
        })
        .select('id, codigo_curto')
        .single();

      if (errBatch || !batch) {
        return NextResponse.json(
          { error: errBatch?.message || 'Erro ao gravar lote de ponto.' },
          { status: 500 }
        );
      }

      const rowsToInsert = body.itens.map((item) => {
        const emp = empMap.get(item.employee_id);
        const rate = pickRateVigente(rates, item.employee_id, body.work_date);
        const calc = calcularValorDiariaServerV3({
          tipoDiaria: item.tipo_diaria,
          tipoServicoObra: ws.tipo_servico,
          workDateIso: body.work_date,
          isMotorista: Boolean(emp?.motorista),
          rate,
          settings,
        });

        return {
          company_id: GADAP_COMPANY_ID,
          batch_id: batch.id,
          worksite_id: ws.id,
          employee_id: item.employee_id,
          work_date: body.work_date,
          tipo_diaria: item.tipo_diaria,
          fator_diaria: calc.fator,
          valor_base: calc.valorBase,
          multiplicador_bonificacao: 1,
          abono_bonificacao: 0,
          valor_congelado: calc.valorCongelado,
          observacao_campo: item.observacao_campo?.trim() || null,
          status: 'AGUARDANDO',
        };
      });

      const { error: errItems } = await supabaseAdmin
        .from('field_time_attendance_items')
        .insert(rowsToInsert);

      if (errItems) {
        // Limpar batch órfão em caso de bloqueio
        await supabaseAdmin
          .from('field_time_attendance_batches')
          .delete()
          .eq('id', batch.id);

        const msg = errItems.message || '';
        if (msg.includes('LIMITE_JORNADA_EXCEDIDO')) {
          await registrarAuditoriaV3({
            autor: body.lancado_por || 'Líder',
            perfil: 'FIELD_LEADER',
            acao: 'BLOQUEIO_JORNADA_EXCEDIDA',
            entidade: 'field_time_attendance_items',
            entidadeId: ws.id,
            depoisJson: { obra: ws.nome, data: body.work_date, detalhe: msg },
          });
          // Mensagem amigável SEM qualquer valor em R$
          return NextResponse.json(
            {
              error:
                'Um ou mais colaboradores já atingiram o limite máximo de 1,0 dia nesta data (entre obras). Peça ajuste à Patrícia ou Joabson.',
              codigo: 'LIMITE_JORNADA_EXCEDIDO',
            },
            { status: 409 }
          );
        }
        return NextResponse.json({ error: msg }, { status: 400 });
      }

      const waText = templatePontoWhatsApp({
        obraNome: ws.nome,
        dataIso: body.work_date,
        lancadoPor: body.lancado_por?.trim() || 'Líder',
        horaHHMM: getHoraBrasiliaHHMM(body.hora_ato),
        codigoCurto: batch.codigo_curto,
        itens: body.itens.map((i) => ({
          nome: empMap.get(i.employee_id)?.nome || 'Colaborador',
          tipo: i.tipo_diaria,
          obs: i.observacao_campo,
        })),
        fotoInicioOk: Boolean(body.foto_inicio_ok),
        fotoFimOk: Boolean(body.foto_fim_ok),
      });

      return NextResponse.json({
        ok: true,
        batch_id: batch.id,
        codigo_curto: batch.codigo_curto,
        selo_geo: geo.selo,
        waText,
      });
    }

    if (body.acao === 'VALE') {
      if (!body.request_date || !body.employee_ids?.length) {
        return NextResponse.json(
          { error: 'Data e ao menos um colaborador são obrigatórios.' },
          { status: 400 }
        );
      }

      if (body.id_requisicao) {
        const { data: ex } = await supabaseAdmin
          .from('field_time_voucher_requests')
          .select('id, codigo_curto')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id_requisicao', body.id_requisicao)
          .maybeSingle();
        if (ex) {
          return NextResponse.json({
            ok: true,
            idempotente: true,
            codigo_curto: ex.codigo_curto,
            waText: '',
          });
        }
      }

      const [{ data: empRaw }, { data: wsRaw }] = await Promise.all([
        supabaseAdmin
          .from('field_time_employees')
          .select('id, nome')
          .eq('company_id', GADAP_COMPANY_ID)
          .in('id', body.employee_ids),
        body.worksite_id
          ? supabaseAdmin
              .from('field_time_worksites')
              .select('id, nome')
              .eq('company_id', GADAP_COMPANY_ID)
              .eq('id', body.worksite_id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      const empNames = ((empRaw || []) as Array<{ id: string; nome: string }>).map(
        (e) => e.nome
      );
      const obraNome = (wsRaw as { nome?: string } | null)?.nome || 'Geral';

      // Todos os colaboradores do lote compartilham o mesmo código curto gerado ou sequencial
      const rows = body.employee_ids.map((empId, idx) => ({
        company_id: GADAP_COMPANY_ID,
        id_requisicao: body.id_requisicao
          ? idx === 0
            ? body.id_requisicao
            : `${body.id_requisicao}-${idx}`
          : null,
        worksite_id: body.worksite_id || null,
        employee_id: empId,
        request_date: body.request_date,
        solicitado_por: body.solicitado_por?.trim() || 'Líder',
        valor_padrao: settings.vale_padrao,
        valor_final: settings.vale_padrao,
        excecao: false,
        status: 'AGUARDANDO',
      }));

      const { data: inserted, error: errVal } = await supabaseAdmin
        .from('field_time_voucher_requests')
        .insert(rows)
        .select('id, codigo_curto');

      if (errVal) {
        if (errVal.code === '23505' || errVal.message.includes('uq_ft_voucher_emp_day_active')) {
          return NextResponse.json(
            {
              error:
                'Um ou mais colaboradores já possuem pedido de vale ativo nesta data (regra: 1 vale por dia).',
              codigo: 'VALE_DUPLICADO_DIA',
            },
            { status: 409 }
          );
        }
        return NextResponse.json({ error: errVal.message }, { status: 400 });
      }

      const codigoCurto = (inserted?.[0] as { codigo_curto?: string } | undefined)?.codigo_curto || '#VAL';
      const waText = templateValeWhatsApp({
        obraNome,
        dataIso: body.request_date,
        pedidoPor: body.solicitado_por?.trim() || 'Líder',
        horaHHMM: getHoraBrasiliaHHMM(body.hora_ato),
        codigoCurto,
        nomes: empNames,
      });

      return NextResponse.json({
        ok: true,
        codigo_curto: codigoCurto,
        waText,
      });
    }

    if (body.acao === 'PEDIDO') {
      const valorNum = Number(body.valor);
      if (!valorNum || valorNum <= 0 || !body.motivo?.trim()) {
        return NextResponse.json(
          { error: 'Valor positivo e motivo são obrigatórios.' },
          { status: 400 }
        );
      }

      if (body.id_requisicao) {
        const { data: ex } = await supabaseAdmin
          .from('field_time_expense_requests')
          .select('id, codigo_curto')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id_requisicao', body.id_requisicao)
          .maybeSingle();
        if (ex) {
          return NextResponse.json({
            ok: true,
            idempotente: true,
            codigo_curto: ex.codigo_curto,
            waText: '',
            waTextPrivado: '',
          });
        }
      }

      const limite =
        body.tipo_pedido === 'REEMBOLSO'
          ? settings.limite_reembolso_joabson
          : body.tipo_pedido === 'ADIANT_VIAGEM'
            ? settings.limite_adiant_viagem_joabson
            : settings.limite_adiant_formal_joabson;
      const exigeJoabson = valorNum > limite;

      const reqDate = body.request_date || getHojeBrasiliaIso();
      let obraNome = 'Geral';
      let seloGeo: 'DENTRO_OBRA' | 'FORA_RAIO' | 'SEM_GPS' = 'SEM_GPS';

      if (body.worksite_id) {
        const { data: ws } = await supabaseAdmin
          .from('field_time_worksites')
          .select('nome, latitude, longitude, raio_metros')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.worksite_id)
          .maybeSingle();
        if (ws) {
          obraNome = String(ws.nome);
          seloGeo = avaliarSeloGeo(
            body.latitude,
            body.longitude,
            ws.latitude as number | null,
            ws.longitude as number | null,
            Number(ws.raio_metros || 300)
          ).selo;
        }
      }

      let funcNome: string | undefined;
      if (body.employee_id) {
        const { data: emp } = await supabaseAdmin
          .from('field_time_employees')
          .select('nome')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.employee_id)
          .maybeSingle();
        funcNome = (emp as { nome?: string } | null)?.nome;
      }

      const { data: ped, error: errPed } = await supabaseAdmin
        .from('field_time_expense_requests')
        .insert({
          company_id: GADAP_COMPANY_ID,
          id_requisicao: body.id_requisicao || null,
          worksite_id: body.worksite_id || null,
          employee_id: body.employee_id || null,
          tipo_pedido: body.tipo_pedido,
          subcategoria: body.subcategoria || 'OUTROS',
          request_date: reqDate,
          solicitado_por: body.solicitado_por?.trim() || 'Líder',
          valor: valorNum,
          motivo: body.motivo.trim(),
          prestacao_status: body.tipo_pedido === 'ADIANT_VIAGEM' ? 'PENDENTE' : 'NAO_APLICAVEL',
          exige_aprovacao_dono: exigeJoabson,
          selo_geo: seloGeo,
          status: 'AGUARDANDO',
        })
        .select('id, codigo_curto')
        .single();

      if (errPed || !ped) {
        return NextResponse.json(
          { error: errPed?.message || 'Erro ao registrar pedido.' },
          { status: 500 }
        );
      }

      const catLabel =
        SUBCATEGORIAS_DESPESA_V3.find((c) => c.codigo === body.subcategoria)?.label ||
        body.subcategoria;

      const waText = templatePedidoWhatsApp({
        tipo: body.tipo_pedido,
        obraNome,
        dataIso: reqDate,
        solicitadoPor: body.solicitado_por?.trim() || 'Líder',
        codigoCurto: ped.codigo_curto,
        categoriaLabel: catLabel,
        valor: valorNum,
        motivo: body.motivo.trim(),
        funcionarioNome: funcNome,
        notaAnexada: body.nota_anexada,
        privadoComValor: false,
      });

      const waTextPrivado = templatePedidoWhatsApp({
        tipo: body.tipo_pedido,
        obraNome,
        dataIso: reqDate,
        solicitadoPor: body.solicitado_por?.trim() || 'Líder',
        codigoCurto: ped.codigo_curto,
        categoriaLabel: catLabel,
        valor: valorNum,
        motivo: body.motivo.trim(),
        funcionarioNome: funcNome,
        notaAnexada: body.nota_anexada,
        privadoComValor: true,
      });

      return NextResponse.json({
        ok: true,
        expense_request_id: ped.id,
        codigo_curto: ped.codigo_curto,
        exige_aprovacao_dono: exigeJoabson,
        waText,
        waTextPrivado,
      });
    }

    if (body.acao === 'FOTO_TARDIA') {
      const { data: batch } = await supabaseAdmin
        .from('field_time_attendance_batches')
        .update({ foto_fim_status: 'OK' })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.batch_id)
        .select('id, codigo_curto, worksite_id')
        .single();

      if (!batch) {
        return NextResponse.json({ error: 'Lote não encontrado.' }, { status: 404 });
      }

      await supabaseAdmin.from('field_time_worksite_day_photos').insert({
        company_id: GADAP_COMPANY_ID,
        batch_id: batch.id,
        tipo_foto: 'FIM',
        r2_key: body.r2_key || `local-tardia/${batch.id}.jpg`,
        enviado_por: body.enviado_por || 'Líder',
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        selo_geo: 'SEM_GPS',
      });

      return NextResponse.json({ ok: true, codigo_curto: batch.codigo_curto });
    }

    if (body.acao === 'PRESTACAO_NOTA') {
      const { data: ped } = await supabaseAdmin
        .from('field_time_expense_requests')
        .update({
          prestacao_status: 'ENVIADA',
          valor_nota_prestada: Number(body.valor_nota_prestada || 0),
          nota_r2_key: body.nota_r2_key || null,
        })
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('id', body.expense_request_id)
        .select('id, codigo_curto')
        .single();

      if (!ped) {
        return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
      }

      return NextResponse.json({ ok: true, codigo_curto: ped.codigo_curto });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (err) {
    console.error('[POST /api/gadap/campo]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}
