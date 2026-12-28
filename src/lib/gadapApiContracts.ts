import type {
  SubcategoriaDespesaV3,
  TipoDiariaV3,
  TipoServicoObra,
  SettingsV3,
} from '@/lib/gadapPontoDomain';

export interface CampoWorksiteDTO {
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

export interface CampoEmployeeDTO {
  id: string;
  codigo: string;
  nome: string;
  funcao: string;
  equipe_codigo: string;
  motorista: boolean;
  regime: 'DIARISTA' | 'MENSALISTA';
}

export interface CampoBatchDTO {
  id: string;
  codigo_curto: string;
  worksite_id: string;
  obra_nome: string;
  work_date: string;
  lancado_por: string;
  selo_geo: 'DENTRO_OBRA' | 'FORA_RAIO' | 'SEM_GPS';
  distancia_obra_metros: number | null;
  foto_inicio_status: 'OK' | 'PENDENTE';
  foto_fim_status: 'OK' | 'PENDENTE';
  status: string;
  itens: Array<{
    id: string;
    employee_id: string;
    employee_nome: string;
    tipo_diaria: TipoDiariaV3;
    fator_diaria: 0.5 | 1.0;
    observacao_campo: string | null;
    status: string;
  }>;
}

export interface CampoValeDTO {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  obra_nome: string;
  employee_id: string;
  employee_nome: string;
  request_date: string;
  solicitado_por: string;
  status: string;
}

export interface CampoPedidoDTO {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  obra_nome: string;
  employee_id: string | null;
  employee_nome: string | null;
  tipo_pedido: 'REEMBOLSO' | 'ADIANT_VIAGEM' | 'ADIANT_FORMAL';
  subcategoria: SubcategoriaDespesaV3;
  request_date: string;
  solicitado_por: string;
  valor: number;
  motivo: string;
  prestacao_status: 'NAO_APLICAVEL' | 'PENDENTE' | 'ENVIADA' | 'CONFERIDA';
  valor_nota_prestada: number | null;
  exige_aprovacao_dono: boolean;
  aprovado_dono_por: string | null;
  selo_geo: string;
  nota_url?: string | null;
  status: string;
}

export interface CampoGetResponseDTO {
  worksites: CampoWorksiteDTO[];
  employees: CampoEmployeeDTO[];
  meusLotes: CampoBatchDTO[];
  meusVales: CampoValeDTO[];
  meusPedidos: CampoPedidoDTO[];
  settingsPublic: {
    copiar_whatsapp_transicao: boolean;
  };
}

export interface AdminKpisDTO {
  pontosAguardando: number;
  fotosPendentes: number;
  valesFila: number;
  valesExcecao: number;
  notasPendentes: number;
  exigeJoabson: number;
  bloqueiosDia: number;
  saldoCaixinhaPorResponsavel: Array<{ responsavel: string; saldo: number }>;
}

export interface AdminPontoItemDTO {
  id: string;
  batch_id: string;
  codigo_curto: string;
  worksite_id: string;
  obra_nome: string;
  tipo_servico: TipoServicoObra;
  employee_id: string;
  employee_nome: string;
  work_date: string;
  tipo_diaria: TipoDiariaV3;
  fator_diaria: 0.5 | 1.0;
  valor_base: number;
  multiplicador_bonificacao: number;
  abono_bonificacao: number;
  motivo_bonificacao: string | null;
  valor_congelado: number;
  observacao_campo: string | null;
  foto_inicio_status: 'OK' | 'PENDENTE';
  foto_fim_status: 'OK' | 'PENDENTE';
  fotos_urls?: Array<{ tipo: string; url: string }>;
  selo_geo: string;
  distancia_obra_metros: number | null;
  status: string;
}

export interface AdminValeDTO {
  id: string;
  codigo_curto: string;
  worksite_id: string | null;
  obra_nome: string;
  employee_id: string;
  employee_nome: string;
  request_date: string;
  solicitado_por: string;
  valor_padrao: number;
  valor_final: number;
  excecao: boolean;
  motivo_excecao: string | null;
  status: string;
}

export interface AdminResponseDTO {
  data: string;
  kpis: AdminKpisDTO;
  filaPontos: AdminPontoItemDTO[];
  filaVales: AdminValeDTO[];
  filaPedidos: CampoPedidoDTO[];
  auditoriaRecente: Array<{
    id: string;
    autor: string;
    perfil: string;
    acao: string;
    entidade: string;
    entidade_id: string | null;
    created_at: string;
  }>;
  consolidadoDiretoria: string;
  consolidadoOperacional: string;
}

export interface FechamentoPreviaItemDTO {
  employee_id: string;
  employee_nome: string;
  dias: number;
  brutoDiarias: number;
  bonificacoes: number;
  vales: number;
  adiantFormais: number;
  parcelaEmprestimo: number;
  liquido: number;
  cenarios: {
    soDiarias: number;
    comVales: number;
    comValesEEmprestimo: number;
  };
  saldoEmprestimoRestante: number;
}

export interface ExtratoBancarioLinhaDTO {
  data: string;
  obra: string;
  historico: string;
  codigo: string;
  debito: number;
  credito: number;
  saldo: number;
  status: string;
}

export interface CashboxMovementDTO {
  id: string;
  responsavel_nome: string;
  expense_request_id: string | null;
  tipo_movimento: 'SAIDA_ADIANTAMENTO' | 'PRESTACAO_NOTA' | 'DEVOLUCAO' | 'REEMBOLSO_DIFERENCA';
  valor: number;
  descricao: string;
  criado_por: string;
  created_at: string;
}

export interface FechamentoGetResponseDTO {
  previaFechamento: FechamentoPreviaItemDTO[];
  pendencias: {
    pontosAguardando: number;
    fotosPendentes: number;
    valesAguardando: number;
  };
  extratoBancario: ExtratoBancarioLinhaDTO[];
  relatorioObras: Array<{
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
  }>;
  relatorioCaixinha: Array<{
    responsavel: string;
    saidas: number;
    notasPrestadas: number;
    devolucoes: number;
    saldoEmMaos: number;
    pendentesNota: number;
  }>;
  movimentosCaixinha: CashboxMovementDTO[];
  fechamentosAnteriores: Array<{
    id: string;
    worksite_id: string | null;
    obra_nome: string;
    periodo_inicio: string;
    periodo_fim: string;
    incluiu_vales: boolean;
    incluiu_adiant_formais: boolean;
    incluiu_parcelas_emprestimo: boolean;
    total_bruto_diarias: number;
    total_bonificacoes: number;
    total_descontos: number;
    total_liquido: number;
    fechado_por: string;
    created_at: string;
  }>;
}

export interface ConfigEmployeeDTO extends CampoEmployeeDTO {
  pendente_confirmacao: boolean;
  observacao: string | null;
  ativo: boolean;
  valor_obra: number | null;
  valor_piscina: number | null;
  valor_impermeabilizacao: number | null;
  valor_chuva_custom: number | null;
  valor_mensal_ref: number | null;
  pix_tipo: string | null;
  pix_mascarado: string;
}

export interface ConfigLoanDTO {
  id: string;
  codigo_curto: string;
  employee_id: string;
  employee_nome: string;
  data_emprestimo: string;
  valor_original: number;
  amortizacoes_avulsas: number;
  saldo_devedor: number;
  observacao: string | null;
  status: 'ATIVO' | 'QUITADO';
  installments: Array<{
    id: string;
    numero_parcela: number;
    total_parcelas: number;
    competencia: string;
    valor: number;
    status: 'EM_ABERTO' | 'ABATIDA';
  }>;
}

export interface ConfigGetResponseDTO {
  settings: SettingsV3;
  worksites: Array<CampoWorksiteDTO & { observacao: string | null }>;
  employees: ConfigEmployeeDTO[];
  loans: ConfigLoanDTO[];
  retentionPolicies: Array<{
    id: string;
    categoria: string;
    prazo_dias: number | null;
    status: string;
  }>;
}
