-- Migration V30: Jhoston Revest v2.0 (Radar WhatsApp, Pagamentos de Folha, Caixinha Cartão/Comprovante/Responsável, Status de Obra)

-- 1. Radar WhatsApp (somente aviso de mensagens recebidas no grupo)
CREATE TABLE IF NOT EXISTS public.whatsapp_avisos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  mensagem_id TEXT,
  remetente TEXT NOT NULL DEFAULT 'Grupo Jhoston',
  grupo_jid TEXT,
  texto TEXT,
  tem_midia BOOLEAN NOT NULL DEFAULT false,
  lido BOOLEAN NOT NULL DEFAULT false,
  recebido_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_avisos_lido_recebido
  ON public.whatsapp_avisos (tenant_id, lido, recebido_em DESC);

ALTER TABLE public.whatsapp_avisos ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'whatsapp_avisos' AND policyname = 'whatsapp_avisos_all'
  ) THEN
    CREATE POLICY whatsapp_avisos_all ON public.whatsapp_avisos FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 2. Histórico Oficial de Pagamentos de Diárias (Liquidação + Recibo + Estorno)
CREATE TABLE IF NOT EXISTS public.pagamentos_folha (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  funcionario_id UUID REFERENCES public.funcionarios_obra(id) ON DELETE SET NULL,
  nome_trabalhador TEXT NOT NULL,
  data_pagamento DATE NOT NULL DEFAULT CURRENT_DATE,
  periodo_inicio DATE,
  periodo_fim DATE,
  quem_pagou TEXT NOT NULL DEFAULT 'Patrícia',
  forma_pagamento TEXT NOT NULL DEFAULT 'PIX',
  dias_pagos NUMERIC(8, 2) NOT NULL DEFAULT 0,
  valor_diarias NUMERIC(12, 2) NOT NULL DEFAULT 0,
  valor_vales NUMERIC(12, 2) NOT NULL DEFAULT 0,
  valor_adiantamentos NUMERIC(12, 2) NOT NULL DEFAULT 0,
  valor_caixinha NUMERIC(12, 2) NOT NULL DEFAULT 0,
  valor_pago NUMERIC(12, 2) NOT NULL DEFAULT 0,
  observacao TEXT,
  lancamentos_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  adiantamentos_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  estornado BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pagamentos_folha_data
  ON public.pagamentos_folha (tenant_id, estornado, data_pagamento DESC);

ALTER TABLE public.pagamentos_folha ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'pagamentos_folha' AND policyname = 'pagamentos_folha_all'
  ) THEN
    CREATE POLICY pagamentos_folha_all ON public.pagamentos_folha FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 3. Colunas leves na Caixinha (Cartão vs PIX, Comprovante OK/Pendente, Jhoston vs Cliente)
ALTER TABLE public.caixinha_movimentacoes
  ADD COLUMN IF NOT EXISTS meio_pagamento TEXT NOT NULL DEFAULT 'PIX_CAIXINHA',
  ADD COLUMN IF NOT EXISTS responsavel_custo TEXT NOT NULL DEFAULT 'JHOSTON',
  ADD COLUMN IF NOT EXISTS comprovante_ok BOOLEAN NOT NULL DEFAULT true;

-- 4. Status de Obra (EM_ANDAMENTO | FINALIZADA)
ALTER TABLE public.obras_config
  ADD COLUMN IF NOT EXISTS status_obra TEXT NOT NULL DEFAULT 'EM_ANDAMENTO';
