-- ============================================================================
-- Migration V31: GADAP Ponto diário (PWA v3.0)
-- Prefixo exclusivo field_time_* + isolamento multi-tenant (company_id)
-- Trava atômica <= 1,0 dia (fator_diaria IN (0.5, 1.0) — SEM 1,5)
-- 1º Tenant Piloto: Jhoston Revest (00000000-0000-0000-0000-000000000001)
-- ============================================================================

-- 1. Parâmetros de Negócio por Empresa
CREATE TABLE IF NOT EXISTS public.field_time_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE,
  vale_padrao NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
  limite_max_dia_funcionario NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
  mult_bonificacao_padrao INTEGER NOT NULL DEFAULT 1,
  chuva_vigente NUMERIC(10, 2) NOT NULL DEFAULT 150.00,
  chuva_data_corte DATE NOT NULL DEFAULT '2026-11-18',
  chuva_anterior NUMERIC(10, 2) NOT NULL DEFAULT 120.00,
  ajuda_alimentacao_padrao NUMERIC(10, 2) NOT NULL DEFAULT 70.00,
  limite_reembolso_joabson NUMERIC(10, 2) NOT NULL DEFAULT 300.00,
  limite_adiant_viagem_joabson NUMERIC(10, 2) NOT NULL DEFAULT 500.00,
  limite_adiant_formal_joabson NUMERIC(10, 2) NOT NULL DEFAULT 500.00,
  copiar_whatsapp_transicao BOOLEAN NOT NULL DEFAULT true,
  fechar_vales_padrao BOOLEAN NOT NULL DEFAULT false,
  fechar_adiant_formal_padrao BOOLEAN NOT NULL DEFAULT false,
  fechar_emprestimo_padrao BOOLEAN NOT NULL DEFAULT false,
  janela_piloto_inicio DATE DEFAULT '2026-12-28',
  janela_piloto_fim DATE DEFAULT '2027-01-03',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Equipes
CREATE TABLE IF NOT EXISTS public.field_time_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo TEXT NOT NULL,
  nome TEXT NOT NULL,
  lider_nome TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, codigo)
);

-- 3. Colaboradores (SEM valores financeiros nem Pix — seguro para leitura em campo)
CREATE TABLE IF NOT EXISTS public.field_time_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo TEXT NOT NULL,
  nome TEXT NOT NULL,
  funcao TEXT NOT NULL DEFAULT 'Revestidor',
  equipe_codigo TEXT NOT NULL DEFAULT 'GERAL',
  motorista BOOLEAN NOT NULL DEFAULT false,
  regime TEXT NOT NULL DEFAULT 'DIARISTA' CHECK (regime IN ('DIARISTA', 'MENSALISTA')),
  pendente_confirmacao BOOLEAN NOT NULL DEFAULT false,
  observacao TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, codigo),
  UNIQUE (company_id, nome)
);

-- 4. Tabela Fisicamente Separada de Diárias com Vigência Histórica (BLOQUEADA p/ campo via RLS)
CREATE TABLE IF NOT EXISTS public.field_time_employee_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  employee_id UUID NOT NULL REFERENCES public.field_time_employees(id) ON DELETE CASCADE,
  vigencia_inicio DATE NOT NULL DEFAULT '2026-01-01',
  vigencia_fim DATE,
  valor_obra NUMERIC(10, 2),
  valor_piscina NUMERIC(10, 2),
  valor_impermeabilizacao NUMERIC(10, 2),
  valor_chuva_custom NUMERIC(10, 2),
  valor_mensal_ref NUMERIC(12, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabela Fisicamente Separada de Chaves PIX (BLOQUEADA p/ campo via RLS)
CREATE TABLE IF NOT EXISTS public.field_time_employee_pix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  employee_id UUID NOT NULL UNIQUE REFERENCES public.field_time_employees(id) ON DELETE CASCADE,
  tipo_chave TEXT NOT NULL DEFAULT 'CPF',
  chave_pix TEXT NOT NULL,
  titular TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Obras / Canteiros com GPS e Raio
CREATE TABLE IF NOT EXISTS public.field_time_worksites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo TEXT NOT NULL,
  nome TEXT NOT NULL,
  cidade TEXT,
  tipo_servico TEXT NOT NULL DEFAULT 'PISCINA' CHECK (tipo_servico IN ('OBRA', 'PISCINA', 'IMPERMEABILIZACAO')),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  raio_metros INTEGER NOT NULL DEFAULT 300,
  equipe_padrao TEXT NOT NULL DEFAULT 'GERAL',
  status TEXT NOT NULL DEFAULT 'ATIVA' CHECK (status IN ('ATIVA', 'ENCERRADA')),
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, codigo)
);

-- 7. Lotes de Ponto Diário (#LOT-xxx)
CREATE SEQUENCE IF NOT EXISTS public.field_time_lot_seq START 1;
CREATE SEQUENCE IF NOT EXISTS public.field_time_val_seq START 1;
CREATE SEQUENCE IF NOT EXISTS public.field_time_des_seq START 1;

CREATE TABLE IF NOT EXISTS public.field_time_attendance_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo_curto TEXT NOT NULL DEFAULT ('#LOT-' || LPAD(nextval('public.field_time_lot_seq')::TEXT, 3, '0')),
  id_requisicao TEXT UNIQUE,
  worksite_id UUID NOT NULL REFERENCES public.field_time_worksites(id) ON DELETE RESTRICT,
  work_date DATE NOT NULL,
  lancado_por TEXT NOT NULL,
  lancado_perfil TEXT NOT NULL DEFAULT 'FIELD_LEADER',
  hora_ato TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  precisao_metros NUMERIC(8, 2),
  distancia_obra_metros NUMERIC(10, 2),
  selo_geo TEXT NOT NULL DEFAULT 'SEM_GPS' CHECK (selo_geo IN ('DENTRO_OBRA', 'FORA_RAIO', 'SEM_GPS')),
  foto_inicio_status TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (foto_inicio_status IN ('OK', 'PENDENTE')),
  foto_fim_status TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (foto_fim_status IN ('OK', 'PENDENTE')),
  observacao TEXT,
  status TEXT NOT NULL DEFAULT 'AGUARDANDO' CHECK (status IN ('AGUARDANDO', 'CONFIRMADO', 'RECUSADO', 'FECHADO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Itens de Ponto por Colaborador (CHECK RÍGIDO: fator_diaria IN (0.5, 1.0) — SEM 1,5!)
CREATE TABLE IF NOT EXISTS public.field_time_attendance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  batch_id UUID NOT NULL REFERENCES public.field_time_attendance_batches(id) ON DELETE CASCADE,
  worksite_id UUID NOT NULL REFERENCES public.field_time_worksites(id) ON DELETE RESTRICT,
  employee_id UUID NOT NULL REFERENCES public.field_time_employees(id) ON DELETE RESTRICT,
  work_date DATE NOT NULL,
  tipo_diaria TEXT NOT NULL CHECK (tipo_diaria IN ('NORMAL', 'MEIO_DIA', 'CHUVA', 'VIAGEM', 'OBRA_FINALIZADA')),
  fator_diaria NUMERIC(3, 1) NOT NULL CHECK (fator_diaria IN (0.5, 1.0)),
  valor_base NUMERIC(10, 2) NOT NULL DEFAULT 0,
  multiplicador_bonificacao INTEGER NOT NULL DEFAULT 1 CHECK (multiplicador_bonificacao >= 1),
  abono_bonificacao NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (abono_bonificacao >= 0),
  motivo_bonificacao TEXT,
  bonificacao_aplicada_por TEXT,
  valor_congelado NUMERIC(12, 2) NOT NULL DEFAULT 0,
  observacao_campo TEXT,
  status TEXT NOT NULL DEFAULT 'AGUARDANDO' CHECK (status IN ('AGUARDANDO', 'CONFIRMADO', 'RECUSADO', 'FECHADO')),
  closing_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_bonificacao_motivo CHECK (
    (multiplicador_bonificacao = 1 AND abono_bonificacao = 0)
    OR (motivo_bonificacao IS NOT NULL AND length(trim(motivo_bonificacao)) >= 3)
  )
);

CREATE INDEX IF NOT EXISTS idx_ft_items_emp_date
  ON public.field_time_attendance_items (company_id, employee_id, work_date, status);

-- 9. Fotos de Início / Fim de Obra (R2 privado)
CREATE TABLE IF NOT EXISTS public.field_time_worksite_day_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  batch_id UUID NOT NULL REFERENCES public.field_time_attendance_batches(id) ON DELETE CASCADE,
  tipo_foto TEXT NOT NULL CHECK (tipo_foto IN ('INICIO', 'FIM')),
  r2_key TEXT NOT NULL,
  enviado_por TEXT NOT NULL,
  hora_ato TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  selo_geo TEXT NOT NULL DEFAULT 'SEM_GPS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Vales em Lote (#VAL-xxx — padrão R$ 100,00, unicidade diária por colaborador exceto recusado)
CREATE TABLE IF NOT EXISTS public.field_time_voucher_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo_curto TEXT NOT NULL DEFAULT ('#VAL-' || LPAD(nextval('public.field_time_val_seq')::TEXT, 3, '0')),
  id_requisicao TEXT UNIQUE,
  worksite_id UUID REFERENCES public.field_time_worksites(id) ON DELETE SET NULL,
  employee_id UUID NOT NULL REFERENCES public.field_time_employees(id) ON DELETE RESTRICT,
  request_date DATE NOT NULL,
  solicitado_por TEXT NOT NULL,
  valor_padrao NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
  valor_final NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
  excecao BOOLEAN NOT NULL DEFAULT false,
  motivo_excecao TEXT,
  comprovante_r2_key TEXT,
  status TEXT NOT NULL DEFAULT 'AGUARDANDO' CHECK (status IN ('AGUARDANDO', 'APROVADO', 'PAGO', 'RECUSADO', 'FECHADO')),
  closing_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ft_voucher_emp_day_active
  ON public.field_time_voucher_requests (company_id, employee_id, request_date)
  WHERE status <> 'RECUSADO';

-- 11. Despesas / Reembolso / Adiantamento de Viagem (Caixinha) / Adiantamento Formal (#DES-xxx)
CREATE TABLE IF NOT EXISTS public.field_time_expense_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo_curto TEXT NOT NULL DEFAULT ('#DES-' || LPAD(nextval('public.field_time_des_seq')::TEXT, 3, '0')),
  id_requisicao TEXT UNIQUE,
  worksite_id UUID REFERENCES public.field_time_worksites(id) ON DELETE SET NULL,
  employee_id UUID REFERENCES public.field_time_employees(id) ON DELETE SET NULL,
  tipo_pedido TEXT NOT NULL CHECK (tipo_pedido IN ('REEMBOLSO', 'ADIANT_VIAGEM', 'ADIANT_FORMAL')),
  subcategoria TEXT NOT NULL DEFAULT 'OUTROS' CHECK (
    subcategoria IN (
      'PEDAGIO', 'COMBUSTIVEL', 'MATERIAL', 'UBER_TAXI', 'HOSPEDAGEM',
      'MANUT_VEICULO', 'PASSAGEM_ONIBUS', 'ESTACIONAMENTO', 'ALIMENTACAO', 'OUTROS'
    )
  ),
  request_date DATE NOT NULL DEFAULT CURRENT_DATE,
  solicitado_por TEXT NOT NULL,
  valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
  motivo TEXT NOT NULL,
  nota_r2_key TEXT,
  prestacao_status TEXT NOT NULL DEFAULT 'NAO_APLICAVEL' CHECK (prestacao_status IN ('NAO_APLICAVEL', 'PENDENTE', 'ENVIADA', 'CONFERIDA')),
  valor_nota_prestada NUMERIC(12, 2),
  exige_aprovacao_dono BOOLEAN NOT NULL DEFAULT false,
  aprovado_dono_por TEXT,
  selo_geo TEXT NOT NULL DEFAULT 'SEM_GPS',
  status TEXT NOT NULL DEFAULT 'AGUARDANDO' CHECK (status IN ('AGUARDANDO', 'APROVADO', 'PAGO', 'RECUSADO', 'FECHADO')),
  closing_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Livro-Razão Imutável da Caixinha por Responsável
CREATE TABLE IF NOT EXISTS public.field_time_cashbox_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  responsavel_employee_id UUID REFERENCES public.field_time_employees(id) ON DELETE SET NULL,
  responsavel_nome TEXT NOT NULL,
  expense_request_id UUID REFERENCES public.field_time_expense_requests(id) ON DELETE SET NULL,
  tipo_movimento TEXT NOT NULL CHECK (tipo_movimento IN ('SAIDA_ADIANTAMENTO', 'PRESTACAO_NOTA', 'DEVOLUCAO', 'REEMBOLSO_DIFERENCA')),
  valor NUMERIC(12, 2) NOT NULL,
  descricao TEXT NOT NULL,
  criado_por TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Empréstimos Parcelados (Restrito à Administração)
CREATE TABLE IF NOT EXISTS public.field_time_employee_loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  codigo_curto TEXT NOT NULL DEFAULT '#EMP-001',
  employee_id UUID NOT NULL REFERENCES public.field_time_employees(id) ON DELETE CASCADE,
  data_emprestimo DATE NOT NULL,
  valor_original NUMERIC(12, 2) NOT NULL,
  amortizacoes_avulsas NUMERIC(12, 2) NOT NULL DEFAULT 0,
  saldo_devedor NUMERIC(12, 2) NOT NULL,
  observacao TEXT,
  status TEXT NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO', 'QUITADO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.field_time_employee_loan_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  loan_id UUID NOT NULL REFERENCES public.field_time_employee_loans(id) ON DELETE CASCADE,
  numero_parcela INTEGER NOT NULL,
  total_parcelas INTEGER NOT NULL,
  competencia TEXT NOT NULL,
  valor NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'EM_ABERTO' CHECK (status IN ('EM_ABERTO', 'ABATIDA')),
  closing_id UUID,
  abatida_em TIMESTAMPTZ
);

-- 14. Fechamentos Parciais Flexíveis por Obra (Sem Encerrar a Obra)
CREATE TABLE IF NOT EXISTS public.field_time_closings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  worksite_id UUID REFERENCES public.field_time_worksites(id) ON DELETE SET NULL,
  periodo_inicio DATE NOT NULL,
  periodo_fim DATE NOT NULL,
  incluiu_vales BOOLEAN NOT NULL DEFAULT false,
  incluiu_adiant_formais BOOLEAN NOT NULL DEFAULT false,
  incluiu_parcelas_emprestimo BOOLEAN NOT NULL DEFAULT false,
  total_bruto_diarias NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_bonificacoes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_descontos NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_liquido NUMERIC(12, 2) NOT NULL DEFAULT 0,
  snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  fechado_por TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.field_time_closing_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  closing_id UUID NOT NULL REFERENCES public.field_time_closings(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES public.field_time_employees(id) ON DELETE SET NULL,
  tipo_item TEXT NOT NULL CHECK (tipo_item IN ('DIARIA', 'VALE', 'ADIANT_FORMAL', 'EMPRESTIMO')),
  referencia_id UUID NOT NULL,
  valor NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Auditoria Append-Only & Políticas de Retenção
CREATE TABLE IF NOT EXISTS public.field_time_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  autor TEXT NOT NULL,
  perfil TEXT NOT NULL,
  acao TEXT NOT NULL,
  entidade TEXT NOT NULL,
  entidade_id TEXT,
  antes_json JSONB,
  depois_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.document_retention_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('PONTO_FOTOS', 'COMPROVANTES_VALE', 'NOTAS_CAIXINHA', 'EXTRATOS_FECHAMENTOS')),
  prazo_dias INTEGER,
  status TEXT NOT NULL DEFAULT 'A_DEFINIR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, categoria)
);

-- ============================================================================
-- TRAVA ATÔMICA <= 1,0 DIA POR (company_id, employee_id, work_date)
-- Usa pg_advisory_xact_lock para impedir condição de corrida entre 2 líderes
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_field_time_check_max_day()
RETURNS TRIGGER AS $$
DECLARE
  v_soma NUMERIC(6, 2);
  v_lock_key BIGINT;
BEGIN
  IF NEW.status = 'RECUSADO' THEN
    RETURN NEW;
  END IF;

  IF NEW.fator_diaria NOT IN (0.5, 1.0) THEN
    RAISE EXCEPTION 'Jornada inválida: permitido apenas 0.5 ou 1.0 (sem 1.5).';
  END IF;

  v_lock_key := hashtext(NEW.company_id::TEXT || '|' || NEW.employee_id::TEXT || '|' || NEW.work_date::TEXT);
  PERFORM pg_advisory_xact_lock(v_lock_key);

  SELECT COALESCE(SUM(fator_diaria), 0)
    INTO v_soma
    FROM public.field_time_attendance_items
   WHERE company_id = NEW.company_id
     AND employee_id = NEW.employee_id
     AND work_date = NEW.work_date
     AND status <> 'RECUSADO'
     AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID);

  IF (v_soma + NEW.fator_diaria) > 1.0 THEN
    RAISE EXCEPTION 'LIMITE_JORNADA_EXCEDIDO: soma atual % + nova % excede 1.0 dia em %', v_soma, NEW.fator_diaria, NEW.work_date;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_field_time_check_max_day ON public.field_time_attendance_items;
CREATE TRIGGER trg_field_time_check_max_day
  BEFORE INSERT OR UPDATE ON public.field_time_attendance_items
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_field_time_check_max_day();

-- Habilitar RLS negado por padrão em todas as tabelas (acesso via service_role no servidor)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'field_time_settings',
    'field_time_teams',
    'field_time_employees',
    'field_time_employee_rates',
    'field_time_employee_pix',
    'field_time_worksites',
    'field_time_attendance_batches',
    'field_time_attendance_items',
    'field_time_worksite_day_photos',
    'field_time_voucher_requests',
    'field_time_expense_requests',
    'field_time_cashbox_movements',
    'field_time_employee_loans',
    'field_time_employee_loan_installments',
    'field_time_closings',
    'field_time_closing_items',
    'field_time_audit_log',
    'document_retention_policies'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
