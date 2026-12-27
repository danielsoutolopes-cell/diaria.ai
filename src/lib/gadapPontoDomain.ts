/**
 * GADAP Ponto diário (PWA v3.0) — Regras de Domínio, Cálculo Server-Side e Templates WhatsApp (wa.me)
 * Regra v3.0: ZERO dia 1,5. Fator de jornada é estritamente 1.0 ou 0.5.
 * Bonificação eventual (multiplicador inteiro 2x/3x ou abono R$) é separada e exclusiva da Administração.
 */

export type TipoServicoObra = 'OBRA' | 'PISCINA' | 'IMPERMEABILIZACAO';

export type TipoDiariaV3 =
  | 'NORMAL'
  | 'MEIO_DIA'
  | 'CHUVA'
  | 'VIAGEM'
  | 'OBRA_FINALIZADA';

export type SubcategoriaDespesaV3 =
  | 'PEDAGIO'
  | 'COMBUSTIVEL'
  | 'MATERIAL'
  | 'UBER_TAXI'
  | 'HOSPEDAGEM'
  | 'MANUT_VEICULO'
  | 'PASSAGEM_ONIBUS'
  | 'ESTACIONAMENTO'
  | 'ALIMENTACAO'
  | 'OUTROS';

export const SUBCATEGORIAS_DESPESA_V3: ReadonlyArray<{
  codigo: SubcategoriaDespesaV3;
  label: string;
}> = [
  { codigo: 'PEDAGIO', label: 'Pedágio' },
  { codigo: 'COMBUSTIVEL', label: 'Combustível' },
  { codigo: 'MATERIAL', label: 'Material de Obra' },
  { codigo: 'UBER_TAXI', label: 'Uber / Táxi' },
  { codigo: 'HOSPEDAGEM', label: 'Hospedagem / Pousada' },
  { codigo: 'MANUT_VEICULO', label: 'Manutenção Veículo / Guincho' },
  { codigo: 'PASSAGEM_ONIBUS', label: 'Passagem de Ônibus' },
  { codigo: 'ESTACIONAMENTO', label: 'Estacionamento' },
  { codigo: 'ALIMENTACAO', label: 'Alimentação (ref. R$ 70/dia)' },
  { codigo: 'OUTROS', label: 'Outros' },
];

export interface SettingsV3 {
  vale_padrao: number;
  limite_max_dia_funcionario: number;
  chuva_vigente: number;
  chuva_data_corte: string;
  chuva_anterior: number;
  limite_reembolso_joabson: number;
  limite_adiant_viagem_joabson: number;
  limite_adiant_formal_joabson: number;
  copiar_whatsapp_transicao: boolean;
  fechar_vales_padrao: boolean;
  fechar_adiant_formal_padrao: boolean;
  fechar_emprestimo_padrao: boolean;
}

export interface RateV3 {
  valor_obra: number | null;
  valor_piscina: number | null;
  valor_impermeabilizacao: number | null;
  valor_chuva_custom: number | null;
}

export function resolverFatorDiariaV3(tipo: TipoDiariaV3): 0.5 | 1.0 {
  return tipo === 'MEIO_DIA' ? 0.5 : 1.0;
}

export function resolverValorChuvaVigente(
  workDateIso: string,
  settings: Pick<SettingsV3, 'chuva_vigente' | 'chuva_data_corte' | 'chuva_anterior'>,
  valorChuvaCustom?: number | null
): number {
  if (valorChuvaCustom !== undefined && valorChuvaCustom !== null && Number(valorChuvaCustom) > 0) {
    return Number(valorChuvaCustom);
  }
  return workDateIso >= settings.chuva_data_corte
    ? Number(settings.chuva_vigente)
    : Number(settings.chuva_anterior);
}

export function calcularValorDiariaServerV3(params: {
  tipoDiaria: TipoDiariaV3;
  tipoServicoObra: TipoServicoObra;
  workDateIso: string;
  isMotorista: boolean;
  rate: RateV3 | null;
  settings: Pick<SettingsV3, 'chuva_vigente' | 'chuva_data_corte' | 'chuva_anterior'>;
  multiplicadorBonificacao?: number;
  abonoBonificacao?: number;
}): { fator: 0.5 | 1.0; valorBase: number; valorCongelado: number } {
  const fator = resolverFatorDiariaV3(params.tipoDiaria);
  const chuvaVigente = resolverValorChuvaVigente(
    params.workDateIso,
    params.settings,
    params.rate?.valor_chuva_custom
  );

  const valorFaixa = (() => {
    if (!params.rate) return 0;
    if (params.tipoServicoObra === 'PISCINA') {
      return Number(params.rate.valor_piscina ?? params.rate.valor_obra ?? 0);
    }
    if (params.tipoServicoObra === 'IMPERMEABILIZACAO') {
      return Number(
        params.rate.valor_impermeabilizacao ??
          params.rate.valor_piscina ??
          params.rate.valor_obra ??
          0
      );
    }
    return Number(params.rate.valor_obra ?? params.rate.valor_piscina ?? 0);
  })();

  let valorBase = 0;
  switch (params.tipoDiaria) {
    case 'NORMAL':
    case 'OBRA_FINALIZADA':
      valorBase = valorFaixa;
      break;
    case 'MEIO_DIA':
      valorBase = Number((valorFaixa * 0.5).toFixed(2));
      break;
    case 'CHUVA':
      valorBase = chuvaVigente;
      break;
    case 'VIAGEM':
      valorBase = params.isMotorista ? valorFaixa : chuvaVigente;
      break;
  }

  const mult = Math.max(1, Math.floor(Number(params.multiplicadorBonificacao || 1)));
  const abono = Math.max(0, Number(params.abonoBonificacao || 0));
  const valorCongelado = Number((valorBase * mult + abono).toFixed(2));

  return { fator, valorBase, valorCongelado };
}

/** Distância Haversine em metros (capturada apenas no ato do envio, sem rastreamento contínuo) */
export function calcularDistanciaMetros(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function avaliarSeloGeo(
  lat?: number | null,
  lng?: number | null,
  obraLat?: number | null,
  obraLng?: number | null,
  raioMetros = 300
): { selo: 'DENTRO_OBRA' | 'FORA_RAIO' | 'SEM_GPS'; distanciaMetros: number | null } {
  if (
    lat === null ||
    lat === undefined ||
    lng === null ||
    lng === undefined ||
    obraLat === null ||
    obraLat === undefined ||
    obraLng === null ||
    obraLng === undefined
  ) {
    return { selo: 'SEM_GPS', distanciaMetros: null };
  }
  const dist = calcularDistanciaMetros(lat, lng, obraLat, obraLng);
  return {
    selo: dist <= raioMetros ? 'DENTRO_OBRA' : 'FORA_RAIO',
    distanciaMetros: dist,
  };
}

export function formatarDataBR(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatarMoedaBR(valor: number): string {
  return `R$ ${Number(valor || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function mascararChavePix(chave: string | null | undefined): string {
  if (!chave) return 'Não cadastrada';
  const limpo = chave.trim();
  if (limpo.length <= 6) return '••••••';
  return `${limpo.slice(0, 3)}••••${limpo.slice(-3)}`;
}

/** Constrói URL universal wa.me/?text= (zero chaves novas, 2 toques p/ grupo) */
export function montarLinkWaMe(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

const ROTULO_DIARIA: Record<TipoDiariaV3, string> = {
  NORMAL: 'Normal',
  MEIO_DIA: 'Meio dia (0,5)',
  CHUVA: 'Chuva',
  VIAGEM: 'Viagem',
  OBRA_FINALIZADA: 'Obra finalizada',
};

/** Template 1 (Seção 5) — Ponto do Dia (SEMPRE SEM VALORES EM R$) */
export function templatePontoWhatsApp(params: {
  obraNome: string;
  dataIso: string;
  lancadoPor: string;
  horaHHMM: string;
  codigoCurto: string;
  itens: Array<{ nome: string; tipo: TipoDiariaV3; obs?: string | null }>;
  fotoInicioOk: boolean;
  fotoFimOk: boolean;
  offline?: boolean;
}): string {
  const linhas = params.itens.map(
    (i) => `• ${i.nome} — ${ROTULO_DIARIA[i.tipo]}${i.obs ? ` (obs.: ${i.obs})` : ''}`
  );
  return [
    `*PONTO* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
    `Lançado por ${params.lancadoPor} às ${params.horaHHMM} • ${params.codigoCurto}${params.offline ? ' (aguardando sincronização)' : ''}`,
    ...linhas,
    `Fotos: início ${params.fotoInicioOk ? 'OK' : 'pendente'} | fim ${params.fotoFimOk ? 'OK' : 'pendente'}`,
    `Status: aguardando confirmação`,
  ].join('\n');
}

/** Template 2 (Seção 5) — Solicitação de Vale em Lote (SEMPRE SEM VALORES EM R$) */
export function templateValeWhatsApp(params: {
  obraNome: string;
  dataIso: string;
  pedidoPor: string;
  horaHHMM: string;
  codigoCurto: string;
  nomes: string[];
  offline?: boolean;
}): string {
  return [
    `*SOLICITAÇÃO DE VALE* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
    `Pedido por ${params.pedidoPor} às ${params.horaHHMM} • ${params.codigoCurto}${params.offline ? ' (aguardando sincronização)' : ''}`,
    ...params.nomes.map((n) => `• ${n}`),
    `Status: aguardando aprovação e pagamento`,
    `(valores e exceções no financeiro)`,
  ].join('\n');
}

/** Templates 3, 4, 5A/5B (Seção 5) — Reembolso, Caixinha Viagem e Adiantamento Formal */
export function templatePedidoWhatsApp(params: {
  tipo: 'REEMBOLSO' | 'ADIANT_VIAGEM' | 'ADIANT_FORMAL';
  obraNome: string;
  dataIso: string;
  solicitadoPor: string;
  codigoCurto: string;
  categoriaLabel: string;
  valor: number;
  motivo: string;
  funcionarioNome?: string;
  notaAnexada?: boolean;
  privadoComValor?: boolean;
}): string {
  if (params.tipo === 'REEMBOLSO') {
    return [
      `*REEMBOLSO* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
      `Pedido por ${params.solicitadoPor} • ${params.codigoCurto}`,
      `Categoria: ${params.categoriaLabel}`,
      `Valor: ${formatarMoedaBR(params.valor)}`,
      `Nota: ${params.notaAnexada ? 'anexada no app' : 'pendente'}`,
      `Status: aguardando aprovação`,
    ].join('\n');
  }
  if (params.tipo === 'ADIANT_VIAGEM') {
    return [
      `*ADIANT. VIAGEM (CAIXINHA)* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
      `Responsável: ${params.solicitadoPor} • ${params.codigoCurto}`,
      `Valor solicitado: ${formatarMoedaBR(params.valor)}`,
      `Motivo: ${params.motivo}`,
      `Prestação de contas: pendente de nota`,
      `Status: aguardando aprovação`,
    ].join('\n');
  }
  // ADIANT_FORMAL (5A privado com valor vs 5B grupo sem valor)
  if (params.privadoComValor) {
    return [
      `*ADIANTAMENTO FORMAL* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
      `Pedido por ${params.solicitadoPor} • ${params.codigoCurto}`,
      `Funcionário: ${params.funcionarioNome || params.solicitadoPor}`,
      `Valor: ${formatarMoedaBR(params.valor)}`,
      `Motivo: ${params.motivo}`,
      `Status: aguardando aprovação Patrícia/Joabson`,
    ].join('\n');
  }
  return [
    `*ADIANTAMENTO FORMAL* | ${params.obraNome} — ${formatarDataBR(params.dataIso)}`,
    `Pedido por ${params.solicitadoPor} • ${params.codigoCurto}`,
    `Funcionário: ${params.funcionarioNome || params.solicitadoPor}`,
    `Detalhes e valor enviados no app / privado`,
    `Status: aguardando aprovação`,
  ].join('\n');
}
