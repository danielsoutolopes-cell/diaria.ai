import { supabaseAdmin } from '@/lib/supabase';
import { TENANTS } from '@/lib/tenant';
import type { SettingsV3 } from '@/lib/gadapPontoDomain';

export const GADAP_COMPANY_ID = TENANTS.jhoston.id;

export const DEFAULT_SETTINGS_V3: SettingsV3 = {
  vale_padrao: 100,
  limite_max_dia_funcionario: 1.0,
  chuva_vigente: 150,
  chuva_data_corte: '2026-11-18',
  chuva_anterior: 120,
  limite_reembolso_joabson: 300,
  limite_adiant_viagem_joabson: 500,
  limite_adiant_formal_joabson: 500,
  copiar_whatsapp_transicao: true,
  fechar_vales_padrao: false,
  fechar_adiant_formal_padrao: false,
  fechar_emprestimo_padrao: false,
};

interface SettingsDbRow {
  vale_padrao: number | string | null;
  limite_max_dia_funcionario: number | string | null;
  chuva_vigente: number | string | null;
  chuva_data_corte: string | null;
  chuva_anterior: number | string | null;
  limite_reembolso_joabson: number | string | null;
  limite_adiant_viagem_joabson: number | string | null;
  limite_adiant_formal_joabson: number | string | null;
  copiar_whatsapp_transicao: boolean | null;
  fechar_vales_padrao: boolean | null;
  fechar_adiant_formal_padrao: boolean | null;
  fechar_emprestimo_padrao: boolean | null;
}

export async function carregarSettingsV3(
  companyId: string = GADAP_COMPANY_ID
): Promise<SettingsV3> {
  const { data } = await supabaseAdmin
    .from('field_time_settings')
    .select(
      'vale_padrao, limite_max_dia_funcionario, chuva_vigente, chuva_data_corte, chuva_anterior, limite_reembolso_joabson, limite_adiant_viagem_joabson, limite_adiant_formal_joabson, copiar_whatsapp_transicao, fechar_vales_padrao, fechar_adiant_formal_padrao, fechar_emprestimo_padrao'
    )
    .eq('company_id', companyId)
    .maybeSingle();

  const row = data as SettingsDbRow | null;
  if (!row) return DEFAULT_SETTINGS_V3;

  return {
    vale_padrao: Number(row.vale_padrao ?? DEFAULT_SETTINGS_V3.vale_padrao),
    limite_max_dia_funcionario: Number(
      row.limite_max_dia_funcionario ?? DEFAULT_SETTINGS_V3.limite_max_dia_funcionario
    ),
    chuva_vigente: Number(row.chuva_vigente ?? DEFAULT_SETTINGS_V3.chuva_vigente),
    chuva_data_corte: row.chuva_data_corte || DEFAULT_SETTINGS_V3.chuva_data_corte,
    chuva_anterior: Number(row.chuva_anterior ?? DEFAULT_SETTINGS_V3.chuva_anterior),
    limite_reembolso_joabson: Number(
      row.limite_reembolso_joabson ?? DEFAULT_SETTINGS_V3.limite_reembolso_joabson
    ),
    limite_adiant_viagem_joabson: Number(
      row.limite_adiant_viagem_joabson ?? DEFAULT_SETTINGS_V3.limite_adiant_viagem_joabson
    ),
    limite_adiant_formal_joabson: Number(
      row.limite_adiant_formal_joabson ?? DEFAULT_SETTINGS_V3.limite_adiant_formal_joabson
    ),
    copiar_whatsapp_transicao:
      row.copiar_whatsapp_transicao ?? DEFAULT_SETTINGS_V3.copiar_whatsapp_transicao,
    fechar_vales_padrao: row.fechar_vales_padrao ?? false,
    fechar_adiant_formal_padrao: row.fechar_adiant_formal_padrao ?? false,
    fechar_emprestimo_padrao: row.fechar_emprestimo_padrao ?? false,
  };
}

export async function registrarAuditoriaV3(params: {
  companyId?: string;
  autor: string;
  perfil: string;
  acao: string;
  entidade: string;
  entidadeId?: string | null;
  antesJson?: Record<string, unknown> | null;
  depoisJson?: Record<string, unknown> | null;
}): Promise<void> {
  await supabaseAdmin.from('field_time_audit_log').insert({
    company_id: params.companyId || GADAP_COMPANY_ID,
    autor: params.autor,
    perfil: params.perfil,
    acao: params.acao,
    entidade: params.entidade,
    entidade_id: params.entidadeId || null,
    antes_json: params.antesJson || null,
    depois_json: params.depoisJson || null,
  });
}

export function getHojeBrasiliaIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function getHoraBrasiliaHHMM(isoString?: string): string {
  const dt = isoString ? new Date(isoString) : new Date();
  return dt.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}
