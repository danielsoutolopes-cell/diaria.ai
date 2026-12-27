import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { bloquearSeCampo } from '@/lib/gadapAuth';
import { mascararChavePix, type SettingsV3, type TipoServicoObra } from '@/lib/gadapPontoDomain';
import {
  carregarSettingsV3,
  GADAP_COMPANY_ID,
  getErrorMessage,
  registrarAuditoriaV3,
} from '@/lib/gadapServerHelpers';
import type {
  ConfigEmployeeDTO,
  ConfigGetResponseDTO,
  ConfigLoanDTO,
} from '@/lib/gadapApiContracts';

export const dynamic = 'force-dynamic';

type ConfigMutationBody =
  | { entidade: 'SETTINGS'; autor?: string; settings: Partial<SettingsV3> }
  | {
      entidade: 'WORKSITE';
      autor?: string;
      id?: string;
      codigo?: string;
      nome: string;
      cidade?: string | null;
      tipo_servico: TipoServicoObra;
      latitude?: number | null;
      longitude?: number | null;
      raio_metros?: number;
      equipe_padrao?: string;
      status?: 'ATIVA' | 'ENCERRADA';
      observacao?: string | null;
    }
  | {
      entidade: 'EMPLOYEE';
      autor?: string;
      id?: string;
      codigo?: string;
      nome: string;
      funcao?: string;
      equipe_codigo?: string;
      motorista?: boolean;
      regime?: 'DIARISTA' | 'MENSALISTA';
      pendente_confirmacao?: boolean;
      ativo?: boolean;
      observacao?: string | null;
      valor_obra?: number | null;
      valor_piscina?: number | null;
      valor_impermeabilizacao?: number | null;
      valor_chuva_custom?: number | null;
      valor_mensal_ref?: number | null;
      pix_tipo?: string;
      chave_pix?: string;
    }
  | { entidade: 'REVELAR_PIX'; employee_id: string; autor?: string; perfil?: string }
  | {
      entidade: 'LOAN';
      autor?: string;
      employee_id: string;
      data_emprestimo: string;
      valor_original: number;
      parcelas: number;
      competencia_inicial: string;
      observacao?: string;
    };

export async function GET(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_config');
  if (denied) return denied;
  try {
    const [
      settings,
      { data: wsRaw },
      { data: empRaw },
      { data: rateRaw },
      { data: pixRaw },
      { data: loanRaw },
      { data: instRaw },
      { data: retRaw },
    ] = await Promise.all([
      carregarSettingsV3(GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_worksites')
        .select('id, codigo, nome, cidade, tipo_servico, latitude, longitude, raio_metros, equipe_padrao, status, observacao')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('codigo', { ascending: true }),
      supabaseAdmin
        .from('field_time_employees')
        .select('id, codigo, nome, funcao, equipe_codigo, motorista, regime, pendente_confirmacao, observacao, ativo')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('codigo', { ascending: true }),
      supabaseAdmin
        .from('field_time_employee_rates')
        .select('employee_id, vigencia_inicio, valor_obra, valor_piscina, valor_impermeabilizacao, valor_chuva_custom, valor_mensal_ref')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('vigencia_inicio', { ascending: false }),
      supabaseAdmin
        .from('field_time_employee_pix')
        .select('employee_id, tipo_chave, chave_pix')
        .eq('company_id', GADAP_COMPANY_ID),
      supabaseAdmin
        .from('field_time_employee_loans')
        .select('*')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('field_time_employee_loan_installments')
        .select('id, loan_id, numero_parcela, total_parcelas, competencia, valor, status')
        .eq('company_id', GADAP_COMPANY_ID)
        .order('numero_parcela', { ascending: true }),
      supabaseAdmin
        .from('document_retention_policies')
        .select('id, categoria, prazo_dias, status')
        .eq('company_id', GADAP_COMPANY_ID),
    ]);

    const rateMap = new Map<
      string,
      {
        valor_obra: number | null;
        valor_piscina: number | null;
        valor_impermeabilizacao: number | null;
        valor_chuva_custom: number | null;
        valor_mensal_ref: number | null;
      }
    >();
    for (const r of (rateRaw || []) as Array<{
      employee_id: string;
      valor_obra: number | string | null;
      valor_piscina: number | string | null;
      valor_impermeabilizacao: number | string | null;
      valor_chuva_custom: number | string | null;
      valor_mensal_ref: number | string | null;
    }>) {
      if (!rateMap.has(r.employee_id)) {
        rateMap.set(r.employee_id, {
          valor_obra: r.valor_obra === null ? null : Number(r.valor_obra),
          valor_piscina: r.valor_piscina === null ? null : Number(r.valor_piscina),
          valor_impermeabilizacao:
            r.valor_impermeabilizacao === null ? null : Number(r.valor_impermeabilizacao),
          valor_chuva_custom:
            r.valor_chuva_custom === null ? null : Number(r.valor_chuva_custom),
          valor_mensal_ref: r.valor_mensal_ref === null ? null : Number(r.valor_mensal_ref),
        });
      }
    }

    const pixMap = new Map<string, { tipo_chave: string; chave_pix: string }>();
    for (const p of (pixRaw || []) as Array<{
      employee_id: string;
      tipo_chave: string;
      chave_pix: string;
    }>) {
      pixMap.set(p.employee_id, { tipo_chave: p.tipo_chave, chave_pix: p.chave_pix });
    }

    const empNameMap = new Map<string, string>();
    const employees: ConfigEmployeeDTO[] = ((empRaw || []) as Array<{
      id: string;
      codigo: string;
      nome: string;
      funcao: string;
      equipe_codigo: string;
      motorista: boolean;
      regime: 'DIARISTA' | 'MENSALISTA';
      pendente_confirmacao: boolean;
      observacao: string | null;
      ativo: boolean;
    }>).map((e) => {
      empNameMap.set(e.id, e.nome);
      const r = rateMap.get(e.id);
      const px = pixMap.get(e.id);
      return {
        ...e,
        valor_obra: r?.valor_obra ?? null,
        valor_piscina: r?.valor_piscina ?? null,
        valor_impermeabilizacao: r?.valor_impermeabilizacao ?? null,
        valor_chuva_custom: r?.valor_chuva_custom ?? null,
        valor_mensal_ref: r?.valor_mensal_ref ?? null,
        pix_tipo: px?.tipo_chave ?? null,
        pix_mascarado: mascararChavePix(px?.chave_pix),
      };
    });

    const insts = (instRaw || []) as Array<{
      id: string;
      loan_id: string;
      numero_parcela: number;
      total_parcelas: number;
      competencia: string;
      valor: number | string;
      status: 'EM_ABERTO' | 'ABATIDA';
    }>;

    const loans: ConfigLoanDTO[] = ((loanRaw || []) as Array<{
      id: string;
      codigo_curto: string;
      employee_id: string;
      data_emprestimo: string;
      valor_original: number | string;
      amortizacoes_avulsas: number | string;
      saldo_devedor: number | string;
      observacao: string | null;
      status: 'ATIVO' | 'QUITADO';
    }>).map((l) => ({
      ...l,
      employee_nome: empNameMap.get(l.employee_id) || 'Colaborador',
      valor_original: Number(l.valor_original || 0),
      amortizacoes_avulsas: Number(l.amortizacoes_avulsas || 0),
      saldo_devedor: Number(l.saldo_devedor || 0),
      installments: insts
        .filter((i) => i.loan_id === l.id)
        .map((i) => ({ ...i, valor: Number(i.valor || 0) })),
    }));

    const resp: ConfigGetResponseDTO = {
      settings,
      worksites: (wsRaw || []) as ConfigGetResponseDTO['worksites'],
      employees,
      loans,
      retentionPolicies: (retRaw || []) as ConfigGetResponseDTO['retentionPolicies'],
    };

    return NextResponse.json(resp);
  } catch (err) {
    console.error('[GET /api/gadap/config]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

async function handleMutation(req: NextRequest): Promise<NextResponse> {
  const denied = await bloquearSeCampo(req, 'gadap_config');
  if (denied) return denied;
  try {
    const body = (await req.json()) as ConfigMutationBody;
    const autor = body.autor?.trim() || 'Administração';

    if (body.entidade === 'SETTINGS') {
      const { error } = await supabaseAdmin
        .from('field_time_settings')
        .update({ ...body.settings, updated_at: new Date().toISOString() })
        .eq('company_id', GADAP_COMPANY_ID);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await registrarAuditoriaV3({
        autor,
        perfil: 'OWNER',
        acao: 'SETTINGS_ATUALIZADO',
        entidade: 'field_time_settings',
        depoisJson: body.settings as Record<string, unknown>,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.entidade === 'WORKSITE') {
      if (body.id) {
        const { error } = await supabaseAdmin
          .from('field_time_worksites')
          .update({
            nome: body.nome,
            cidade: body.cidade ?? null,
            tipo_servico: body.tipo_servico,
            latitude: body.latitude ?? null,
            longitude: body.longitude ?? null,
            raio_metros: Number(body.raio_metros || 300),
            equipe_padrao: body.equipe_padrao || 'GERAL',
            status: body.status || 'ATIVA',
            observacao: body.observacao ?? null,
          })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', body.id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: body.id });
      }
      const codigo = body.codigo || `OBR-${Date.now().toString().slice(-3)}`;
      const { data, error } = await supabaseAdmin
        .from('field_time_worksites')
        .insert({
          company_id: GADAP_COMPANY_ID,
          codigo,
          nome: body.nome,
          cidade: body.cidade ?? null,
          tipo_servico: body.tipo_servico,
          latitude: body.latitude ?? null,
          longitude: body.longitude ?? null,
          raio_metros: Number(body.raio_metros || 300),
          equipe_padrao: body.equipe_padrao || 'GERAL',
          status: body.status || 'ATIVA',
          observacao: body.observacao ?? null,
        })
        .select('id')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, id: data.id });
    }

    if (body.entidade === 'EMPLOYEE') {
      let employeeId = body.id;
      if (employeeId) {
        await supabaseAdmin
          .from('field_time_employees')
          .update({
            nome: body.nome,
            funcao: body.funcao || 'Revestidor',
            equipe_codigo: body.equipe_codigo || 'GERAL',
            motorista: Boolean(body.motorista),
            regime: body.regime || 'DIARISTA',
            pendente_confirmacao: Boolean(body.pendente_confirmacao),
            ativo: body.ativo ?? true,
            observacao: body.observacao ?? null,
          })
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('id', employeeId);
      } else {
        const codigo = body.codigo || `FUN-${Date.now().toString().slice(-3)}`;
        const { data, error } = await supabaseAdmin
          .from('field_time_employees')
          .insert({
            company_id: GADAP_COMPANY_ID,
            codigo,
            nome: body.nome,
            funcao: body.funcao || 'Revestidor',
            equipe_codigo: body.equipe_codigo || 'GERAL',
            motorista: Boolean(body.motorista),
            regime: body.regime || 'DIARISTA',
            pendente_confirmacao: Boolean(body.pendente_confirmacao),
            ativo: true,
            observacao: body.observacao ?? null,
          })
          .select('id')
          .single();
        if (error || !data) {
          return NextResponse.json({ error: error?.message || 'Erro ao criar colaborador.' }, { status: 400 });
        }
        employeeId = data.id;
      }

      if (
        body.valor_obra !== undefined ||
        body.valor_piscina !== undefined ||
        body.valor_impermeabilizacao !== undefined
      ) {
        const { data: exRate } = await supabaseAdmin
          .from('field_time_employee_rates')
          .select('id')
          .eq('company_id', GADAP_COMPANY_ID)
          .eq('employee_id', employeeId)
          .limit(1)
          .maybeSingle();

        const ratePayload = {
          valor_obra: body.valor_obra ?? null,
          valor_piscina: body.valor_piscina ?? null,
          valor_impermeabilizacao: body.valor_impermeabilizacao ?? null,
          valor_chuva_custom: body.valor_chuva_custom ?? null,
          valor_mensal_ref: body.valor_mensal_ref ?? null,
        };

        if (exRate) {
          await supabaseAdmin
            .from('field_time_employee_rates')
            .update(ratePayload)
            .eq('id', exRate.id);
        } else {
          await supabaseAdmin.from('field_time_employee_rates').insert({
            company_id: GADAP_COMPANY_ID,
            employee_id: employeeId,
            vigencia_inicio: '2026-01-01',
            ...ratePayload,
          });
        }
      }

      if (body.chave_pix && body.chave_pix.trim().length > 0) {
        await supabaseAdmin.from('field_time_employee_pix').upsert(
          {
            company_id: GADAP_COMPANY_ID,
            employee_id: employeeId,
            tipo_chave: body.pix_tipo || 'CPF',
            chave_pix: body.chave_pix.trim(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'employee_id' }
        );
      }

      await registrarAuditoriaV3({
        autor,
        perfil: 'OWNER',
        acao: body.id ? 'COLABORADOR_EDITADO' : 'COLABORADOR_CRIADO',
        entidade: 'field_time_employees',
        entidadeId: employeeId,
        depoisJson: { nome: body.nome },
      });

      return NextResponse.json({ ok: true, id: employeeId });
    }

    if (body.entidade === 'REVELAR_PIX') {
      const { data: px } = await supabaseAdmin
        .from('field_time_employee_pix')
        .select('tipo_chave, chave_pix')
        .eq('company_id', GADAP_COMPANY_ID)
        .eq('employee_id', body.employee_id)
        .maybeSingle();

      await registrarAuditoriaV3({
        autor,
        perfil: body.perfil || 'OWNER',
        acao: 'PIX_REVELADO',
        entidade: 'field_time_employee_pix',
        entidadeId: body.employee_id,
      });

      return NextResponse.json({
        ok: true,
        tipo_chave: px?.tipo_chave || null,
        chave_pix: px?.chave_pix || null,
      });
    }

    if (body.entidade === 'LOAN') {
      const valor = Number(body.valor_original);
      const qtd = Math.max(1, Math.floor(Number(body.parcelas || 1)));
      const codigo = `#EMP-${Date.now().toString().slice(-3)}`;
      const { data: loan, error } = await supabaseAdmin
        .from('field_time_employee_loans')
        .insert({
          company_id: GADAP_COMPANY_ID,
          codigo_curto: codigo,
          employee_id: body.employee_id,
          data_emprestimo: body.data_emprestimo,
          valor_original: valor,
          amortizacoes_avulsas: 0,
          saldo_devedor: valor,
          observacao: body.observacao || null,
          status: 'ATIVO',
        })
        .select('id')
        .single();
      if (error || !loan) {
        return NextResponse.json({ error: error?.message || 'Erro ao criar empréstimo.' }, { status: 400 });
      }

      const baseValor = Math.floor((valor / qtd) * 100) / 100;
      const resto = Number((valor - baseValor * qtd).toFixed(2));
      const [anoIni, mesIni] = body.competencia_inicial.split('-').map(Number);

      const instRows = Array.from({ length: qtd }).map((_, idx) => {
        const dt = new Date(anoIni || 2027, (mesIni || 1) - 1 + idx, 1);
        const comp = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        return {
          company_id: GADAP_COMPANY_ID,
          loan_id: loan.id,
          numero_parcela: idx + 1,
          total_parcelas: qtd,
          competencia: comp,
          valor: idx === qtd - 1 ? Number((baseValor + resto).toFixed(2)) : baseValor,
          status: 'EM_ABERTO',
        };
      });

      await supabaseAdmin.from('field_time_employee_loan_installments').insert(instRows);
      return NextResponse.json({ ok: true, id: loan.id });
    }

    return NextResponse.json({ error: 'Entidade inválida.' }, { status: 400 });
  } catch (err) {
    console.error('[MUTATION /api/gadap/config]', err);
    return NextResponse.json({ error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  return handleMutation(req);
}

export async function PUT(req: NextRequest): Promise<NextResponse> {
  return handleMutation(req);
}
