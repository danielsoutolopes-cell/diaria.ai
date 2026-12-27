-- ============================================================================
-- Seed Inicial Oficial — 1º Tenant Piloto: Jhoston Revest (Seção 10 — v3.0)
-- ============================================================================
DO $$
DECLARE
  v_company UUID := '00000000-0000-0000-0000-000000000001';
  v_emp_id UUID;
  v_mateus_id UUID;
  v_loan_id UUID;
BEGIN
  -- 1. Parâmetros iniciais (Seção 9.2)
  INSERT INTO public.field_time_settings (
    company_id, vale_padrao, limite_max_dia_funcionario, mult_bonificacao_padrao,
    chuva_vigente, chuva_data_corte, chuva_anterior, ajuda_alimentacao_padrao,
    limite_reembolso_joabson, limite_adiant_viagem_joabson, limite_adiant_formal_joabson,
    copiar_whatsapp_transicao, fechar_vales_padrao, fechar_adiant_formal_padrao, fechar_emprestimo_padrao,
    janela_piloto_inicio, janela_piloto_fim
  ) VALUES (
    v_company, 100.00, 1.00, 1,
    150.00, '2026-11-18', 120.00, 70.00,
    300.00, 500.00, 500.00,
    true, false, false, false,
    '2026-12-28', '2027-01-03'
  ) ON CONFLICT (company_id) DO NOTHING;

  -- 2. Políticas de retenção (todas A_DEFINIR — nada apagado automaticamente)
  INSERT INTO public.document_retention_policies (company_id, categoria, prazo_dias, status)
  VALUES
    (v_company, 'PONTO_FOTOS', NULL, 'A_DEFINIR'),
    (v_company, 'COMPROVANTES_VALE', NULL, 'A_DEFINIR'),
    (v_company, 'NOTAS_CAIXINHA', NULL, 'A_DEFINIR'),
    (v_company, 'EXTRATOS_FECHAMENTOS', NULL, 'A_DEFINIR')
  ON CONFLICT (company_id, categoria) DO NOTHING;

  -- 3. Equipes
  INSERT INTO public.field_time_teams (company_id, codigo, nome, lider_nome) VALUES
    (v_company, 'GIL', 'Equipe Gil', 'Gilvan (Gil)'),
    (v_company, 'PEU', 'Equipe Peu', 'Edmilson (Peu)'),
    (v_company, 'GERAL', 'Equipe Geral', 'Administração')
  ON CONFLICT (company_id, codigo) DO NOTHING;

  -- 4. Colaboradores (21 pessoas — Seção 10.1) + Diárias separadas em field_time_employee_rates
  CREATE TEMP TABLE tmp_seed_emps (
    codigo TEXT, nome TEXT, funcao TEXT, equipe TEXT, mot BOOLEAN, regime TEXT,
    pendente BOOLEAN, obs TEXT, v_obra NUMERIC, v_piscina NUMERIC, v_mensal NUMERIC
  ) ON COMMIT DROP;

  INSERT INTO tmp_seed_emps VALUES
    ('FUN-01','Gilvan (Gil)','Líder / Revestidor','GIL',true,'DIARISTA',false,'Líder / Motorista do grupo',250,400,NULL),
    ('FUN-02','Edmilson (Peu)','Líder / Revestidor','PEU',true,'DIARISTA',false,'Líder / Motorista do grupo',250,450,NULL),
    ('FUN-03','Mateus','Revestidor','GIL',false,'DIARISTA',false,'Empréstimo ativo (saldo R$ 1.467,00)',200,340,NULL),
    ('FUN-04','Manoel','Revestidor','GIL',false,'DIARISTA',false,'Grafia padrão (varia como Manuel)',230,350,NULL),
    ('FUN-05','Igor','Revestidor','GIL',false,'DIARISTA',false,'Tabela oficial',180,350,NULL),
    ('FUN-06','Daniel','Revestidor','PEU',false,'DIARISTA',false,'Tabela oficial',180,280,NULL),
    ('FUN-07','Ian','Revestidor','PEU',false,'DIARISTA',false,'Tabela oficial',180,300,NULL),
    ('FUN-08','Zé Baiano (José Luis)','Revestidor','PEU',false,'DIARISTA',false,'Grafia padrão (Zé Baiano / José Luis)',180,280,NULL),
    ('FUN-09','Zé Nito (José Nito)','Revestidor','PEU',false,'DIARISTA',true,'Confirmar exceções (R$ 250/300/350/400 em dez/26)',250,400,NULL),
    ('FUN-10','Beto (José Roberto)','Obra Civil','GERAL',false,'DIARISTA',false,'Sem diária de piscina na tabela',300,NULL,NULL),
    ('FUN-11','Wender','Ajudante / Revestidor','GIL',false,'DIARISTA',true,'Tabela: R$ 0 piscina; dez/26 pagou R$ 230 em 5 obras — confirmar',180,230,NULL),
    ('FUN-12','Weslei','Obra Civil','GERAL',false,'DIARISTA',false,'Sem diária de piscina na tabela',150,NULL,NULL),
    ('FUN-13','Wanderson Verissimo','Revestidor','PEU',false,'DIARISTA',true,'Conferir Gávea dez/26 (zerado no Excel)',180,220,NULL),
    ('FUN-14','Samarino','Revestidor','GERAL',false,'DIARISTA',false,'Tabela oficial',200,300,NULL),
    ('FUN-15','Alex Dinho','Obra Civil','GERAL',false,'DIARISTA',false,'Sem diária de piscina na tabela',300,NULL,NULL),
    ('FUN-16','Diego','Encarregado','GERAL',false,'MENSALISTA',true,'Mensal ref. R$ 8.700,00 (não lançar como diária comum)',NULL,NULL,8700),
    ('FUN-17','Lucas (Irmão Joabson)','Revestidor','GERAL',false,'DIARISTA',false,'Tabela oficial',230,250,NULL),
    ('FUN-18','Gabriel','Ajudante / Revestidor','PEU',false,'DIARISTA',false,'Tabela oficial',160,250,NULL),
    ('FUN-19','Luan Faria','Revestidor (a confirmar)','PEU',false,'DIARISTA',true,'Ausente da tabela oficial — confirmar valor',NULL,220,NULL),
    ('FUN-20','Marlon','Ajudante (a confirmar)','GIL',false,'DIARISTA',true,'Ausente da tabela oficial — confirmar valor',150,150,NULL),
    ('FUN-21','Guilherme','Ajudante (a confirmar)','GERAL',false,'DIARISTA',true,'Ausente da tabela oficial — confirmar valor',150,NULL,NULL);

  INSERT INTO public.field_time_employees (
    company_id, codigo, nome, funcao, equipe_codigo, motorista, regime, pendente_confirmacao, observacao
  )
  SELECT v_company, codigo, nome, funcao, equipe, mot, regime, pendente, obs FROM tmp_seed_emps
  ON CONFLICT (company_id, codigo) DO UPDATE SET
    nome = EXCLUDED.nome,
    funcao = EXCLUDED.funcao,
    equipe_codigo = EXCLUDED.equipe_codigo,
    motorista = EXCLUDED.motorista,
    pendente_confirmacao = EXCLUDED.pendente_confirmacao,
    observacao = EXCLUDED.observacao;

  INSERT INTO public.field_time_employee_rates (
    company_id, employee_id, vigencia_inicio, valor_obra, valor_piscina, valor_mensal_ref
  )
  SELECT v_company, emp.id, '2026-01-01', s.v_obra, s.v_piscina, s.v_mensal
  FROM public.field_time_employees emp
  JOIN tmp_seed_emps s ON s.codigo = emp.codigo
  WHERE emp.company_id = v_company
    AND NOT EXISTS (
      SELECT 1 FROM public.field_time_employee_rates r WHERE r.employee_id = emp.id
    );

  -- 5. Empréstimo ativo de Mateus (FUN-03) — saldo R$ 1.467,00 (2 parcelas pendentes: jan/27 e fev/27)
  SELECT id INTO v_mateus_id FROM public.field_time_employees
   WHERE company_id = v_company AND codigo = 'FUN-03' LIMIT 1;

  IF v_mateus_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.field_time_employee_loans WHERE company_id = v_company AND employee_id = v_mateus_id
  ) THEN
    INSERT INTO public.field_time_employee_loans (
      company_id, codigo_curto, employee_id, data_emprestimo, valor_original, amortizacoes_avulsas, saldo_devedor, observacao, status
    ) VALUES (
      v_company, '#EMP-001', v_mateus_id, '2026-08-02', 3000.00, 800.00, 1467.00,
      'R$ 3.000 (02/08/26) - R$ 800 (18/09/26) = R$ 2.200 em 3x. 1ª parcela (R$ 733) abatida em Bragança dez/26.', 'ATIVO'
    ) RETURNING id INTO v_loan_id;

    INSERT INTO public.field_time_employee_loan_installments (
      company_id, loan_id, numero_parcela, total_parcelas, competencia, valor, status
    ) VALUES
      (v_company, v_loan_id, 1, 3, '2026-12', 733.00, 'ABATIDA'),
      (v_company, v_loan_id, 2, 3, '2027-01', 733.00, 'EM_ABERTO'),
      (v_company, v_loan_id, 3, 3, '2027-02', 734.00, 'EM_ABERTO');
  END IF;

  -- 6. 10 Obras de Dezembro/2026 (Seção 10.2)
  INSERT INTO public.field_time_worksites (company_id, codigo, nome, cidade, tipo_servico, raio_metros, equipe_padrao, status, observacao) VALUES
    (v_company, 'OBR-01', 'Ribeirão Claro - PR', 'Ribeirão Claro - PR', 'PISCINA', 300, 'GIL', 'ATIVA', 'Ativa até 23/12 - capturar GPS na obra'),
    (v_company, 'OBR-02', 'Gávea', 'Rio de Janeiro - RJ', 'PISCINA', 300, 'PEU', 'ATIVA', 'Ativa até 22/12 - capturar GPS na obra'),
    (v_company, 'OBR-03', 'Jabaquara', 'São Paulo - SP', 'OBRA', 250, 'GIL', 'ATIVA', 'Ativa até 21/12 - confirmar tipo de serviço'),
    (v_company, 'OBR-04', 'Tucuruvi', 'São Paulo - SP', 'PISCINA', 250, 'GIL', 'ENCERRADA', 'Pago 23/12 - encerrada'),
    (v_company, 'OBR-05', 'Ibiúna', 'Ibiúna - SP', 'PISCINA', 300, 'GIL', 'ENCERRADA', '17-19/12 - encerrada'),
    (v_company, 'OBR-06', 'Bananal', 'Bananal - SP', 'PISCINA', 300, 'PEU', 'ENCERRADA', '05-15/12 - encerrada'),
    (v_company, 'OBR-07', 'Bragança Paulista', 'Bragança Paulista - SP', 'PISCINA', 300, 'PEU', 'ENCERRADA', '08-13/12 - encerrada'),
    (v_company, 'OBR-08', 'Piracaia', 'Piracaia - SP', 'PISCINA', 300, 'PEU', 'ENCERRADA', '13/12 - encerrada'),
    (v_company, 'OBR-09', 'Leblon', 'Rio de Janeiro - RJ', 'PISCINA', 250, 'PEU', 'ENCERRADA', '05-07/12 - encerrada'),
    (v_company, 'OBR-10', 'Quase Tudo', 'A definir', 'OBRA', 250, 'GERAL', 'ATIVA', 'Confirmar se continua ativa')
  ON CONFLICT (company_id, codigo) DO NOTHING;
END $$;
