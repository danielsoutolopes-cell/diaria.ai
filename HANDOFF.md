# Diário de Bordo & Transição de Contexto (HANDOFF.md)

## Estado Atual
- **Motor Oficial WhatsApp (Baileys Open-Source & Instância Render)**:
  - O sistema opera exclusivamente sob a biblioteca open-source **Baileys** para conexão e automação do WhatsApp.
  - Vantagens arquiteturais: isenção de custos por mensagem (zero taxas da Meta/Cloud API) e suporte nativo a leitura/envio em grupos fechados de canteiro (`@g.us`).
  - O webhook (`src/app/api/webhook/whatsapp/route.ts`) extrai dados periciais nativos do Baileys (`data.key.id`, `data.key.remoteJid`, `data.key.participant`) e mídias de comprovantes (`data.message.imageMessage`).
  - **Instância Dedicada no Render**: Daniel Lopes já possui uma instância dedicada do Baileys/Evolution API ativa no Render (`https://diaria-ai.onrender.com`), garantindo estabilidade e persistência de sessão.
  - **Emparelhamento Nativo via Pairing Code (8 Dígitos)**: Suporte completo para conexão direta por código de telefone (`gerarPairingCodePorTelefone`), resolvendo definitivamente rejeições de QR Code no iOS (iPhone).
- **Prevenção de Conflito Multi-Admin (Patrícia Grubel & Daniel Lopes)**:
  - Como agora ambos os administradores recebem notificações do sistema, foi implementada a trava de confirmação prévia:
  - Se um lote ou lançamento financeiro já foi confirmado ou validado por um dos gestores, qualquer tentativa de revalidação ou reedição exibe o diálogo de guarda:
    *"O registro já foi confirmado por [NOME DO GESTOR]. Quer continuar e alterar?"*
- **Regra de Notificação Obrigatória para Patrícia Grubel**:
  - **REGRA CRÍTICA INVIOLÁVEL**: Sempre que qualquer registro (lote ou lançamento financeiro) for editado ou alterado por qualquer usuário (Daniel Lopes ou outro operador), a Administradora Central **Patrícia Grubel** (`5511978543369`) recebe imediatamente uma notificação exclusiva no WhatsApp contendo:
    - Nome do colaborador e Canteiro/Obra;
    - Quem realizou a alteração (`autorEdicao`);
    - Quem havia aprovado antes;
    - Motivo e descritivo do que foi alterado;
    - Ajuste de valores (Antes vs Depois) e data/hora exata.
- **Edição em Linha no Borderô & Validações**:
  - Novo endpoint `POST /api/lancamentos/editar` permitindo ajustar fração do dia, valor monetário e motivo de qualquer lançamento confirmado.
  - Endpoints `POST /api/obras` e `POST /api/funcionarios` criados com cliente administrativo de backend seguro (`supabaseAdmin`), garantindo sincronização e persistência mesmo com RLS ativo.
  - Semente inicial de canteiros e colaboradores cadastrada no banco remoto.
- **Regras Operacionais de Diárias Parametrizáveis**:
  - **Dia de Viagem**: R$ 120,00 para passageiros da equipe; diária integral para o motorista que conduz o veículo.
  - **Dia de Chuva**: R$ 120,00 com fração padrão **1.0 integral** (não possui 0,5 automático, pois cobre alimentação/estadia em dia não trabalhado; ajuste manual permanece opcional à administradora).
  - **Dia Parado**: R$ 120,00 quando o condomínio barra o acesso à obra ou há impedimento por terceiros.
  - **Configurável**: Todos os valores são gerenciáveis dinamicamente pela Administradora na tela de Configurações (`/configuracoes`) via tabela `parametros_sistema`.
- **Notificações Espelhadas (Patrícia Grubel & Daniel Lopes)**:
  - Todo alerta de novo apontamento, lote pendente, aprovação e fechamento é duplicado simultaneamente para o WhatsApp da Patrícia (`5511978543369`) e do Daniel (`5511988139833`).
- **Regra Central de Negócio - Human-in-the-Loop & Gestão de Vales**:
  - Toda decisão de abatimento financeiro é 100% humana.
  - Vales registrados no canteiro **não são abatidos compulsoriamente**. Na tela de Borderô, a Administradora (Patrícia Grubel) tem total liberdade para marcar ou desmarcar cada vale.
  - Vales desmarcados **não são liquidados** e **permanecem ativos no banco de dados como saldo a dever** para as semanas subsequentes até autorização expressa de liquidação.
- **Configuração Cloudflare R2 & Date Stamp Pericial**:
  - Armazenamento em bucket `diaria-ai` com endpoint S3 compatível.
  - Motor `sharp` aplicando carimbo indelével em fotos de canteiro (Obra, Etapa, Data/Hora de Brasília, Clima em tempo real via OpenWeather, GPS e hash SHA-256).
- **Exportações XLS & Relatórios**:
  - Biblioteca `xlsx` integrada com relatórios Semanal, Quinzenal e Mensal.
  - Disparos automáticos de resumos executivos e extratos individuais via WhatsApp.
- **Cadastro Expresso de Colaboradores**:
  - Na tela de Setup, apenas Nome e Chave PIX são obrigatórios.
- **Documentação & Ajuda**:
  - `MANUAL_DO_SISTEMA.md` completo e tela interativa `/ajuda` no menu lateral.
- **Build de Produção**: 100% aprovado (`npm run build`).

## Regra Permanente de Documentação (OBRIGATÓRIA)
- **Sempre atualizar Manuais, Guias, Ajuda Contextual e Tela de Ajuda**: A cada nova funcionalidade, nova rota, correção relevante ou mudança de fluxo, é obrigatório atualizar:
  1. `src/components/ContextualHelp.tsx` (**Ajuda Contextual por Tela** — botão `? Ajuda desta tela` presente em todas as rotas com funções e exemplo prático daquela rota específica);
  2. `MANUAL_DO_SISTEMA.md` e `src/app/ajuda/page.tsx`;
  3. Este `HANDOFF.md`.
- **Padrão UX/UI SaaS**: Todas as telas, dashboards, tabelas e fluxos devem seguir obrigatoriamente `UX_UI_SAAS_GUIDELINES.md`.
- **Padrão White-Label / Genérico**: Os manuais, guias e ajudas voltados ao usuário final devem usar linguagem **genérica** (ex.: *Empresa Modo Diarista*, *Empresa Modo Empreita*, *Obra Residencial*, *Encarregado*), **sem citar nomes reais de empresas ou clientes específicos**, e sempre incluir **pequenos exemplos práticos de uso**.

## Conferência Rápida no Ar (Pós-Deploy — 23/11/2026)
- **Status Geral:** **100% APROVADO (`PASS`)** em produção (`https://diaria-ai.fly.dev`) + suíte local `node scripts/run-tests.js` (**68/68 testes PASS**, multiplataforma Windows/Linux/macOS).
- **1. Governança `/config-geral`:** HTTP `200` para Daniel/Patrícia, HTTP `403` para não-admin; Feature Flags centralizadas sem duplicidade em `/setup`.
- **2. Tenant `Jhoston` (`DIÁRIAS`):** Caixinha unificada exibindo **`Gil`** limpo (`Recebido: R$ 800,00 | Comprovado: R$ 625,62 | Saldo: R$ 174,38`), Emissores PIX (`Patrícia`, `Joabson`, `Administração`), separação estrita Vales × Diárias (V26) validada.
- **3. Tenant `Intermack` (`EMPREITA`):** Isolamento estrito confirmado (`1` obra ativa: `OBRA RUA JANUÁRIO MIRAGLIA, 131/61`, `0` vazamento da Jhoston), `/setup` e `/diario-obra` validados (V20/V22).
- **4. WhatsApp & Webhook Pós-Restart:** Baileys **`CONNECTED`** (`5511988139833`, `17` grupos) e `POST /api/webhook/whatsapp` respondendo HTTP `200` saudável (`933ms`).
- **5. Saneamento de Base (23/11/2026):** Unificação definitiva de `PISCINA PORTO SEGURO`, `OBRA BAHIA (PORTO SEGURO)` e `GERAL` → obra única **`PORTO SEGURO`** (`PISCINA`, 56 lançamentos e 10 lotes reapontados) e ajuste da diária do **Lucas J.** para **`R$ 250,00`** propagado retroativamente em `20/11`, `21/11` e `22/11` (preservando dias de chuva).

## Últimas Ações (Ciclo Atual)
- **Fluxo de PIX de Cobertura de Reembolso / Acerto de Caixinha + Idempotência Admin (28/12/2026):**
  - **Correção de Dados no Supabase (Obra Gávea `OBR-02` — Peu R$ 505,00):** `#DES-001` (R$ 354,71 Combustível) atualizado de `Gil` para `Peu` (`CONFERIDA`); `#DES-002` (R$ 150,29 Material de obra) corrigido para `CONFERIDA`; removidos 2 registros duplicados em `field_time_cashbox_movements` causados por clique duplo em `Pagar`; inseridos 3 lançamentos auditáveis (`+505,00` PIX Patrícia, `−354,71` nota `#DES-001`, `−150,29` nota `#DES-002`), resultando em **Saldo = R$ 0,00** e `0` notas pendentes.
  - **Idempotência & Novo Endpoint `POST /api/gadap/admin`:** travas contra clique duplo em `PAGAR` e `CONFERIR_NOTA` (impede duplicar `SAIDA_ADIANTAMENTO` / `PRESTACAO_NOTA`), suporte a `EDITAR_SOLICITANTE`, consideração de `REEMBOLSO_DIFERENCA` como entrada (`+`), e novo handler `POST` (`MOVIMENTO_CAIXINHA`) com auditoria em `field_time_audit_log`.
  - **Extrato & UI (`/admin-ponto`):** adicionado `CashboxMovementDTO` e `movimentosCaixinha` em `FechamentoGetResponseDTO` / `/api/gadap/fechamento`; novo card **"Registrar PIX Enviado / Acertar Caixinha (Patrícia / Joabson)"** na aba `4. Lançar`; cards de caixinha em `3. Extratos → 4. Caixinha` com badges (`ZERADO` / `Troco em mãos` / `A reembolsar`), botão `+ Lançar PIX / Acertar` e tabela completa de movimentações; botão `Baixar / Conferir Nota` habilitado também para `PENDENTE` na aba `1. Fila` com bloqueio de clique duplo.
  - Documentação sincronizada em `ContextualHelp.tsx` e `src/app/ajuda/page.tsx`.
- **Central de Ajuda (`/ajuda`) + Busca Rápida (`Ctrl + K` Dark) + Ajuda Contextual (`?`):**
  - Criada [`src/app/ajuda/page.tsx`](src/app/ajuda/page.tsx) em tema escuro (`slate-950`/`slate-900`/`emerald-500`) com busca instantânea, filtros por categoria (`Campo (PWA)`, `Administração`, `Regras Financeiras`, `Atalhos & Segurança`), tabela de atalhos e matriz RBAC.
  - Removido redirect temporário de `/ajuda` em [`next.config.mjs`](next.config.mjs) e liberado `/ajuda` para `FIELD_LEADER` / `FIELD_WORKER` em [`src/middleware.ts`](src/middleware.ts) (conteúdo estático sem dados financeiros/PIX).
  - Evoluído [`src/components/GlobalCommandPalette.tsx`](src/components/GlobalCommandPalette.tsx) para tema escuro, navegação por teclado (`↑`/`↓` + `Enter` + `ESC`), evento `gadap:open-command-palette`, inclusão de `/ajuda` e abertura de ajuda contextual, além de isolamento estrito no `/campo` (`fieldSafe: true` apenas).
  - Evoluído [`src/components/ContextualHelp.tsx`](src/components/ContextualHelp.tsx) para tema escuro, abertura por tecla `?` (fora de campos editáveis) e evento `gadap:open-help`, entrada dedicada para `/ajuda`, `print:hidden` e botão **Central de Ajuda completa**.
  - Adicionados botões visíveis de `Ctrl + K` e `Ajuda` em `admin-ponto/page.tsx`, botão `?` no topo de `campo/page.tsx`, link `Central de Ajuda` em `Sidebar.tsx` e `MobileHeader.tsx`, e rota `/ajuda` incluída em `scripts/robo-smoke-test.mjs`.
- **Separação Estrita de Pedidos Exclusivos de Vales (0 Diárias) + Valor por Linha + Motor de Aprendizado por Remetente (V26)**:
  - **Causa Raiz Corrigida em [`src/lib/extracaoDiariasParser.ts`](src/lib/extracaoDiariasParser.ts)**: mensagens longas exclusivas de pedido de vale (ex.: `"Bom dia Patrícia 6 vale por favor."` seguido por 6 linhas de beneficiários) excediam o antigo limite `linhasNaoVazias.length <= 2` e acabavam gerando apontamentos de diária (`1.0` / `NORMAL`) indevidos e mantendo `"José baiano 50 reais"` como nome do trabalhador.
  - **Classificador Estrito & Parser de Valor por Linha ([`detectarMensagemExclusivaVales`](src/lib/extracaoDiariasParser.ts), [`parseLinhaBeneficiarioVale`](src/lib/extracaoDiariasParser.ts), [`extrairPedidoExclusivoVales`](src/lib/extracaoDiariasParser.ts), [`resolverNomeBeneficiarioVale`](src/lib/extracaoDiariasParser.ts))**:
    - Qualquer mensagem com indicação clara de pedido de vale (`"vale"`, `"vales"`, `"N vale por favor"`) e sem menção de presença/diária/trabalho é classificada **exclusivamente como solicitação de vales** (`apontamentos: []`, **0 diárias**), inclusive bloqueando alucinações da LLM em `reconciliarExtracaoComParserDeterministico` e impedindo a criação de `ponto_lote` fantasma em [`src/app/api/webhook/whatsapp/route.ts`](src/app/api/webhook/whatsapp/route.ts).
    - Extrai valor explícito por linha (`"José baiano 50 reais."` -> `Zé Baiano` = `R$ 50,00`), aplica fallback **`R$ 100,00`** quando omitido (`Mateus`, `Ian`, `Peu`, `Lucas. J.`, `Gil`) e canoniza os nomes (`Lucas. J.` -> `Lucas J.`, `José baiano` -> `Zé Baiano`, `Gil` -> `Gil`). Validado no caso real `"Bom dia Patrícia 6 vale por favor."` -> **6 vales (`5 × R$ 100,00 + 1 × R$ 50,00 = R$ 550,00`) e 0 diárias**.
  - **Integração com Motor de Aprendizado por Remetente (`sender_profiles` & `parser_learning_rules`)**:
    - Criados [`montarRegrasAprendizadoPedidoVales`](src/services/aprendizadoCampoService.ts) e [`registrarAprendizadoPedidoExclusivoVales`](src/services/aprendizadoCampoService.ts), acionados automaticamente em [`src/lib/gemini.ts`](src/lib/gemini.ts) e aplicados via few-shot (`gerarBlocoFewShotPrompt`) e exibição nos cards de perfil de [`src/components/MemoriaAprendizadoPanel.tsx`](src/components/MemoriaAprendizadoPanel.tsx) (`Lista só vales (0 diárias)` e `<nome> <valor> reais`).
    - Criada e aplicada no Supabase remoto (`HTTP 201`) a migração idempotente [`supabase/migration_v26_aprendizado_vales_exclusivos.sql`](supabase/migration_v26_aprendizado_vales_exclusivos.sql), registrando as regras estruturais e aliases no perfil do remetente `Gil` (`Jhoston`, isolado por `tenant_id`).
  - Documentação sincronizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e suíte automatizada ampliada em `tests/motor_aprendizado_campo.test.ts`.
- **Caixinha de Campo — Opções Padrão `Patrícia` & `Joabson` no Emissor PIX + Gestão de Novos Emissores no `/setup` da `Jhoston` (V25 — Fluxo de Vales Inalterado)**:
  - **Padrões Obrigatórios & Merge Multi-Tenant ([`src/lib/caixinhaPixRastreabilidade.ts`](src/lib/caixinhaPixRastreabilidade.ts))**: `EMISSORES_PIX_PADRAO` fixado com **`['Patrícia', 'Joabson']`** como opções iniciais/padrão obrigatórias (sempre primeiras e ativas), com helpers `normalizarListaEmissoresConfig`, `isEmissorPixPadrao` e `extrairEmissoresPixAtivos` mesclando os emissores adicionais cadastrados e ativos para o `tenant_id` ativo sem duplicidade.
  - **API & Persistência Isolada por `tenant_id` ([`src/app/api/caixa-campo/emissores/route.ts`](src/app/api/caixa-campo/emissores/route.ts) & [`src/app/api/caixa-campo/route.ts`](src/app/api/caixa-campo/route.ts))**: criado endpoint `GET`/`POST` persistindo `parametros_sistema.configuracoes.emissores_pix_caixinha` isolado por `tenant_id` (ações `adicionar`, `alternar` ativo/inativo e `remover`, protegendo `Patrícia` e `Joabson` como padrão). `GET /api/caixa-campo` lê `emissores_pix_caixinha` do tenant ativo e alimenta automaticamente o dropdown **"Emissor / Quem Enviou o PIX"** no `/caixinha`.
  - **Gestão no `/setup` Exclusiva do Contexto `Jhoston` ([`src/components/EmissoresPixCaixinhaSetup.tsx`](src/components/EmissoresPixCaixinhaSetup.tsx) & [`src/app/setup/page.tsx`](src/app/setup/page.tsx))**: adicionada a seção **Emissores de PIX da Caixinha de Campo** no `/setup` da `Jhoston` (sem afetar o `/setup` de subempreita da `Intermack` e mantendo 100% inalterado o fluxo de **vales** dos funcionários).
  - Documentação sincronizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e cobertura automatizada ampliada em `tests/caixinha_deduplicacao_menu.test.ts`.
- **Caixinha de Campo — Rastreabilidade de `emissor_pix`, `data_hora_envio` (`HH:MM`) & Fallback Inteligente de OCR para Comprovantes Cortados (V24)**:
  - **Banco de Dados & Migração Aplicada no Supabase ([`supabase/migration_v24_caixinha_emissor_pix_horario.sql`](supabase/migration_v24_caixinha_emissor_pix_horario.sql))**: adicionadas de forma idempotente as colunas `emissor_pix`, `data_hora_envio` (`TIMESTAMPTZ`), `origem_emissor` e `origem_data_hora` em `public.caixinha_movimentacoes` (HTTP `201` em `lzkwouvczhpcrudqkixs`), com backfill dos lançamentos existentes e índice `(tenant_id, data_hora_envio DESC)`.
  - **Motor Puro de Rastreabilidade & Fallback Inteligente ([`src/lib/caixinhaPixRastreabilidade.ts`](src/lib/caixinhaPixRastreabilidade.ts))**:
    - Normalização canônica de emissores (`Patrícia`, `Daniel`, `Joabson`, `Conta Empresa`) via `normalizarEmissorPix` e listagem por tenant via `listarEmissoresPixTenant`.
    - `aplicarFallbackOcrCaixinha`: extrai `emissor_pix` e `data_hora_envio` diretamente do comprovante (`OCR_COMPROVANTE`) quando visíveis; em **comprovantes cortados** (ex.: print Nubank sem pagador ou sem campo "Quando" completo), preenche automaticamente o `Emissor do PIX` com o remetente do WhatsApp (`INFERIDO_WHATSAPP`) ou operador (`INFERIDO_OPERADOR`) e o horário com o timestamp do WhatsApp (`INFERIDO_WHATSAPP`) ou relógio da barra superior do print (`CAPTURADO_TELA`), preservando o selo de origem para revisão rápida.
  - **Separação Portador × Emissor + Campo Hora (`HH:MM`) na UI ([`src/components/CaixaCampoPanel.tsx`](src/components/CaixaCampoPanel.tsx))**:
    - Formulário **"1. Novo Lançamento (PIX Enviado ou Nota Fiscal)"** separa explicitamente **Colaborador / Portador do Caixinha** (ex.: `Gil`, `Alex Dinho`) de **Emissor / Quem Enviou o PIX** (`Patrícia`, `Daniel`, `Joabson`, `Conta Empresa`, oculto automaticamente em `Nota / Despesa`) e adiciona campo **Hora (`HH:MM`)** junto à Data.
    - Banner de rastreabilidade OCR exibe a origem de Emissor e Horário (`OCR Comprovante` vs. `Inferido via WhatsApp` vs. `Horário da Tela (Print)`) com alerta de comprovante cortado antes de salvar.
    - **Extrato por Colaborador (Seção 2)** e **Copiar Zap** exibem claramente quem enviou cada PIX (`PIX de Patrícia`, `PIX de Joabson`, etc.), a data/hora completa no padrão **`dd/mm/aaaa às HH:mm`** (`formatarDataHoraBr`) e a obra/destino.
  - **APIs & Ingestão WhatsApp ([`src/app/api/caixa-campo/route.ts`](src/app/api/caixa-campo/route.ts), [`src/services/valesNlp.ts`](src/services/valesNlp.ts), [`src/app/api/webhook/whatsapp/route.ts`](src/app/api/webhook/whatsapp/route.ts))**:
    - Prompts Gemini Vision instruídos a nunca inventar pagador/horário quando a foto estiver cortada (retornando `null` + `horaBarraStatus` + `comprovanteCortado: true`).
    - Webhook WhatsApp propaga `pushName`, `senderNumber` e `messageTimestamp` ao OCR e ingere suprimentos PIX de caixinha com `emissor_pix`, `data_hora_envio`, `origem_emissor` e `origem_data_hora` isolados por `tenant_id` (`Jhoston` e `Intermack`).
  - Documentação sincronizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e cobertura automatizada ampliada em `tests/caixinha_deduplicacao_menu.test.ts`.
- **Centralização Única de Chaves de Liberação (Feature Flags) & Homologação em `/config-geral` (V23 — Remoção de Duplicidade no `/setup`)**:
  - **Ponto Único em [`src/app/config-geral/page.tsx`](src/app/config-geral/page.tsx) ("Configuração Geral (Jhoston & Intermack)" — Exclusivo Patrícia & Daniel • Hub Multi-Empresa)**:
    - Consolidado [`src/components/FeatureFlagsHomologacaoPanel.tsx`](src/components/FeatureFlagsHomologacaoPanel.tsx) diretamente no `/config-geral` com toggles independentes por empresa (`Jhoston` e `Intermack`) para todas as funcionalidades em fase de homologação ou implantação (`FF_RESUMO_DIARIO_19H`, `FF_EXTRATO_COLABORADOR_LINK` e futuras chaves do catálogo [`FEATURE_FLAGS_CATALOGO`](src/services/featureFlagsStorage.ts)), incluindo contadores de flags ativas por empresa, chips de fluxos controlados, metadados de auditoria (`atualizadoPor`/`atualizadoEm`) e disparo manual de teste do Resumo 19h isolado por empresa.
    - **Justificativa de Remoção de Código Funcional Antigo (Regra de Preservação)**: removidas as duas renderizações de `<FeatureFlagsHomologacaoPanel />` de [`src/app/setup/page.tsx`](src/app/setup/page.tsx) (branches `Intermack` e `Jhoston`) para eliminar a duplicidade de controle operacional e garantir que `/config-geral` seja a única fonte de verdade para liberação de recursos em homologação/implantação para Patrícia e Daniel.
  - **Segurança, Isolamento por `tenant_id` & Badges `EM HOMOLOGAÇÃO`**:
    - Endurecido [`src/app/api/feature-flags/route.ts`](src/app/api/feature-flags/route.ts): `POST` e `GET ?all=1` agora exigem `isDanielOuPatricia` (HTTP `403` para não-admins), enquanto `GET /api/feature-flags` (sem `all=1`) continua servindo apenas as flags do `activeTenant.id` para as telas operacionais.
    - Corrigida a resolução de tenant em [`src/app/api/cron/resumo-diario-19h/route.ts`](src/app/api/cron/resumo-diario-19h/route.ts) para aceitar `x-tenant-slug` (agendador `start-production.js` em `127.0.0.1`) e `body.tenantSlug` (teste pelo `/config-geral` por Daniel/Patrícia), mantendo bloqueio estrito HTTP `403` quando `FF_RESUMO_DIARIO_19H` estiver desligada no tenant.
    - Padronizados os badges visuais **`EM HOMOLOGAÇÃO`** nos fluxos ativos ([`src/app/bordero/page.tsx`](src/app/bordero/page.tsx), [`src/app/extrato/[token]/page.tsx`](src/app/extrato/%5Btoken%5D/page.tsx), [`src/app/whatsapp/page.tsx`](src/app/whatsapp/page.tsx) e [`src/services/resumoDiario19h.ts`](src/services/resumoDiario19h.ts)), permanecendo 100% ocultos e bloqueados quando a chave está desligada para o tenant.
    - Atualizada mensagem de bloqueio em [`src/app/api/extrato-colaborador/route.ts`](src/app/api/extrato-colaborador/route.ts) e sincronizada documentação em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e testes automatizados (`tests/v16_features_homologacao.test.ts` e `tests/diario_obra_empreiteiros.test.ts`).
- **Adaptação Condicional da Tela `/setup` para Subempreita na `Intermack` (V22 — `Jhoston` 100% preservada)**:
  - **Renderização Condicional Estrita por `tenant_id` em [`src/app/setup/page.tsx`](src/app/setup/page.tsx)**:
    - Quando o tenant ativo é **`Intermack`** (`EMPREITA`), carrega [`src/components/SetupIntermackPanel.tsx`](src/components/SetupIntermackPanel.tsx) estruturado nas 3 abas superiores:
      1. **`Empreiteiros / Encarregados`**: cadastro completo (`Nome *`, `Apelidos`, `Documento CPF/CNPJ`, `Especialidade / Etapa Padrão`, `WhatsApp / Celular` e `Chave PIX` opcional) persistido em `empreiteiros_diario` (com migração idempotente [`supabase/migration_v22_intermack_setup_subempreita.sql`](supabase/migration_v22_intermack_setup_subempreita.sql) aplicada no Supabase adicionando `chave_pix`).
      2. **`Funcionários / Equipe`**: cadastro vinculado ao **Empreiteiro / Encarregado** via dropdown (`Nome Oficial *`, `Empreiteiro / Encarregado *`, `Apelidos`, `Documento CPF/RG`, `Etapa / Especialidade`), sem exigir Chave PIX individual quando o pagamento ocorre via empreiteiro.
      3. **`Obras & Etapas`**: gestão das obras da `Intermack` (Alias p/ Fornecedor, CEP/Endereço, Complemento, Contato) e configuração direta de **Etapas por Obra** (`Demolição`, `Hidráulica`, `Gesso`, `Elétrica`, `Revestimentos`, `Acabamento` ou etapas personalizadas) via nova API [`src/app/api/diario-obra/etapas/route.ts`](src/app/api/diario-obra/etapas/route.ts) (`Intermack`-only), mesclada automaticamente em [`/api/diario-obra`](src/app/api/diario-obra/route.ts) para alimentar imediatamente os dropdowns e relatórios do `/diario-obra`.
    - Quando o tenant ativo é **`Jhoston`** (`DIARISTA`), preserva 100% do formulário original de diaristas (`Nome`, `Chave PIX obrigatória`, `Apelidos`, `Encarregado de Obra`, `Diária R$`).
    - *(Atualizado na V23)*: a seção **Governança de Homologação (Feature Flags por Empresa)** foi movida do rodapé do `/setup` e centralizada exclusivamente em `/config-geral`.
  - Documentação atualizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e cobertura automatizada ampliada em `tests/diario_obra_empreiteiros.test.ts`.
- **Padronização Canônica de Exibição do Gil (`Gil` limpo em toda a UI, Cards, Caixinha, Extratos, Borderôs e Tickets)**:
  - Criada função dedicada [`formatarNomeExibicaoTrabalhador`](src/lib/normalizarObra.ts) e ampliado [`normalizarNomeTrabalhadorCanonico`](src/lib/normalizarObra.ts) para normalizar qualquer variação/apelido (`Gil`, `GIL`, `Gilvan`, `Gilvan - Gil`, `Gil (Gilvan)`, `Gil335Revest`, `Gil + Gil335Revest`, `Gil / Gilvan / Gil335Revest` ou telefone/identificador bruto `24993212989`) sempre para o nome limpo **`Gil`** na camada de exibição, mantendo os apelidos e identificadores vinculados apenas para reconhecimento/agrupamento interno no banco e no parser.
  - Removida a badge concatenada `Unificado: Gil + Gilvan + Gil335Revest` no card de [`src/components/CaixaCampoPanel.tsx`](src/components/CaixaCampoPanel.tsx) e normalizados nomes/solicitantes em [`src/app/api/pendentes/route.ts`](src/app/api/pendentes/route.ts), [`src/app/api/vales/route.ts`](src/app/api/vales/route.ts), [`src/app/validacao/vales/page.tsx`](src/app/validacao/vales/page.tsx), [`src/app/api/bordero/route.ts`](src/app/api/bordero/route.ts), [`src/app/api/extrato-colaborador/route.ts`](src/app/api/extrato-colaborador/route.ts), [`src/app/api/relatorios/excel-v6/route.ts`](src/app/api/relatorios/excel-v6/route.ts) e [`src/services/ticketPonto.ts`](src/services/ticketPonto.ts).
  - Validado em testes automatizados (`tests/caixinha_deduplicacao_menu.test.ts`).
- **Auditoria & Deduplicação do Caixinha do Gil (V21) + Unificação do Menu (`Caixinha de Campo`)**:
  - **Diagnóstico da Dupla Contagem (`R$ 1.400,00` / `R$ 1.091,56` / `R$ 308,44`)**: na auditoria direta do banco remoto (`Jhoston`), verificou-se que `public.caixinha_movimentacoes` (SQL) continha **2 registros sintéticos consolidados** da migração V11 (`2026-11-13`: `Entradas PIX consolidadas = R$ 700,00` e `Saídas e notas comprovadas = R$ 546,94`, saldo `R$ 153,06`), enquanto `parametros_sistema.configuracoes.caixa_campo_movimentos` (JSONB) continha os **12 lançamentos reais itemizados** do Gil (`13/11`, `19/11` e `20/11`: 4 entradas PIX somando `R$ 700,00` e 8 notas/cupons somando `R$ 544,62`, saldo `R$ 155,38`). Como `/api/caixa-campo` mesclava SQL + JSONB comparando apenas descrição exata, somava os dois conjuntos (`700 + 700 = R$ 1.400,00`, `546,94 + 544,62 = R$ 1.091,56`, `153,06 + 155,38 = R$ 308,44`), enquanto os relatórios (`excel-v6` / `relatorio-quinzenal`) liam apenas SQL (`R$ 700,00` / `R$ 153,06`).
  - **Correção no Banco & Motor Anti-Sobreposição**:
    - Criada e aplicada no Supabase remoto a migração idempotente [`supabase/migration_v21_deduplicacao_caixinha_gil.sql`](supabase/migration_v21_deduplicacao_caixinha_gil.sql) (isolada ao `tenant_id` `Jhoston`, sem alterar `Intermack`): removeu os 2 registros sintéticos sobrepostos de `caixinha_movimentacoes` e migrou os **12 lançamentos reais itemizados** do Gil com seus UUIDs originais, convergindo **100% da aplicação** (tela `/caixinha`, `/api/caixa-campo`, Excel V6 e Relatório Quinzenal) para: **Entradas PIX = `R$ 700,00` | Notas = `R$ 544,62` | Troco em Mãos = `R$ 155,38`**.
    - Criado o motor puro [`src/lib/caixinhaDeduplicacao.ts`](src/lib/caixinhaDeduplicacao.ts) (`isLancamentoSinteticoConsolidado`, `deduplicarMovimentosCaixinha`, `consolidarContasCaixinha`) conectado em [`src/app/api/caixa-campo/route.ts`](src/app/api/caixa-campo/route.ts), suprimindo automaticamente qualquer roll-up sintético sempre que existirem lançamentos itemizados reais do mesmo encarregado.
  - **Unificação do Menu & Tela Única (`/caixinha`)**:
    - Consolidadas as duas entradas redundantes (`Caixinha de Campo (Unificado)` e `Caixa de Campo & Reembolsos`) em uma **única entrada `Caixinha de Campo`** apontando para `/caixinha` em [`Sidebar.tsx`](src/components/Sidebar.tsx), [`MobileHeader.tsx`](src/components/MobileHeader.tsx) e [`CommandPalette.tsx`](src/components/CommandPalette.tsx).
    - Extraído [`src/components/ReembolsosPanel.tsx`](src/components/ReembolsosPanel.tsx) e integrado diretamente dentro de [`src/app/caixinha/page.tsx`](src/app/caixinha/page.tsx) (com seletor `Visão Completa` / `Caixinha` / `Reembolsos` e KPIs sincronizados via `onDadosAtualizados`), preservando redirecionamento retrocompatível em [`src/app/reembolsos/page.tsx`](src/app/reembolsos/page.tsx) e atualizando o link do webhook WhatsApp para `/caixinha?secao=reembolsos`.
  - Documentação atualizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e cobertura automatizada em `tests/caixinha_deduplicacao_menu.test.ts`.
- **Refatoração do `/diario-obra` & Modelagem de Subempreita Exclusiva para `Intermack` (V20 — sem alterar fluxo direto da `Jhoston`)**:
  - **Ativação Condicional Estrita por `tenant_id` (`isSubempreitaHabilitada`)**: a modelagem de subempreita (**Empreiteiro / Encarregado** × **Funcionário** com apelidos, documento e etapa da obra) e os filtros/relatórios por encarregado ficam **habilitados exclusivamente no tenant `Intermack`** (`00000000-0000-0000-0000-000000000002`). No tenant **`Jhoston`** (`00000000-0000-0000-0000-000000000001`), a tela e as APIs não exibem nem exigem subempreita (inclusive `/api/diario-obra/equipes` bloqueia escritas com HTTP `403` na `Jhoston`), preservando integralmente o fluxo direto de operação.
  - **Modelagem & Persistência Multi-Tenant**: criada migração idempotente [`supabase/migration_v20_diario_obra_empreiteiros.sql`](supabase/migration_v20_diario_obra_empreiteiros.sql) (`empreiteiros_diario` + `funcionarios_empreiteiro` vinculados por `empreiteiro_id` e isolados com RLS por `tenant_id`), serviço [`src/services/diarioEquipesService.ts`](src/services/diarioEquipesService.ts) (com fallback automático seguro em `parametros_sistema.configuracoes.diario_equipes_v20`), API [`src/app/api/diario-obra/equipes/route.ts`](src/app/api/diario-obra/equipes/route.ts) e modal [`src/components/DiarioEquipesModal.tsx`](src/components/DiarioEquipesModal.tsx).
  - **Limpeza Visual Mobile & Seletores em Dropdown em [`src/app/diario-obra/page.tsx`](src/app/diario-obra/page.tsx)**:
    - Campo **Obra** substituído por `<select>` das obras ativas do `tenant_id` (com cadastro rápido inline `+ Nova obra`).
    - Separação definitiva entre **Condomínio / Acesso** (apenas `Acesso Normal`, `Restrição de Horário / Barulho`, `Aguardando Liberação de Portaria`, `Restrição de Elevador / Carga`) e **Ocorrência / Impedimento** (`Falta de Material do Cliente`, etc. — oculto por padrão e exibido apenas quando aplicável).
    - Na **`Intermack`**: dois dropdowns dedicados (**Empreiteiro / Encarregado** + **Funcionário** com busca por nome oficial, apelidos e CPF/RG + cadastro rápido), seletor de **Etapa / Serviço** compatível com as etapas cadastradas da obra em `/medicoes` (`Hidráulica`, `Gesso`, `Elétrica`, `Demolição`, `Revestimentos`, `Acabamento`, etc.) por equipe e/ou por funcionário.
  - **Relatórios Filtrados e Agrupados por Empreiteiro / Encarregado**: módulo puro [`src/lib/diarioObraRelatorio.ts`](src/lib/diarioObraRelatorio.ts) + [`src/lib/pdfDiario.ts`](src/lib/pdfDiario.ts) + [`src/app/api/diario-obra/route.ts`](src/app/api/diario-obra/route.ts) gerando WhatsApp individual/consolidado, PDF e exportação CSV por encarregado (exibindo etapa executada, funcionários com apelidos e documento).
  - Documentação atualizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e suíte automatizada em `tests/diario_obra_empreiteiros.test.ts`.
- **Relatório de Saúde do Sistema & Caça-Fantasmas (IA) — Fim do Loop Piscando, Último Laudo Estável, Cadência Configurável (`19:30` Padrão) & Histórico Auditável (`Jhoston` e `Intermack`)**:
  - **Causa Raiz do Piscado Eliminada**: `src/app/relatorios/page.tsx` passava callback inline `(info) => setResumoSaude(info)` para `SaudeSistemaPanel`, que estava no array de dependências de `useCallback`/`useEffect`, reiniciando a varredura infinitamente a cada atualização do score. Corrigido definitivamente nos dois pontos (`onScoreCarregadoRef` estável via `useRef` em [`src/components/SaudeSistemaPanel.tsx`](src/components/SaudeSistemaPanel.tsx) + referência estável `setResumoSaude` em [`src/app/relatorios/page.tsx`](src/app/relatorios/page.tsx)), separando `carregandoInicial` de `varrendo` (estado de execução exibido apenas durante clique explícito ou 1ª carga sem laudo).
  - **Exibição Imediata do Último Laudo Salvo & Histórico Auditável**: criado serviço multi-tenant [`src/services/saudeCadenciaService.ts`](src/services/saudeCadenciaService.ts) (persistido em `parametros_sistema.configuracoes.saude_sistema_v19` isolado por `tenant_id`) e extrator compartilhado [`src/services/saudeSnapshotRunner.ts`](src/services/saudeSnapshotRunner.ts). Ao abrir `/relatorios?aba=saude` ou `/auditoria`, `GET /api/auditoria` devolve imediatamente o último laudo salvo (data/hora BRT, origem `Manual` ou `Cadência`, quantidade de lançamentos/vales/lotes auditados, score e anomalias) junto ao painel recolhível **Histórico Auditável de Laudos** (visível mesmo sem manter a aba aberta).
  - **Cadência Ideal Configurável por Empresa + Cron Multi-Tenant**: padrão recomendado **`SOB_DEMANDA_19H30`** (execução manual a qualquer momento + 1x ao dia às `19:30` `America/Sao_Paulo`), com seletor direto na tela para alternar entre `Sob Demanda + 19:30 (Recomendado)`, `Apenas Manual`, `A cada 6h (07:00, 13:00, 19:00)` e `A cada 12h (07:30 e 19:30)` via `POST /api/auditoria` (`action: 'configurar-cadencia'` e `action: 'executar-varredura'`), exibindo última execução e próxima execução prevista. Criado endpoint [`src/app/api/cron/saude-sistema/route.ts`](src/app/api/cron/saude-sistema/route.ts) (`GET` status / `POST` disparo idempotente por slot para `Jhoston` e `Intermack`).
  - Documentação sincronizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e cobertura automatizada ampliada em `tests/saude_sistema_auditoria.test.ts`.
- **Credenciais Temporárias Supabase (Nota de Validade — Sem Segredos no Git)**:
  - Projeto Supabase ativo: `https://lzkwouvczhpcrudqkixs.supabase.co` (`ref: lzkwouvczhpcrudqkixs`).
  - O token temporário de gerenciamento Supabase (`sbp_***`, mantido exclusivamente fora do repositório Git conforme Regra de Segurança) **vale até o próximo domingo, 29/11/2026** (validade de 7 dias a partir de 22/11/2026).
- **Atualização da Diária Normal de Zé Baiano (`R$ 150,00 -> R$ 280,00`) — Migração V19 Executada no Banco (`Jhoston`)**:
  - Criada e aplicada no Supabase remoto a migração idempotente [`supabase/migration_v19_ze_baiano_diaria_280.sql`](supabase/migration_v19_ze_baiano_diaria_280.sql) com isolamento estrito por `tenant_id` (`Jhoston`):
    - Cadastro de `ZÉ BAIANO` em `funcionarios_obra` fixado em **`R$ 280,00`** (`valor_diaria`, `valor_diaria_obra` e `valor_diaria_piscina`).
    - Lançamentos de diária normal nos dias **`2026-11-20`** (`PORTO SEGURO`) e **`2026-11-21`** (`PISCINA PORTO SEGURO`, lote `18:12`) atualizados de `R$ 150,00` para **`R$ 280,00`**, preservando intactos os dias de chuva em `R$ 120,00` e o dia `2026-11-22` já em `R$ 280,00`.
    - Batimento confirmado no banco remoto: subtotal líquido de **Zé Baiano** passou de `R$ 960,00` para **`R$ 1.220,00`** (`R$ 1.320,00` diárias - `R$ 100,00` vale) e total consolidado do `/bordero` passou de `R$ 7.440,00` para **`R$ 7.700,00`**.
  - Atualizadas fixtures/testes de referência (`reconciliacaoDiariasV16.ts`, `reprocessamento_diarias_convergencia.test.ts`, `reprocessamento_vales_convergencia.test.ts`, `pos_quatro_fases_e2e.test.ts`, `pdfTestReportGenerator.ts`): lote `21/11 18:12` (`Piscina Porto Seguro`) atualizado de `R$ 2.070,00` para **`R$ 2.200,00`** (54 diárias = **`R$ 10.040,00`**).
- **Motor de Aprendizado Contínuo por Remetente/Ajudante de Campo (V18 — `Jhoston` e `Intermack`)**:
  - Criada e aplicada no Supabase remoto a migração idempotente [`supabase/migration_v18_motor_aprendizado_campo.sql`](supabase/migration_v18_motor_aprendizado_campo.sql) com as tabelas multi-tenant **`sender_profiles`** e **`parser_learning_rules`** (RLS + índices de deduplicação + seed inicial de aliases/assinaturas).
  - Criado o motor [`src/services/aprendizadoCampoService.ts`](src/services/aprendizadoCampoService.ts) (com fallback automático em `parametros_sistema` isolado por `tenant_id`): aplica aliases aprendidos antes da IA (`aplicarRegrasAprendidasTexto`), injeta hábitos/exemplos *few-shot* dinamicamente no prompt do Gemini (`gerarBlocoFewShotPrompt`), sugere obra padrão quando o remetente omite o canteiro (`sugerirObraPadraoSeOmitida`), grava automaticamente assinaturas estruturais quando a 2ª passagem complementar é acionada e aprende correções humanas (`de -> para`) feitas em `/api/validar`, `/api/vales` (`editar-vale`) e `/api/lancamentos/editar`.
  - Criada API multi-tenant [`src/app/api/aprendizado/route.ts`](src/app/api/aprendizado/route.ts) (`GET`/`POST`/`PATCH`/`DELETE`) e painel discreto recolhível [`src/components/MemoriaAprendizadoPanel.tsx`](src/components/MemoriaAprendizadoPanel.tsx) montado em `/validacoes` para visualizar, adicionar, ajustar ou excluir padrões e perfis de remetentes.
- **Pipeline de Extração WhatsApp em 2 Passagens + Auditoria de Contagem da Lista (7/7 Trabalhadores em Domingo 22/11)**:
  - **Passagem 1 — Sanitização Cirúrgica** ([`higienizarMensagemParaExtracao`](src/lib/extracaoDiariasParser.ts)): preserva o texto bruto original 100% intacto para auditoria (`ponto_lote.texto_original` / `"Ver Mensagem Original"`) e gera versão higienizada apenas para o parser/IA — removendo pontos finais de frase/nome (`seguro.`, `Gil.`, `Daniel.`), normalizando abreviações de iniciais (`Lucas. J` → `Lucas J`), limpando ruídos soltos e colapsando quebras de linha duplicadas, enquanto **protege intactos** todos os decimais e valores (`0.5`, `1.0`, `120.00`, `230.00`, `1.250,00`).
  - **Passagem 2 — Extração Estruturada + Checagem de Contagem** ([`auditarContagemListaExtracao`](src/lib/extracaoDiariasParser.ts), [`executarPipelineDuasPassagens`](src/lib/extracaoDiariasParser.ts) e [`src/lib/gemini.ts`](src/lib/gemini.ts)): envia o texto higienizado ao Gemini (`gemini-2.5-flash`, `maxOutputTokens: 4096`, isolamento `tenant_id` entre `Jhoston` e `Intermack`), compara os trabalhadores extraídos com a contagem de candidatos da lista e, caso haja divergência (ex.: `2/7`), dispara automaticamente uma **2ª passagem focada nos nomes faltantes** (`montarPromptSegundaPassagemFocada`) + reconciliador determinístico final, registrando todos os ajustes em log (`[EXTRACAO_2_PASSAGENS]`).
  - Resolvidos os aliases oficiais (`Gil` → `Gilvan - Gil`, `Mateus` → `Mateus`, `Lucas. J`/`Lucas J.` → `Lucas J.`, `Peu` → `Edmilson - Peu`, `Ian` → `Ian`, `José baiano` → `Zé Baiano`, `Wender 22`/`Weslen` → `Wender`, `Daniel` → `Daniel`), propagado `tenantId` em `src/app/api/nlp/route.ts`, preservados nomes oficiais em `src/app/api/webhook/whatsapp/route.ts` e lookup canônico de diárias em `src/app/api/pendentes/route.ts`.
  - Validado na suíte [`tests/extracao_diarias_domingo_pontos.test.ts`](tests/extracao_diarias_domingo_pontos.test.ts) com a mensagem real de `22/11` (7/7 trabalhadores, preservação de decimais e disparo automático da 2ª passagem focada).
- **Controles de Seleção Rápida & Pagar por Obra na Tela `/bordero`**:
  - Criado módulo puro tipado [`src/lib/borderoSelecao.ts`](src/lib/borderoSelecao.ts) (`desmarcarTodosGlobal`, `marcarTodosGlobal`, `alterarSelecaoFuncionario`, `extrairObrasComDiariasEmAberto`, `selecionarPagarPorObra`, `listarAvisosValesAbertosParaObra`) com 0 `any` e preservação de isolamento `tenant_id` em `/api/bordero` (`Jhoston` e `Intermack`).
  - **Desmarcar Todos / Marcar Todos (Global)** em [`src/app/bordero/page.tsx`](src/app/bordero/page.tsx): desmarca todos os lançamentos de todos os colaboradores de uma só vez, zerando o total selecionado exatamente para **`R$ 0,00`** (incluindo guarda em `calcularTotais` quando 0 pontos estão marcados para regimes fixos/semanalistas/mensalistas), e disponibiliza **Marcar Todos** para re-seleção rápida.
  - **Marcar Todos / Desmarcar (Por Funcionário)**: atalhos dentro do card de cada colaborador que atuam exclusivamente nos registros daquele colaborador, sem alterar os demais.
  - **Pagar por Obra**: seletor dinâmico com todas as obras presentes nas diárias em aberto; ao escolher uma obra, desmarca as demais e mantém marcadas **somente as diárias (`PONTO`) daquela obra**, exibindo aviso discreto (global e no card do colaborador) sempre que houver vales em aberto para conferência humana.
  - Documentação atualizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e suíte automatizada em `tests/bordero_selecao_obra.test.ts`.
- **Aba Relatório de Saúde do Sistema, Caça-Fantasmas & Auditoria IA (V18)**:
  - Evoluído o motor [`src/services/auditoriaEngine.ts`](src/services/auditoriaEngine.ts) com **Health Score (0–100)**, classificação de nível (`EXCELENTE`/`SAUDAVEL`/`ATENCAO`/`CRITICO`) e **6 Pilares de Saúde** (*Duplicidades*, *Caça-Fantasmas*, *Regras & Valores*, *Idempotência*, *Cadastro & PIX*, *Rastreabilidade WhatsApp*).
  - Adicionados novos detectores: `VALE_DUPLICADO` (preservando metadados mais completos), `FUNCIONARIO_DUPLICADO`, `SEM_CHAVE_IDEMPOTENCIA` (com ação 1-clique `PREENCHER_IDEMPOTENCIA`), `REGISTRO_FANTASMA` (datas anômalas vs `created_at`, datas futuras, valores zerados ativos, obra órfã/inativa, trabalhador sem cadastro ativo) e `LOTE_FANTASMA` (lotes WhatsApp ativos com 0 lançamentos vinculados).
  - Atualizada API [`src/app/api/auditoria/route.ts`](src/app/api/auditoria/route.ts) com isolamento estrito por `tenant_id`, ações `analisar-ia` (Gemini 2.5 Flash com diagnóstico executivo de saúde, duplicados e fantasmas), `aplicar-lote-seguro` (apenas `NORMALIZAR_NOME` + `PREENCHER_IDEMPOTENCIA`) e `PREENCHER_IDEMPOTENCIA` em 1 clique.
  - Criado componente reutilizável mobile-first [`src/components/SaudeSistemaPanel.tsx`](src/components/SaudeSistemaPanel.tsx) montado como **Aba "Saúde & IA"** (com badge dinâmico de Score e suporte a `?aba=saude`) dentro de [`/relatorios`](src/app/relatorios/page.tsx) e na rota dedicada [`/auditoria`](src/app/auditoria/page.tsx) (renomeada *"Saúde do Sistema (IA)"* na `Sidebar` e `MobileHeader`).
  - Documentação atualizada em `ContextualHelp.tsx`, `src/app/ajuda/page.tsx`, `MANUAL_DO_SISTEMA.md` e suíte de testes automatizados em `tests/saude_sistema_auditoria.test.ts`.
- **Exibição do Ponto de Corte de Validação com Data e Hora (`America/Sao_Paulo`)**:
  - Criado utilitário tipado [`src/lib/formatarDataCorte.ts`](src/lib/formatarDataCorte.ts) (`resolverDataHoraCorteValidacao`, `normalizarDataHoraCorteISO`, `formatarDataHoraCorteBR`) que prioriza `data_corte_validacao` / `data_hora_corte_rigido` (ex.: `2026-11-22T11:40:00-03:00` → **`22/11/2026 às 11:40`**) com fallback seguro `00:00` para registros legados contendo apenas data (`YYYY-MM-DD`).
  - Atualizados `GET /api/pendentes`, `POST /api/pendentes/corte` (persistindo `data_corte_validacao` + `data_hora_corte_rigido` por `tenant_id`), `POST /api/webhook/whatsapp` (comparando timestamp completo quando há horário explícito, liberando mensagens posteriores a `11:40` no dia do corte) e o badge na tela `/validacoes` (`Corte: até 22/11/2026 às 11:40` com `tabular-nums`).
- **Deduplicação de Vales (`31 -> 27 vales = R$ 2.700,00`), Idempotência Anti-Duplicidade & Dropdown "Solicitado por" (V17)**:
  - **Acerto ao Vivo no Banco Remoto (`supabase/migration_v17_deduplicacao_vales_idempotencia.sql`)**:
    - Removidos via *Soft Delete* auditado (`status = 'DESCARTADO'`) os **4 registros duplicados/excedentes** (R$ 400,00) do tenant **Jhoston** (`00000000-0000-0000-0000-000000000001`):
      1. `bb91fed5-25e6-4cd5-8d97-c3a1eaaedf9c` (`2026-03-30`, `Daniel`, Assistente IA — duplicata com data incorreta do vale de 21/11);
      2. `86690c22-d3cf-455d-b82a-0c613c3e3a9e` (`2026-03-30`, `Ian`, Assistente IA — duplicata com data incorreta do vale de 21/11);
      3. `0223d32b-26cc-4415-84c5-73e1b0eda0df` (`2026-03-31`, `Lucas.j.`, Assistente IA — duplicata com data incorreta do vale de 20/11);
      4. `901fa19a-1cd1-4735-bce0-dbcc16475637` (`2026-11-19`, `PEU`, excedente fora dos 5 vales auditados de 19/11 `[Mateus, Lucas J, Daniel, Ian, Gil]`).
    - Total consolidado validado diretamente no PostgreSQL: **exatamente 27 vales = R$ 2.700,00** (`17/11`: 6, `18/11`: 3, `19/11`: 5, `20/11`: 5, `21/11`: 3, `22/11`: 5; `Daniel` R$ 600, `Ian` R$ 600, `Mateus` R$ 600, `Gil` R$ 300, `Peu` R$ 300, `Lucas J` R$ 200, `Zé Baiano` R$ 100), todos com `chave_idempotencia` preenchida (`sem_chave = 0`).
  - **Idempotência Determinística (`src/lib/valeIdempotencia.ts` + Índice Único `idx_lancamentos_vale_idempotencia_janela`)**:
    - Chave determinística (`tenant_id + trabalhador_canônico + data_referencia + janela_solicitacao(15min) + hash SHA-256`) aplicada nos 3 pontos de gravação (`POST /api/vales`, `POST /api/webhook/whatsapp`, `POST /api/terminal/confirmar`), além de deduplicação defensiva preservando metadados mais completos em `GET /api/vales`.
  - **Melhoria de UX em `/validacao/vales` (`src/app/validacao/vales/page.tsx` + `src/app/api/vales/route.ts`)**:
    - Substituído o campo texto livre `"Solicitado por"` no card **"Nova Solicitação (Etapa 1 — Registrar Pedido)"** por um **dropdown (`<select>`) dinâmico filtrado pelo `tenant_id` ativo** (`Gilvan - Gil`, `Patrícia`, `Daniel`, `Joabson`, `Manoel` e colaboradores ativos do tenant), com **`Gilvan - Gil`** selecionado por padrão.
- **Otimização Completa de UX/UI para Celular em Pé (Mobile Portrait `360px–430px`)**:
  - **Barra de Navegação Inferior Nativa (`src/components/MobileBottomNav.tsx`)**: Nova barra fixa inferior (`lg:hidden`) com 5 atalhos ergonômicos adaptados ao tenant ativo (`Início`, `Diárias`/`Efetivo` com badge de pendências ao vivo, `Vales`/`Compras`, `PIX`/`Diário`, `Relatórios`), respeitando safe-area (`pb-safe`) e oculta em `/login` e `/extrato/*`.
  - **Correção Crítica do Borderô (`/bordero`) no Celular em Pé (`src/app/bordero/page.tsx`)**:
    - Corrigida a barra flutuante inferior **Total + Liquidar e Encerrar Semana** que antes usava `left-72` (empurrando o botão para fora da tela em celulares de 375px) → agora `fixed bottom-[60px] lg:bottom-0 left-0 lg:left-72 right-0` com layout empilhado full-width.
    - Substituída a tabela apertada de 8 colunas em telas pequenas por **Cards Empilhados Toque-Fácil (`md:hidden`)** com checkbox ampliado, obra/descrição legível, `tabular-nums`, lightbox de comprovante e botão editar — mantendo a tabela completa intacta no Desktop (`hidden md:block`).
    - Cabeçalho dos cards por colaborador, botões (`Recibo PIX`, `QR Code`, `Copiar PIX Copia e Cola`) e campo editável de `Chave PIX` (`w-full sm:w-64`) agora quebram e alinham sem estouro horizontal.
  - **Relatórios (`/relatorios`, `EspelhoPontoMensal`, `CalendarioValesCaixa`)**:
    - KPIs em grade compacta `2×2` no retrato (`grid-cols-2 lg:grid-cols-4`), seletor `Semanal / Quinzenal / Mensal` em grade 3 colunas full-width e **Cards Mobile (`md:hidden`)** no Relatório 1 (Borderô Consolidado) com acesso direto ao extrato dia a dia e disparo WhatsApp.
    - Banner orientativo `md:hidden` (*"← Deslize lateralmente ou gire o celular..."*) + `touch-scroll-x` nas matrizes de 31 dias (`EspelhoPontoMensal`) e 7 colunas (`CalendarioValesCaixa`).
  - **Home (`/`), Validações (`/validacao/diarias`, `/validacao/vales`, `ValidacaoTabsHeader`) e Shell Global**:
    - KPIs `2×2` compactos na Home, Hero flexível com `tabular-nums` e CTAs full-width em retrato.
    - Abas `Diárias / Vales PIX` em grade 2 colunas no retrato (`ValidacaoTabsHeader`), cards de validação com botões de fração (`1.0`, `½`, `0`) mais confortáveis ao toque e CTA `Aprovar Mensagem` full-width.
    - `MobileHeader` agora inclui `/conciliacao`, badge de empresa ativa, truncamento seguro em 360px e ocultação automática em `/login` e `/extrato/*` (também aplicado a `Sidebar` e `ContextualHelp`).
    - `ContextualHelp` reposicionado acima da barra inferior (`bottom-[74px]` e `bottom-44` no `/bordero`) evitando qualquer colisão visual; `viewport` atualizado (`userScalable: true, maximumScale: 5, viewportFit: 'cover'`) e padding mobile responsivo (`p-4 sm:p-6 lg:p-8`) unificado nas páginas auxiliares (`/setup`, `/compras`, `/whatsapp`, `/configuracoes`, `/mensageria`, `/auditoria`, `/ajuda`).
- **Suíte Self-Healing de Reprocessamento de Diárias (`54 lançamentos = R$ 9.780,00`), Melhorias Aplicadas & PDF de Homologação**:
  - **Motor & Suíte (`src/services/reconciliacaoDiariasV16.ts` + `tests/reprocessamento_diarias_convergencia.test.ts`)**: Converge em **6 tentativas** (ativando `IsolateTenantIdStrict` → `IncludeWeekendEveningBatches24x7` → `PreservePostQuitacaoNewCycle` → `NormalizeCanonicalAliasesAndSplitObras` → `EnforceRateioCapAndRainPricing`) até discrepância zero:
    - **Total Jhoston**: **54 lançamentos = R$ 9.780,00** (`47` da base até `21/11 16:39` = `R$ 7.710,00` + `7` de **Piscina Porto Seguro** `21/11 18:12` = `R$ 2.070,00`).
    - **Novo ciclo Quase Tudo (`21/11 16:39`)**: `Manoel` `1,0d = R$ 230,00` + `Wender` `1,0d = R$ 180,00` (`+R$ 410,00`), preservados sem zeramento retroativo pelo PIX anterior.
    - **Isolamento Multi-Tenant**: `2` registros da **Intermack** isolados sem vazamento; `1` duplicidade deduplicada via SHA-256; `1` excedente de rateio `> 1,0d` bloqueado.
  - **Melhorias de Processo Já Aplicadas**: (1) Hash determinístico SHA-256 de idempotência em diárias; (2) Guarda de pós-quitação por timestamp ISO completo; (3) Classificação explícita de Meio-Dia de Chuva (`0,5d = R$ 60,00`) no Excel V6 (`excel-v6/route.ts`) e no motor de diárias; (4) Teto diário `<= 1,0d` em rateios multi-obra; (5) Operação 24/7 sem trava de domingo.
  - **Resultado Final**: `npx tsc --noEmit` (**0 erros / 0 `any`**) | `npm test` (**11 suítes / 30 testes — 30 aprovados, 0 falhas**) | Relatório PDF atualizado em `docs/homologacao/relatorio-homologacao-diaria-ai-2026-11-22.pdf` (**Resumo Executivo, Scorecard, Tentativas Self-Healing Vales + Diárias, Cenários e Melhorias Aplicadas**).
- **Regra Operacional 24/7 (Zero Trava de Domingo / Dia da Semana)**: Removida a trava de domingo em `src/services/resumoDiario19h.ts` (`isJanelaResumoDiario19h` agora opera 24/7 de segunda a domingo, inclusive domingos e feriados, com deduplicação diária por obra em `src/app/api/cron/resumo-diario-19h/route.ts`), reforçado o prompt 24/7 em `src/lib/gemini.ts`, atualizado `MANUAL_DO_SISTEMA.md` e validado nos testes automatizados todos os 7 dias da semana (`Seg` a `Dom`).
- **Correção do Extrato Analítico em 5 Abas (`/relatorios` + `/api/relatorios/excel-v6` + `exportExcel.ts`)**:
  - **Diagnóstico da Causa Raiz**: Na tela `/relatorios`, os botões do card *Relatório 3 — Extrato Analítico* ainda chamavam a função legada `handleExportarAnaliticoXls()`, que invocava `exportarParaExcel(...)` gerando uma planilha de **1 aba só** (`extrato-analitico-*.xlsx`). Além disso, a Aba 5 (`Custo por Obra`) ainda não consolidava as despesas/notas do Caixinha por centro de custo e a Aba 2 não discriminava automaticamente `0,5d Obra X + 0,5d Obra Y` na observação.
  - **Correção Aplicada**: `handleExportarAnaliticoXls()` agora delega diretamente para `handleExportarExcel5AbasV6()` (`/api/relatorios/excel-v6`), garantindo que **todos** os botões de Extrato Analítico baixem as **5 abas oficiais** (`Resumo por Trabalhador`, `Detalhamento de Diárias`, `Controle de Vales`, `Caixinha de Campo`, `Custo por Obra`) com filtro estrito `tenant_id`, fórmulas `=SUM(...)`, e nova coluna `Despesas Caixinha (R$)` + `Custo Total Obra (R$)` (`=F{r}+H{r}`) na Aba 5.
- **Execução Remota no Supabase (`lzkwouvczhpcrudqkixs`) & Deduplicação Limpa**:
  - Executadas com sucesso (HTTP 201) as migrações idempotentes `migration_v11_obras_logistica_intermack.sql`, `migration_v15_reconciliacao_vales_ciclos.sql` e `migration_v16_feature_flags_homologacao.sql`, além da atualização canônica (`Gil`, `Peu`, `Lucas J`) em `trabalhador_aliases` e `caixinha_movimentacoes`.
  - Removidas via Soft Delete (`DESCARTADO`) duplicidades legadas detectadas em produção (`1` vale duplicado de Mateus em `21/11` e `2` pontos legados de Manoel/Wender em `21/11`), consolidando o banco remoto em **exatos 9 pontos = R$ 2.480,00 em 21/11**, corte rígido `2026-11-22T11:40:00-03:00`, **2 ciclos quitados (`QUITACAO_PIX_EXTERNO`)**, **R$ 5.000,00 em PIX avulsos** e **2 tenants com `feature_flags_homologacao`**.
- **Sprint V16 — Feature Flags de Homologação no `/setup` + Conciliação Bancária OFX/CSV + Resumo 19h `"OK"` + Portal `/extrato/[token]`**:
  - **Governança de Homologação (`src/services/featureFlagsStorage.ts` + `/api/feature-flags` + `FeatureFlagsHomologacaoPanel.tsx` em `/setup`)**: Controle independente por `tenant_id` (Jhoston e Intermack) para `FF_RESUMO_DIARIO_19H` e `FF_EXTRATO_COLABORADOR_LINK`, exibindo badge **`EM HOMOLOGAÇÃO`** quando ativas e ocultando/bloqueando 100% da UI e APIs quando desligadas.
  - **Feature 1 — Conciliação Bancária Automática OFX/CSV (ATIVA)**: Motor `src/services/conciliacaoBancaria.ts` + `POST /api/conciliacao/upload` + tela `/conciliacao` + link na `Sidebar.tsx`, suportando **C6 Bank, Itaú e Santander** com matching inteligente PIX (incluindo sinônimos canônicos como `Edmilson` → `Peu`, `Gilvan` → `Gil`, `Weslen` → `Wender`) e aprovação em 1 clique.
  - **Feature 2 — Resumo Diário 19h com Confirmação `"OK"` (`EM HOMOLOGAÇÃO`)**: `src/services/resumoDiario19h.ts` + `GET/POST /api/cron/resumo-diario-19h` + agendador em `start-production.js` + detector `"OK"` no webhook WhatsApp (`src/app/api/webhook/whatsapp/route.ts`), estritamente sob guarda de `FF_RESUMO_DIARIO_19H`.
  - **Feature 3 — Portal / Extrato Simplificado do Colaborador (`EM HOMOLOGAÇÃO`)**: Token assinado HMAC-SHA256 com expiração (`src/lib/extratoToken.ts`) + `GET/POST /api/extrato-colaborador` + página pública mobile-first `/extrato/[token]` + botão condicional no `/bordero`, estritamente sob guarda de `FF_EXTRATO_COLABORADOR_LINK`.
  - **Documentação & Testes**: Atualizados `ContextualHelp.tsx`, `MANUAL_DO_SISTEMA.md`, `src/app/ajuda/page.tsx` (white-label) e adicionada suíte `tests/v16_features_homologacao.test.ts` (**10 suítes / 28 testes — 28 aprovados, 0 falhas**).
- **Sprint V15 — Acerto BD (Corte Rígido `22/11 11:40`), Rastreabilidade Integral de Vales (27 = R$ 2.700,00), Novo Ciclo Manoel/Wender, Self-Healing & Relatório PDF de Homologação**:
  - **Migração SQL Idempotente (`supabase/migration_v15_reconciliacao_vales_ciclos.sql`) + Tipagem (`src/types/database.ts`)**:
    - Evolução não destrutiva de `lancamentos_financeiros` e `ciclos_financeiros` adicionando `data_hora_solicitacao`, `aprovado_por`, `data_hora_envio_efetivo`, `tipo_quitacao` (`QUITACAO_PIX_EXTERNO` | `LIQUIDACAO_BORDERO` | `PIX_AVULSO`), `ciclo_encerrado` e índice único `chave_idempotencia`.
    - **Corte Rígido**: Trava aplicada em `2026-11-22T11:40:00-03:00` (`data_hora_corte_rigido` em `parametros_sistema` + suporte nativo em `POST /api/pendentes/corte`).
    - **Isolamento de Ciclos Manoel & Wender (`QUITACAO_PIX_EXTERNO`)**: Saldos anteriores quitados em 21/11 (**Manoel** `R$ 1.150,00` / `5,0d`; **Wender** `R$ 1.275,00` / `8,5d`) isolados com `status = 'LIQUIDADO'` e `ciclo_encerrado = TRUE`.
    - **Novo Ciclo em Aberto Pós-21/11 (`R$ 2.480,00`) + PIX Avulsos**: Quase Tudo `21/11 16:39` (Manoel `R$ 230,00` + Wender `R$ 180,00` = `R$ 410,00`), Piscina Porto Seguro `21/11 18:12` (7 trabalhadores = `R$ 2.070,00`), e registro dos comprovantes PIX avulsos de 21/11 (**Zé Roberto** `R$ 3.000,00` e **Diego** `R$ 2.000,00`).
  - **Rastreabilidade Integral de Vales nas APIs, UI e Excel V6**:
    - Propagados os 4 campos mandatórios (`solicitado_por`, `data_hora_solicitacao`, `aprovado_por`, `data_hora_envio_efetivo`) com fallback gracioso em `src/app/api/vales/route.ts`, `src/app/api/webhook/whatsapp/route.ts`, `src/app/api/validar/route.ts`, `src/app/api/bordero/route.ts`, `src/app/api/relatorios/route.ts`, `src/app/api/relatorios/excel-v6/route.ts`, `src/app/api/liquidar/route.ts`, `src/app/validacao/vales/page.tsx` e `src/lib/exportExcel.ts` (Aba 3 `Controle de Vales` com fórmula `=SUM(J2:J28)`).
  - **Suíte Exaustiva Self-Healing & Relatório PDF de Homologação (`src/services/reconciliacaoValesV15.ts`, `tests/reprocessamento_vales_convergencia.test.ts`, `tests/reporters/pdfTestReportGenerator.ts`, `scripts/run-tests.js`)**:
    - Loop adaptativo Self-Healing reprocessando logs históricos do WhatsApp (20/11, 21/11 12:29, 21/11 12:37, domingo 22/11 08:35 `"5 vale por favor"`, Lote V15) convergindo em **4 iterações** (`ParseChainedRequests` → `ExpandMultiValeQuantity` → `WeekendSundayIngestion`) para **exatos 27 vales = R$ 2.700,00** (discrepância zero, nomes canônicos `Gil`, `Peu` e `Lucas J`).
    - Resultado `npm test`: **9 suítes / 23 testes — 23 aprovados, 0 falhas** | `npx tsc --noEmit`: **0 erros (0 `any`)** | Grafia proibida (`Jhonton`/`Joston`): **0 ocorrências**.
    - Relatório PDF gerado automaticamente: `docs/homologacao/relatorio-homologacao-diaria-ai-2026-11-22.pdf` (**Veredito: APROVADO PARA PRODUÇÃO**).
- **Ajuste de Nomes Canônicos (`Peu`, `Gil` e `Lucas J`)**: Definidos **`Peu`**, **`Gil`** e **`Lucas J`** como nomes de destaque oficiais em todas as telas, borderô, caixinha, relatórios, PDFs e Excel V6 — reconhecendo e unificando automaticamente todas as variações (`Edmilson`, `Edmilson - Peu`, `Peu (Edmilson)` → **`Peu`**; `Gil`, `Gilvan`, `Gilvan (Gil)`, `Gil (Gilvan)`, `Gilvan - Gil`, `Gil335Revest` → **`Gil`**; `Lucas J`, `Lucas.j.`, `Lucas. J.`, `Lucas J.`, `Lucas.J`, `Lucas - J` → **`Lucas J`**), inclusive normalizando aliases legados eventualmente já gravados no banco (`src/lib/normalizarObra.ts`, `src/services/valesNlp.ts`, `src/services/calculoDiarias.ts`, `src/services/tabelaPrecosStorage.ts`, `src/app/api/caixa-campo/route.ts`, `src/app/api/cron/relatorio-quinzenal/route.ts`, `src/app/api/relatorios/excel-v6/route.ts`, `src/app/api/vales/route.ts`, `src/app/api/webhook/whatsapp/route.ts`, `src/app/validacao/vales/page.tsx` e `supabase/migration_v11_arquitetura_completa.sql`).
- **Intermack — Cadastro Obrigatório de Entrega, Alias do Cliente p/ Fornecedores, Complemento/Obs. & Cópia por Categoria (`/setup` + `/compras`)**:
  - **Persistência Híbrida (`src/services/obrasLogisticaStorage.ts` + `supabase/migration_v11_obras_logistica_intermack.sql`)**: Metadados (`alias_fornecedor`, `cep_entrega`, `enderecoEntrega`, `complemento_entrega`, `contato_recebimento`) persistidos de forma imediata e isolada por `tenant_id` em `parametros_sistema.configuracoes.obras_logistica` + script SQL idempotente opcional para colunas em `obras_config`.
  - **Validação Estrita na Intermack (`src/app/api/obras/route.ts` + `src/app/setup/page.tsx`)**: Endereço de entrega completo (com preenchimento automático via ViaCEP) e **Alias (Nome do Cliente que identifica a obra junto aos fornecedores)** tornados obrigatórios na criação/edição de obras da Intermack, acompanhados de **Complemento / Observação de Entrega** e **Quem Recebe na Obra**; na Jhoston permanecem opcionais.
  - **Integração Automática em Pedidos de Compra (`src/services/pedidosComprasNlp.ts` + `src/app/api/compras/route.ts` + `src/app/api/webhook/whatsapp/route.ts` + `src/app/compras/page.tsx`)**: Corrigido filtro `.eq('ativo', true)` em `/api/compras`, cabeçalho completo do pedido injetando automaticamente Cliente/Fornecedor, Endereço/CEP, Complemento/Obs. e Recebimento, banner de preview/alerta de cadastro incompleto em `/compras` e botão **"Copiar só esta categoria"** (`formatarMensagemCategoriaWhatsApp`) em cada bloco de categoria.
- **V11 — Auditoria Completa Pós-4 Fases, Hardening Multi-Tenant & Suíte de Testes Automatizados (`npm test`)**:
  - **Auditoria de Grafia Oficial (`Jhoston`)**: Confirmadas **0 ocorrências** de `"Jhonton"` ou `"Joston"` em todas as telas UI (`src/app/**/*.tsx`) e componentes (`src/components/**`). As únicas referências existentes no repositório são fallbacks retrocompatíveis intencionais (`src/lib/tenant.ts`, `src/app/api/config-geral/route.ts` e `supabase/migration_v11_arquitetura_completa.sql`).
  - **Auditoria de Tipagem Estrita**: Confirmado **ZERO `any`** em 100% dos arquivos TypeScript criados ou modificados nas 4 fases e na suíte de testes.
  - **Hardening Multi-Tenant (`tenant_id`) em 5 Rotas Legadas Adicionais**: Durante a varredura das 38 rotas de `src/app/api/**`, foram fechadas brechas pré-existentes de isolamento e removidos `any` legados em:
    - `src/app/api/relatorios/espelho/enviar/route.ts` (`GET`: filtro `.eq('tenant_id', activeTenant.id)` em `encarregados_obras` e `funcionarios_obra`);
    - `src/app/api/obras/route.ts` (`PUT`/`DELETE` scoped por `tenant_id` + remoção de `Record<string, any>`);
    - `src/app/api/funcionarios/route.ts` (`PUT`/`DELETE` e transferência de lançamentos scoped por `tenant_id` + remoção de `any`);
    - `src/app/api/reembolsos/route.ts` (`GET`/`POST` usando `getActiveTenantFromRequest(req)` e `.eq('tenant_id', activeTenant.id)` em todas as mutações);
    - `src/app/api/obras/fotos/route.ts` (`GET`/`POST` usando `activeTenant.id` da sessão ativa em vez de `.limit(1)`).
  - **Suíte de Testes Automatizados (`tests/pos_quatro_fases_e2e.test.ts` + `scripts/run-tests.js` + `npm test`)**:
    - Executada com **6 suítes / 17 testes — 17 aprovados, 0 falhas** cobrindo: (1) Multi-Tenant, Grafia `Jhoston` & Isolamento `tenant_id`; (2) Vales em 2 Etapas, NLP Natural/Complementar (`R$ 100,00` padrão + valor explícito + legendas PIX informais + Omnichannel); (3) Rateio Multi-Obra `0,5 + 0,5` (`<= 1,0` permitido, `> 1,0` alertado), Dia de Chuva (`R$ 120,00`), Espelho PDF, PIX e Excel V6 5 abas com `=SUM(...)`; (4) Caixinha Unificado `Gilvan - Gil` e pré-implantação `13/11/2026` (`R$ 700,00 - R$ 546,94 = R$ 153,06` sem desconto automático); (5) Reinício pós-quitação `21/11` (Manoel `R$ 1.150,00` e Wender `R$ 1.275,00` quitados + novo ciclo `+R$ 2.480,00` somando Quase Tudo `16:39` e Piscina Porto Seguro `18:12`) e Regimes Especiais (Diego Mensalista `R$ 2.350,00/sem` e Zé Roberto Seg–Sáb `10d = R$ 2.000,00`); (6) Recibo Individual PIX A4 com SHA-256, Pedidos de Compras Intermack (`true`) vs Jhoston (`false`/standby) e Cron Quinzenal (2ª e última sexta `18:00` BRT) em PDF Paisagem Base64.
  - **Pendências Dependentes de Confirmação Humana / Externa**:
    1. **Ajuste fino da regra do Zé Roberto com Patrícia Grubel**: confirmar se feriados nacionais/municipais ou sábados sem expediente contam como dia útil no bloco `DIAS_UTEIS_SEG_SAB` (`R$ 2.000,00 / 10 dias`) ou se eventuais faltas abatem proporcionalmente `R$ 200,00/dia`.
    2. **Vinculação de grupos WhatsApp da Intermack (`/config-geral`)**: confirmar os JIDs reais dos grupos de obra da Intermack para ativar o recebimento automático de pedidos de compras em produção.
    3. **Sessão Baileys ativa no Render**: manter o WhatsApp emparelhado no Render para garantir disparo automático dos PDFs quinzenais (2ª e última sexta às 18:00 BRT) e envio opcional de recibos PIX via `/send-document`.
    4. **Segurança operacional**: revogar no painel do Supabase o Personal Access Token (`sbp_...`) fornecido temporariamente no chat para execução da migração SQL remota.
- **V11 — Fase 4 (Gerador Inteligente de Pedido de Compras & Auditoria Interna com IA — Prompts 8 e 9)**:
  - **Gerador Inteligente de Pedido de Compras por Grupo de Obra (`src/services/pedidosComprasNlp.ts` + `src/app/api/compras/route.ts` + `src/app/compras/page.tsx` + `src/app/api/webhook/whatsapp/route.ts`)**:
    - Controlado pelo flag `modulo_compras_ativo` na tabela `tenants` e em `TENANTS`: **ATIVO (`true`) na Intermack** e em **standby (`false`) na Jhoston** (exibindo tela de standby na Jhoston sem interferir no fluxo de diárias).
    - Detector `isMensagemPedidoCompra` + agrupamento por categoria via Gemini AI (`agruparItensCompraComGemini`, com fallback heurístico determinístico) + formatação WhatsApp pronta para copiar e colar (`formatarMensagemPedidoWhatsApp`) disparada para Patrícia Grubel (`5511978543369`) no webhook de grupos da Intermack e sob demanda em `/compras`.
  - **Auditoria Interna com Correção Assistida por IA (`src/services/auditoriaEngine.ts` + `src/app/api/auditoria/route.ts` + `src/app/auditoria/page.tsx`)**:
    - Cruzamento em tempo real **Banco (`lancamentos_financeiros`, `funcionarios_obra`) × Logs WhatsApp (`ponto_lote`)** estritamente isolado por `tenant_id`.
    - Detecção de 6 classes de anomalias (`SOMA_DIARIA_ACIMA_1`, `DUPLICIDADE_SUSPEITA`, `PRECO_FORA_REGRA`, `ALIAS_NAO_CANONICO`, `VALE_SEM_COMPROVANTE`, `SEM_CHAVE_PIX`), exibindo **Diff visual `Antes × Depois`** com aprovação em 1 clique (**Human-in-the-Loop**, sem `DELETE` destrutivo), **Simulador de Impacto Financeiro Pré-Fechamento** (`Atual × Δ × Projetado`) e **Diagnóstico Pericial IA** via Gemini.
  - **Navegação & Documentação**: Adicionados atalhos em `Sidebar.tsx`, `MobileHeader.tsx` e `CommandPalette.tsx` (respeitando `moduloComprasAtivo` e RBAC admin), além de atualizações em `ContextualHelp.tsx`, `MANUAL_DO_SISTEMA.md`, `src/app/ajuda/page.tsx` e este `HANDOFF.md`.
- **V11 — Fase 3 (Relatórios, Comprovantes & Automação Quinzenal — Prompts 5, 6 e 7)**:
  - **Extrato Analítico Excel em 5 Abas Inteligentes V6 (`src/lib/exportExcel.ts` + `src/app/api/relatorios/excel-v6/route.ts`)**:
    - Criada API isolada por `tenant_id` (`GET /api/relatorios/excel-v6`) e gerador `gerarWorkbookAnalitico5AbasV6` / `exportarExtratoAnalitico5AbasV6` produzindo 5 abas com fórmulas nativas `=SUM(...)` (`Resumo por Trabalhador`, `Detalhamento de Diárias`, `Controle de Vales`, `Caixinha de Campo` com fórmula líquida `Entradas - Saídas`, e `Custo por Obra`).
    - Classificação explícita de `CHUVA (R$ 120,00 fixo)`, `RATEIO ½+½`, `PISCINA` e `OBRA CIVIL`, preservando Caixinha em coluna própria sem desconto automático.
  - **Comprovante Detalhado Individual de Liquidação PIX (`src/lib/pdfReciboLiquidacao.ts` + `src/app/api/recibo-liquidacao/route.ts` + `src/app/bordero/page.tsx`)**:
    - Geração de PDF A4 Retrato com hash SHA-256 pericial, arquivamento automático no Cloudflare R2 (`uploadToR2`), atualização de `recibo_liquidacao_url` em `lancamentos_financeiros` e `recibo_r2_url` em `ciclos_financeiros`.
    - Modal no Borderô com botões **Baixar PDF**, **Abrir / Imprimir** e **Envio Opcional no WhatsApp** (explicitamente acionado pela administradora via `POST /api/recibo-liquidacao` `action: 'enviar-whatsapp'`, nunca automático).
  - **Envio Quinzenal Automático em PDF Paisagem Base64 (`src/lib/pdfFinanceiroQuinzenal.ts` + `src/services/agendadorQuinzenal.ts` + `src/app/api/cron/relatorio-quinzenal/route.ts` + `start-production.js` + `server-baileys.js`)**:
    - Adicionado endpoint nativo `POST /send-document` em `server-baileys.js` para disparo real de documentos PDF Base64 no WhatsApp.
    - Criada lógica pura de fuso `America/Sao_Paulo` (`obterSextasQuinzenaisDoMes`, `isJanelaDisparoQuinzenal`, `proximaDataDisparoQuinzenal`) programada para a **2ª e última sexta-feira do mês às 18:00 BRT**, acionada em `start-production.js` (com deduplicação diária em `parametros_sistema`).
    - Disparo sigiloso exclusivo para Daniel Lopes (`5511988139833`) e Patrícia Grubel (`5511978543369`) exibindo apenas saldos em aberto (`VALIDADO`), respeitando liquidação parcial seletiva e exibindo Caixinha em coluna informativa própria.
    - Integrados botão **Excel V6 (5 Abas)** e faixa **Agendamento Quinzenal Automático** com botão **Disparar PDF Quinzenal Agora** em `src/app/relatorios/page.tsx` (eliminados os últimos `any` legados da tela).
- **V11 — Fase 2 (Fluxo Operacional & NLP — Prompts 2, 3, 4, 11 e 12)**:
  - **Vales em 2 Etapas, OCR Gemini Vision & Abas Separadas (`/validacao/diarias` e `/validacao/vales`)**:
    - Criada API `src/app/api/vales/route.ts` com rastreabilidade dupla (`solicitado_por` → `pago_por`), comprovante PIX no Cloudflare R2, valor padrão `R$ 100,00` quando omitido, KPI de pendências de envio PIX e dropdowns de Trabalhador/Obra.
    - Criadas rotas `src/app/validacao/diarias/page.tsx`, `src/app/validacao/vales/page.tsx` e barra de abas `src/components/ValidacaoTabsHeader.tsx` com contador ao vivo de solicitações aguardando PIX.
  - **NLP de Vales Naturais/Complementares & Consistência Omnichannel (`src/services/valesNlp.ts`)**:
    - Contexto encadeado por grupo (`CONTEXTO_VALES_POR_GRUPO`) reconhecendo pedidos naturais e complementares (ex.: *"Uma vale pra o Mateus por favor."* seguido de *"Pra o Daniel e o Ian também por favor. Vale."*).
    - Pareamento automático de legendas informais de comprovantes PIX (*"Daniel vlw bahia"*, *"Ian vale bahia"*, *"Mateus vale bahia"*) no webhook (`src/app/api/webhook/whatsapp/route.ts`) e validação imediata de vales Omnichannel em `src/app/api/terminal/confirmar/route.ts`.
  - **Rateio Multi-Obra (`0,5 + 0,5`) no Espelho do Ponto e PIX**:
    - Corrigida sobrescrita de célula diária em `src/app/api/relatorios/espelho/route.ts`, acumulando `partes[]` com tipo `RATEIO`; renderização do badge `½+½` com tooltip de obras em `src/components/EspelhoPontoMensal.tsx` e legenda `R=Rateio 1/2+1/2` em `src/lib/pdfEspelho.ts`; descritivo PIX em `src/app/bordero/page.tsx` discriminando `0,5d Obra X + 0,5d Obra Y`.
  - **Baileys Alta Resolução, Liquidação PIX por Imagem (OCR) & Regimes Especiais (`src/services/regimesRemuneracao.ts`)**:
    - Atualizado `server-baileys.js` com `downloadMediaMessage` (alta resolução para OCR Gemini Vision), encaminhamento de `messageTimestamp` e captura de `imageMessage` enviados com `fromMe: true` (comprovantes PIX da Patrícia).
    - Criado `src/app/api/liquidar/ocr/route.ts` + botão **"Liquidar PIX (Foto OCR)"** em `src/app/bordero/page.tsx` com prévia Human-in-the-Loop antes de encerrar o ciclo.
    - Modelados em `src/services/regimesRemuneracao.ts` o **Mensalista diluído semanalmente** (Diego — `R$ 2.350,00/semana`) e a regra de **Dias Úteis Seg–Sáb = 1 diária** (Zé Roberto — `R$ 2.000,00 / 10 dias`).
- **V11 — Fase 1 (Fundação Arquitetural, Jhoston Oficial, Multi-Tenant, Reinício Pós-Quitação 21/11 & Caixinha Unificado — Prompts 1, 10 e 13)**:
  - **Grafia Oficial `Jhoston` com Retrocompatibilidade**: Substituída integralmente a grafia incorreta `Jhonton` por `Jhoston` (`Jhoston Construções e Revestimentos`) em 15 arquivos (`src/lib/tenant.ts`, `src/app/api/config-geral/route.ts`, `src/app/api/webhook/whatsapp/route.ts`, `Sidebar.tsx`, `MobileHeader.tsx`, `CommandPalette.tsx`, `OnboardingChecklist.tsx`, `config-geral/page.tsx`, `validacoes/page.tsx`, `setup/page.tsx`, `diario-obra/page.tsx`, `whatsapp/page.tsx` e `HANDOFF.md`), mantendo fallback retrocompatível (`normalizeTenantSlug`) para cookies/JSONs salvos com `'jhonton'`.
  - **Isolamento Multi-Tenant Estrito (`tenant_id`)**: Fechadas todas as brechas de `tenant_id` em rotas que usam `supabaseAdmin`: `src/app/api/relatorios/route.ts`, `src/app/api/webhook/whatsapp/route.ts`, `src/app/api/liquidar/route.ts`, `src/app/api/validar/route.ts`, `src/app/api/lancamentos/editar/route.ts`, `src/app/api/lancamentos/excluir/route.ts` e `src/lib/gemini.ts`, com eliminação de `any` em todos os arquivos alterados.
  - **Migração SQL Idempotente (`supabase/migration_v11_arquitetura_completa.sql`)**: Script 100% não destrutivo garantindo `tenants` (com `modulo_compras_ativo = true` para `intermack` e `false` para `jhoston`), `valor_diaria_obra` e `valor_diaria_piscina` em `funcionarios_obra`, valores `'MENSALISTA'` e `'DIAS_UTEIS_SEG_SAB'` em `regime_remuneracao_enum`, `trabalhador_aliases`, `caixinha_movimentacoes` (com `is_pre_implantacao` para 13/11/2026), `ciclos_financeiros` e colunas de ciclo/recibo/vales em 2 etapas em `lancamentos_financeiros`.
  - **Precificação Hierárquica, Separação de Obras & Reinício Pós-Quitação (21/11)**:
    - `src/services/calculoDiarias.ts`: corrigida ordem de precedência para aplicar Dia de Chuva (`R$ 120,00` fixo), tabela `trabalhador_obra_valores` e valor individual por tipologia (`funcionarios_obra`: Piscina vs Obra Civil) **antes** do fallback padrão de `obras_config` (`150.00`).
    - `src/lib/normalizarObra.ts`: preserva `PISCINA PORTO SEGURO` distinta de `PORTO SEGURO` e unifica aliases canônicos (`Gil`/`Gil335Revest` → `Gilvan - Gil`, `Weslen`/`Wender 22` → `Wender`, `Peu` → `Edmilson - Peu`, `José baiano` → `Zé Baiano`, `Daniel.` → `Daniel`, `Lucas. J.` → `Lucas J.`).
    - `src/app/api/webhook/whatsapp/route.ts` & `src/app/api/relatorios/route.ts`: barreira de duplicidade considera apenas lançamentos abertos (`PENDENTE` / `VALIDADO`), permitindo que quitações PIX anteriores (`LIQUIDADO`) encerrem somente o ciclo anterior e que novos apontamentos do mesmo dia — **Quase Tudo 21/11 16:39** (Manoel R$ 230 + Wender/Weslen R$ 180 = `+R$ 410,00`) e **Piscina Porto Seguro 21/11 18:12** (7 trabalhadores = `+R$ 2.070,00`) — abram novo ciclo em aberto (`+R$ 2.480,00`) sem colisão. Corrigido também `token_aprovacao` único por bloco de obra.
  - **Caixinha de Campo Unificado (`/caixinha`)**: Criada rota dedicada `src/app/caixinha/page.tsx` e evoluída `src/app/api/caixa-campo/route.ts` + `src/components/CaixaCampoPanel.tsx` para consolidar `Gil` e `Gil335Revest` em `Gilvan - Gil`, preservando os lançamentos pré-implantação de `13/11/2026` (Entradas PIX `R$ 700,00` | Saídas/Notas `R$ 546,94` | Troco em Mãos `R$ 153,06`), sem desconto automático na folha.
- **Arquitetura Multi-Empresa Real (Jhoston + Intermack) & Diário de Obra Expresso (`/diario-obra`)**:
  - **Camada Multi-Tenant (`src/lib/tenant.ts`)**: Suporte nativo a duas empresas isoladas por `tenant_id`:
    - **Jhoston** (`...0001`, Modo `DIARISTA`): fluxo completo de diárias, vales, borderô e PIX.
    - **Intermack** (`...0002`, Modo `EMPREITA`): acesso **exclusivo para Patrícia Grubel e Daniel Lopes**, focado em controle de efetivo do empreiteiro (**Dia Inteiro / Meio Dia**, sem `0 Falta` e sem valores em `R$`) e Diário de Obra.
  - **Seletor de Empresa na Sidebar (`src/components/Sidebar.tsx`)**: Alternância instantânea Jhoston ↔ Intermack visível apenas para Patrícia e Daniel, com identidade visual distinta (Esmeralda vs Índigo) e menu adaptado ao modo da empresa.
  - **Validações Adaptadas (`src/app/validacoes/page.tsx`)**: No modo Intermack, exibe apenas `Dia Inteiro` / `Meio Dia` e contabiliza em **Homens-Dia** (zero valores monetários).
  - **Módulo Diário de Obra (`/diario-obra` & `src/app/api/diario-obra/route.ts`)**: Registro rápido de Obra, Data, Ambiente (`Interno / Condomínio` na Intermack vs `Externo / Clima` na Jhoston), Empreiteiro, Efetivo Presente, upload de **2 a 3 fotos**, botão **"Refinar com IA"** (Gemini), **Relatório PDF Timbrado** + **Envio Direto de PDF (Base64) via WhatsApp** (`src/lib/pdfDiario.ts`).
  - **Configuração Geral Hub (`/config-geral` & `src/app/api/config-geral/route.ts`) & Vínculo Rápido em `/whatsapp`**: Exclusiva para Patrícia e Daniel; gerencia dados compartilhados e mapeia **1 conta WhatsApp → N grupos** (tanto pelo Hub quanto pelo modal rápido ao ativar monitoramento ou clicar em "Vincular Obra" em `/whatsapp`, criando a obra e salvando o roteamento em 1 clique).
  - **Propostas, Etapas & Medição com IA (`/medicoes` & `src/app/api/medicoes/route.ts`)**: Upload de proposta (PDF, imagem ou texto) com extração automática de etapas pelo Gemini + botão **"Estimar Avanço com IA"** cruzando Diários de Obra e Homens-Dia em linguagem simples (com ajuste manual Human-in-the-Loop).
  - **Restauração de Descartados (`GET/POST /api/pendentes/descartar`)**: Suporte a consulta de registros `DESCARTADO` e `modo: 'RESTAURAR'`.
- **Validação por Mensagem Enviada, Exclusão Auditada (Soft Delete) e Ponto de Corte Operacional**:
  - **Ponto de Corte (`POST /api/pendentes/corte`)**: Consolida todos os lotes (`ponto_lote`) e lançamentos (`lancamentos_financeiros`) pendentes até o final do dia anterior como `VALIDADO` e persiste `data_corte_operacional` em `parametros_sistema`.
  - **Proteção no Webhook (`src/app/api/webhook/whatsapp/route.ts`)**: Mensagens com timestamp anterior ou igual à `data_corte_operacional` são ignoradas automaticamente; barreira de duplicidade ignora registros `DESCARTADO` e `LIQUIDADO`.
  - **Agrupamento por Mensagem (`GET /api/pendentes` & `src/app/validacoes/page.tsx`)**: A fila de validações foi evoluída de lista única para **cards independentes por mensagem enviada**, exibindo badge de horário exato (ex.: `06:37`, `08:40`), obra, remetente, visualizador expansível do texto original do WhatsApp e aprovação individual por mensagem.
  - **Exclusão Auditada (`POST /api/pendentes/descartar`)**: Suporte a exclusão de registro individual (`modo: 'ITEM'`) ou da mensagem inteira (`modo: 'LOTE'`) via Soft Delete (`DESCARTADO`), descartando automaticamente o lote caso todos os seus itens sejam removidos.
  - **Documentação Atualizada**: `ContextualHelp.tsx`, `MANUAL_DO_SISTEMA.md`, `src/app/ajuda/page.tsx` e este `HANDOFF.md`.
- **Central de Mensageria & Solicitação de Features/Relatórios (`/mensageria`)**:
  - Restrição de Acesso Exclusivo: Disponível neste primeiro momento apenas para **Patrícia Grubel** e **Daniel Lopes** (oculto no menu lateral e com guarda de tela contra outros usuários).
  - Implementado chat interativo no frontend (`src/app/mensageria/page.tsx`) com a IA Gemini (`gemini-3.5-flash-lite`).
  - A IA atua como arquiteto de software, alinhando necessidades com Patrícia Grubel e gerando automaticamente um **Prompt Técnico para a IDE**.
  - O prompt conta com botão de cópia de 1 clique (`Copiar Prompt para a IDE`).
  - Alerta automático enviado para o WhatsApp de Daniel Lopes (`5511988139833`) com o resumo e link da solicitação.
  - Implementada a ação de **"Fechar Pedido"** para Daniel Lopes concluir e arquivar as demandas entregues.
  - Armazenamento resiliente e persistente implementado em `src/services/mensageriaStorage.ts` via chaves de metadados no Supabase.
- **Rastreabilidade e Carimbo Pericial de Apontamentos (TimeStamp & SHA-256)**:
  - Captura do telefone remetente, ID do grupo do WhatsApp e carimbo temporal oficial de Brasília com hash SHA-256 na criação de cada lote em `src/app/api/webhook/whatsapp/route.ts`.
  - Exibição do remetente e data/hora do disparo na tela de Validações Pendentes (`src/app/validacoes/page.tsx`).
- **Ticket de Marcação de Ponto sem Valores para Grupos de WhatsApp**:
  - Geração de ticket de ponto (`src/services/ticketPonto.ts`) sem exibição de valores em R$, com carimbo pericial e hash SHA-256, disparado de volta para o grupo de campo após aprovação de Patrícia.
- **Sistema de Múltiplos Apelidos de Obras e Funcionários**:
  - Interface de cadastro e gestão de apelidos na tela de Setup (`/setup`).
  - Injeção dinâmica de apelidos nas diretrizes do modelo de NLP Gemini (`src/lib/gemini.ts`), garantindo reconhecimento instantâneo de gírias e apelidos usuais de canteiro.
  - Confirmação de segurança da obra na tela de validação.
- **Fechamento Quinzenal com Rotina de Sexta-feira**:
  - Adicionado badge "Quinzenal" na navegação e ajustada a semântica do borderô para pagamento quinzenal com fechamento e conferência operacional semanal.
- **Atualização de Modelos Gemini**:
  - Migração de modelos descontinuados para o modelo ativo e rápido `gemini-3.5-flash-lite`.
- **Documentação & Navegação**:
  - Atualizados `Sidebar.tsx`, `MANUAL_DO_SISTEMA.md`, tela interativa `/ajuda` e este `HANDOFF.md`.


### Evolução Intermack (`/setup`) — Replicação de Empreiteiro na Equipe de Campo (23/11/2026)
- **Contexto exclusivo `Intermack` (`EMPREITA`)**: Em obras de subempreita, é comum o próprio empreiteiro/encarregado (ex.: Edson — Gesso) também atuar fisicamente na obra junto com sua equipe.
- **Implementação em `src/components/SetupIntermackPanel.tsx`**:
  - Checkbox **`Também atua na obra`** (marcado por padrão) no formulário *Novo Empreiteiro / Encarregado*: ao salvar o novo empreiteiro, o sistema replica automaticamente o cadastro em **Funcionários / Equipe** vinculado a ele mesmo (`empreiteiroId`), herdando nome, apelidos, documento e etapa padrão.
  - Botão em 1 clique **`+ Incluir na Equipe`** nos cards de empreiteiros já cadastrados (substituído pelo selo verde **`✓ Atua na Obra`** quando já estiver na equipe, evitando duplicidades).
- **Documentação atualizada (white-label)**: `src/components/ContextualHelp.tsx`, `MANUAL_DO_SISTEMA.md` e `src/app/ajuda/page.tsx`.
- **Isolamento**: 100% restrito ao painel `SetupIntermackPanel.tsx` (`Intermack`), sem qualquer impacto no fluxo da `Jhoston`.


### App de Campo Instalável (PWA `/ponto`) — Em Homologação (23/11/2026)
- **Feature Flag (`FF_PWA_PONTO_CAMPO`)**: Adicionada em `src/services/featureFlagsStorage.ts` com status `EM HOMOLOGAÇÃO` (desligada por padrão; ativação exclusiva em `/config-geral` por `tenant_id`).
- **PWA Isolado (`public/manifest-ponto.json`, `src/app/ponto/layout.tsx`, `src/app/ponto/page.tsx`)**:
  - Layout 100% mobile sem sidebar/menu administrativo (`middleware.ts`, `Sidebar.tsx`, `MobileHeader.tsx`, `MobileBottomNav.tsx` atualizados para rota pública isolada `/ponto`).
  - **Login por PIN (4 dígitos)** com sessão assinada HMAC-SHA256 de 30 dias (`diaria_ponto_campo`).
  - **Perfil inicial Jhoston (`src/lib/pontoCampo.ts`)**: Encarregado **Diego** (`PIN: 1234`) vinculado exclusivamente às obras **`Jabaquara - Paraty/RJ`** e **`Quase Tudo Diego - Paraty/RJ`**.
  - **Aba 1 — Marcar Ponto**: Obra + Data + Checkboxes de colaboradores da Jhoston (zero valores em R$) + Tipo de Diária (`1.0`, `0.5`, `Chuva`, `Viagem`, `Parado`), com fila offline automática (`localStorage`) e gravação em `ponto_lote` (`status = 'PENDENTE'`) para aprovação Human-in-the-Loop da Patrícia.
  - **Aba 2 — Relatório Semanal (3 Fotos até Quinta-feira)**: Upload de até 3 fotos + relato do andamento gravado em `diarios_obra` (R2 + fallback seguro) e indicador visual de prazo semanal até quinta-feira por obra.
- **APIs criadas**: `/api/ponto-campo/auth`, `/api/ponto-campo/ponto`, `/api/ponto-campo/relatorio`.
- **Documentação atualizada**: `src/components/ContextualHelp.tsx` (`/ponto`) e `HANDOFF.md`.
- **Biometria Nativa WebAuthn (Digital / Face ID)** (`/api/ponto-campo/biometria` + `/ponto`): Após o primeiro login com PIN, o encarregado pode ativar a biometria do próprio celular (Android / iPhone) em 1 toque e passar a entrar com Digital ou Face ID nas próximas sessões (mantendo o PIN como fallback).
- **Ajuste de Regime — Beto (José Roberto) (`Jhoston`)**: Atualizado no Supabase (`funcionarios_obra`) para `regime_remuneracao = 'DIARISTA'` e `regra_dias_uteis_seg_sab = false`, passando a receber a diária cadastrada conforme o ponto anotado pelo encarregado (Diego).
- **Fix `/api/ponto-campo/auth`**: Corrigida a coluna de consulta em `funcionarios_obra` para `nome_trabalhador`.
- **Reajuste Chuva & Viagem para R$ 150,00 a partir de 18/11/2026 (`Jhoston`)**:
  - Atualizado `parametros_sistema.configuracoes` (`dia_chuva_padrao = 150`, `dia_viagem_padrao = 150`, `vigencia_chuva_viagem_150 = '2026-11-18'`).
  - Recalculados retroativamente no Supabase (`lancamentos_financeiros`) os lançamentos em aberto de Chuva/Viagem com `data_referencia >= '2026-11-18'` (14 registros de `18/11` e `19/11`: de `R$ 120,00` para `R$ 150,00`).
- **Ciclo de 3 Estados nas Feature Flags (`/config-geral`)**: Cada flag agora alterna por empresa entre **`OFF`** (cinza) → **`EM HOMOLOGAÇÃO`** (amarelo, exibe selo *EM HOMOLOGAÇÃO*) → **`100% ATIVO`** (verde, produção oficial sem o selo de homologação).
- **Ajustes UX & Rateio IA no `/ponto`**: Termo alterado de *Encarregado* para ***Responsável***, pré-marcação automática do próprio responsável (ex.: **Diego**) na lista de equipe e rateio automático `0.5 / 0.5` (`1/N` obras) quando o mesmo colaborador for marcado em mais de uma obra no mesmo dia.
- **PIN Dinâmico por Fase (`0000` / `1234`) & Envio de Convite pelo Sistema (`/config-geral`)**:
  - Em **`EM HOMOLOGAÇÃO`**, o PIN do PWA `/ponto` é automaticamente **`0000`**; ao promover para **`100% ATIVO`**, volta automaticamente para **`1234`** (PIN oficial).
  - Adicionado em `/config-geral` (card `FF_PWA_PONTO_CAMPO`) o disparador **Enviar Link + PIN** com dropdown de contatos ou campo editável de WhatsApp/e-mail (`/api/ponto-campo/convite`), enviando o link `/ponto`, o PIN vigente e as regras básicas via WhatsApp (Baileys) e copiando o texto para a área de transferência.


### Chaves de Ambiente & Integrações — Somente Leitura (`/config-geral`, 24/11/2026)
- **Backend Protegido (`src/app/api/config-geral/chaves-ambiente/route.ts` + `src/lib/chavesAmbiente.ts`)**:
  - Verificação estrita de sessão Super Admin (`isDanielOuPatricia` via cookie `diaria_user`), retornando **HTTP 403** para qualquer outro perfil.
  - Bloqueio explícito de escrita (**HTTP 405** + header `Allow: GET`) para `POST`, `PUT`, `PATCH` e `DELETE`.
  - Lista estruturada de variáveis críticas (`RENDER_APP_URL`, `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_R2_*`) + resumo da tabela `baileys_session_state` (`session_id`, `total_chaves`, `updated_at`).
  - Segredos mascarados por padrão (`prefixo••••••••sufixo`); valor completo só é retornado ao Super Admin quando `?revelar=1` é solicitado explicitamente para exibição/cópia rápida.
- **UI Somente Leitura (`src/components/ChavesAmbienteReadOnlyPanel.tsx`)**:
  - Montada exclusivamente em `/config-geral` (ausente em `/setup`), com selo **`SOMENTE LEITURA · SUPER ADMIN`**, inputs `readOnly`/`disabled`, toggle local Mostrar/Ocultar e botão Copiar.
- **Testes**: Adicionada suíte `tests/chaves_ambiente_readonly.test.ts` validando mascaramento, bloqueio `403`, bloqueio `405`, renderização somente leitura em `/config-geral` e ausência em `/setup`.


### Persistência Contínua Baileys no Supabase (V27), Farol WhatsApp & Wake Render (24/11/2026)
- **Migration V27 (`supabase/migrations/migration_v27_baileys_session_state.sql`)**: Tabela `public.baileys_session_state` criada e aplicada diretamente no Supabase (`session_id`, `key_name`, `data jsonb`, `updated_at`), com RLS ativo restrito exclusivamente ao `service_role`.
- **Script de Migração Fly.io -> Supabase (`scripts/migrar-sessao-fly-para-supabase.js`)**: Verifica diretórios de sessão no Fly.io via `flyctl`, faz download temporário (ignorado no `.gitignore`) e upsert em lotes no Supabase; executado em 24/11/2026 (máquina Fly.io já suspensa — fallback seguro ativo).
- **Adapter Contínuo (`src/lib/baileysSupabaseAuth.ts` + `lib/baileys-supabase-auth.js` + `server-baileys.js`)**: `useSupabaseAuthState` com cache em memória e batch upsert debounced; toda renovação futura de `creds` e `keys` do Baileys é gravada automaticamente no Supabase (eliminando dependência de disco efêmero no Render).
- **Wake, Status & Farol WhatsApp**:
  - `POST /api/whatsapp/wake` (com trava de 3 minutos para concluir uploads/IA antes de hibernar) e `GET /api/whatsapp/status`.
  - Componente `src/components/FarolWhatsApp.tsx` no menu lateral (`🔴 Vermelho` com auto-wake -> `🟡 Amarelo` sincronizando -> `🟢 Verde` conectado + botão manual `Sincronizar`).
- **GitHub Action (`.github/workflows/wake-render-sync.yml`)**: Agendamentos UTC equivalentes a `09:00`, `09:05`, `12:00`, `12:05`, `19:00` e `19:05` BRT (`0 12 * * *`, `5 12 * * *`, `0 15 * * *`, `5 15 * * *`, `0 22 * * *`, `5 22 * * *` + `workflow_dispatch`) chamando `POST ${RENDER_APP_URL}/api/whatsapp/wake`.


### Auditoria ("Bate") de Diárias Jhoston — 16/11/2026 a 23/11/2026 (24/11/2026)
- **Confronto direto no Supabase (`lancamentos_financeiros`, `tipo_lancamento = 'PONTO'`, ativos `status <> 'DESCARTADO'`, `tenant_id = Jhoston`)**:
  - **Total Esperado:** `70` diárias (`56` Piscina Porto Seguro + `14` outras frentes).
  - **Total Ativo no Banco:** `70` diárias → **`70 OK` · `0 FALTANDO` · `0 DUPLICADOS ATIVOS`** (9 registros históricos anteriores constam corretamente como `DESCARTADO`).
  - **Piscina Porto Seguro (8 dias: 16/11 a 23/11 × 7 pessoas — Gil, Mateus, Lucas J., Peu, Ian, Zé Baiano, Daniel):** `56/56 OK`.
  - **Outras frentes (`Porto Imperial` = `Obra Mauro`, `Quase Tudo`, `Casa do Joabson`):** `14/14 OK` (incluindo `Manoel` `0.5` Quase Tudo + `0.5` Casa do Joabson em `19/11`, `Manoel` + `Wender` em `21/11`, e `Manoel` Casa do Joabson + `Wender` Quase Tudo em `23/11` — este último em `PENDENTE` aguardando validação humana).
- **Validação de testes**: `node scripts/run-tests.js` (**68/68 aprovados**) e `npm run build` (**0 erros**).


### Conferência Rápida no Ar — Pós-Deploy Render (`https://diaria-ai.onrender.com`, 24/11/2026)
- **1. Governança & Chaves Somente Leitura (`/config-geral`)**: **PASS**
  - `GET /api/config-geral/chaves-ambiente`: `403` para não-Super Admin, `405` em `POST`, `200` (`somenteLeitura: true`) para Super Admin.
  - 6/9 variáveis ativas no Render (`RENDER_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`); pendentes de preencher no painel Render: `CRON_SECRET`, `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_BUCKET_NAME`.
  - `GET /api/feature-flags?all=1`: `200` Super Admin / `403` não-admin; 3 flags com ciclo de 3 estados ativas.
- **2. Tenant `Jhoston` (`DIÁRIAS`)**: **PASS**
  - `GET /api/obras`: 4 obras canônicas ativas (`CASA DO JOABSON`, `PORTO IMPERIAL`, `PORTO SEGURO`, `QUASE TUDO`).
  - `GET /api/reembolsos`: `200` (`success: true`); 70/70 diárias (`16/11` a `23/11`) 100% validadas e espelhadas no Supabase.
- **3. Tenant `Intermack` (`EMPREITA`)**: **PASS**
  - `GET /api/diario-obra`: `200` (`tenant: "intermack"`, `subempreitaAtiva: true`, `obras: 1`), isolamento multi-tenant intacto.
- **4. Farol, Wake & Sessão Baileys no Render**: **PASS (Aguardando 1º pareamento no Render)**
  - `GET /api/whatsapp/status`: `200` (`farol: "VERMELHO"`, `status: "DISCONNECTED"`).
  - `POST /api/whatsapp/wake`: `200` (`status: "CONNECTING"`, trava de hibernação de 3 minutos aplicada).
  - `baileys_session_state`: `0` chaves (Fly.io já estava suspenso); após o 1º pareamento em `/whatsapp` no Render, o adapter `useSupabaseAuthState` gravará todas as chaves continuamente no Supabase.


### Dupla Alçada (>24h) com PIN Efêmero de 3 Minutos — Edição & Exclusão (`/relatorios` + `/chaves-autorizacao`, 24/11/2026)
- **Motor de Dupla Alçada (`src/lib/duplaAlcada.ts` + `GET /api/dupla-alcada/pin`)**:
  - Gera PIN individual de 6 dígitos (HMAC-SHA256) com validade de **3 minutos** exclusivo para cada administrador (`Patrícia` e `Daniel`), bloqueando outros perfis com HTTP `403`.
  - Lançamentos com **até 24h** podem ser editados ou excluídos normalmente; **após 24h**, `/api/lancamentos/editar` e `/api/lancamentos/excluir` exigem simultaneamente `pinPatricia` + `pinDaniel` válidos na janela de 3 minutos (retornando HTTP `403` com `exigeDuplaAlcada: true` caso contrário).
- **Tela Separada de PIN (`/chaves-autorizacao`)**: Exibe apenas o PIN do administrador logado com contador regressivo ao vivo (`03:00` → `00:00`), barra de validade e botão **Copiar Meu PIN**.
- **Modal de Extrato Individual (`/relatorios`)**: Adicionado botão **`Editar`** ao lado de **`Excluir`** com painel inline de confirmação e entrada dos 2 PINs (com link direto para `/chaves-autorizacao`).
- **Omnichannel Multimodal (Texto + Imagem via Upload ou `Ctrl+V`)** (`src/components/TerminalIA.tsx` + `src/app/api/nlp/route.ts`): Suporte nativo a envio/colagem de prints de WhatsApp, comprovantes PIX/Nubank e listas de ponto no Terminal IA usando **Gemini 2.5 Flash** conectado ao fluxo completo de Pré-Validação ("De Acordo").
- **Otimização de Performance Fases 1 e 2 (`next/dynamic` + `import()` sob demanda)**:
  - `/relatorios`: First Load JS reduzido de **398 kB → 97,9 kB (−75,4%)** com lazy-load de `xlsx` e painéis/calendários.
  - `/setup`: `SetupIntermackPanel` e `EmissoresPixCaixinhaSetup` via `next/dynamic` (**111 kB → 102 kB**).
  - `/bordero`: `exportarParaExcel` (`xlsx`) sob demanda + `ReceiptLightbox` via `next/dynamic`.
  - `/auditoria`: `SaudeSistemaPanel` via `next/dynamic`.
- **Fase 3 (Final) — Índices Compostos de Performance no Supabase (`migration_v28_performance_indexes.sql`)**: 6 índices multi-tenant (`tenant_id` + filtros/ordenação) criados e aplicados diretamente em `lancamentos_financeiros`, `ponto_lote`, `funcionarios_obra` e `obras_config`, acelerando `/api/bordero`, `/api/relatorios`, `/api/pendentes`, `/api/vales` e `/api/auditoria`.
- **Menu Adaptativo por Frequência de Uso & Revelação Progressiva (`src/components/Sidebar.tsx`)**:
  - Os módulos principais agora aprendem automaticamente quais telas são mais acessadas por empresa (`diaria_menu_freq_${tenantSlug}`) e se reordenam do mais usado para o menos usado (mantendo *Visão Geral & Caixa* fixo no topo).
  - Itens secundários / baixa frequência (*PitWall*, *Conciliação*, *Saúde*, *Mensageria*, *Bot*, *RBAC*, *Configuração Geral*, *Manual*, *GADAP*, *Produtos*) ficam recolhidos no bloco colapsável **`Mais opções`** (expandindo automaticamente quando o usuário acessa um deles).


### Cofre de Projetos — Plantas PDF Compactadas + WhatsApp (`/projetos`, 24/11/2026)
- **Nova página dedicada (`/projetos`)** + API (`/api/projetos`) isolada por `tenant_id` (`Intermack` e `Jhoston`).
- **Armazenamento Compactado**: PDFs enviados são compactados com `zlib.gzipSync` (nível 9) no Cloudflare R2 (`projetos/${tenantSlug}/.../*.pdf.gz`), exibindo a economia de espaço em `%`, e descompactados sob demanda (`GET /api/projetos?download=<id>`) ou no envio direto como documento PDF via WhatsApp (`Baileys /send-document` com fallback `wa.me`).
- Integrado ao menu lateral (`Sidebar.tsx`) e ajuda contextual (`ContextualHelp.tsx`).


### Rodada Completa — WhatsApp STAND-BY (`/setup`), Correção 24/11, IA Gemini 2.5 Flash & `/ponto-direto` (25/11/2026)
- **1. WhatsApp em `STAND-BY` no `/setup`** (`src/app/api/whatsapp/standby/route.ts`, `src/components/WhatsAppStandbySetupCard.tsx`, `src/app/setup/page.tsx`):
  - Flag `whatsapp_standby = true` (`STAND_BY`) persistida no Supabase para `Jhoston` e `Intermack`, religável em 1 clique no `/setup`.
  - `/api/whatsapp/status`, `/api/whatsapp/wake` e `FarolWhatsApp.tsx` respeitam `STAND_BY` (bloqueando auto-wake e mantendo `baileys_session_state` preservada).
- **2. Exclusão & Validação Persistente (`src/app/api/lancamentos/excluir/route.ts`)**:
  - Ao excluir um lançamento vinculado a `ponto_lote_id`, se não restarem lançamentos `PENDENTE` naquele lote, o lote pai é automaticamente marcado como `DESCARTADO` — impedindo que registros apagados voltem na fila.
- **3. Correção definitiva `2026-11-24` (Supabase)**:
  - `Manoel  (0` (2 registros de `0.50` em `CASA DO JOABSON` e `QUASE TUDO`, com `R$ 90,00`) → corrigidos para **`Manoel`** (`0.50`, **`R$ 115,00`** cada, `VALIDADO`).
  - **`Daniel`** (`PORTO SEGURO`, `2026-11-24`, `1.00`, **`R$ 280,00`**, `VALIDADO`) reconciliado com idempotência.
- **4. Diagnóstico & Correção da IA (`gemini-2.5-flash`)**:
  - Substituídas todas as referências remanescentes ao modelo inexistente `gemini-3.5-flash-lite` em `src/app/api/medicoes/route.ts` e `src/app/api/mensageria/route.ts` por `process.env.GEMINI_MODEL || 'gemini-2.5-flash'`.
- **5. Nova Aba `/ponto-direto` (`src/app/ponto-direto/page.tsx` + `src/app/api/ponto-direto/route.ts`)**:
  - Lançamento direto sob indicação (`origem = 'ABA_PONTO_DIRETO'`, `indicado_por = 'DANIEL'`, sem encarregado), com cálculo automático da tabela do sistema, foto opcional (preview + upload R2) e **Dupla Confirmação em 2 passos** (modal de resumo rápido com edição inline de qualquer campo antes de gravar).


---

## Sessão 25/11/2026 — Migração Cloudflare Workers (R$ 0,00) + VM Google Cloud 24/7 + Evoluções de Produto

- **Infraestrutura 100% R$ 0,00/mês (24/7 na nuvem):**
  - **ERP Next.js 14:** Migrado para **Cloudflare Workers** (`@opennextjs/cloudflare@^0.6.6`, `wrangler.jsonc` com `keep_vars: true`, `scripts/stub-sharp-cf.js` com fallback seguro em `src/services/imageStamp.ts`). URL oficial: `https://diaria-ai.danielsoutolopes.workers.dev`.
  - **WhatsApp Bot (Baileys):** Rodando 24/7 via PM2 + `pm2 startup` em VM **Google Cloud `e2-micro` Always Free** (`us-east1-c`) exposta via **Cloudflare Tunnel** (`BAILEYS_SERVER_URL`). Corrigido `server-baileys.js` para usar `NEXT_APP_URL` no webhook e `src/app/api/whatsapp/route.ts` + `src/app/api/whatsapp/status/route.ts` para proxy Edge compatível com Workers (farol `VERDE` validado ao vivo).
- **Rota `/whatsapp-bot` & Segurança:**
  - Criada rota dinâmica `src/app/whatsapp-bot/page.tsx` (`force-dynamic` + `WhatsAppConfigClient.tsx`) e atualizados todos os links do ERP.
  - Auditoria ao vivo em 18 telas UI + 10 APIs + RBAC; corrigido `src/middleware.ts` para proteger `/ponto-direto` atrás de login (mantendo apenas `/ponto` PWA público) e integrado `/ponto-direto` ao shell do ERP sem exibir valores de diárias.
- **Novas Funcionalidades & UX/UI:**
  - **Adiantamento de Diárias (V29):** Tabela `public.adiantamentos_diarias` com RLS, `/api/adiantamentos-diarias`, abatimento automático em `src/lib/adiantamentoDiarias.ts` (integrado a `/api/ponto-direto`) e sub-aba dedicada em `/validacao/vales` (`AdiantamentoDiariasPanel.tsx`).
  - **OCR PDF nativo + Gemini REST:** Helper `src/lib/geminiRest.ts` (`fetch` REST nativo em `gemini-2.5-flash`) aplicado em `/api/caixa-campo` (`Ler Nota / PIX / PDF com IA`) e `/api/diario-obra` (`Refinar IA`).
  - **Diário de Obra Mobile & PDF Base64:** Compressão automática de fotos no navegador (`1280px` JPEG 78%) e disparo de PDF em Base64 via Baileys no botão `Zap`.
  - **Cofre de Projetos & Documentos (`/projetos`):** Adicionada 2ª aba **Cofre de Documentos (RDO / Contratos / ART)** com ultracompactação GZIP no R2 e envio em Base64 via WhatsApp.


---

## Refatoração & Sanitização Jhoston Revest v2.0 (14/12/2026)

### Justificativa
Por decisão de produto aprovada pelo cliente, o aplicativo foi refatorado para operar **exclusivamente para a Jhoston Revest** (eliminando multi-tenancy Intermack, módulos ociosos e leitura automática por IA no WhatsApp), preservando 100% das regras/valores de diárias da Jhoston, 100% dos dados do Supabase e 100% das chaves de API no `.env` e Cloudflare Workers.

### Arquitetura Final (8 Abas + Radar WhatsApp + PDF Base64)
- **Páginas oficiais mantidas em `src/app/`:** `/` (Dashboard), `/diarias`, `/vales`, `/caixinha`, `/adiantamentos`, `/cadastros` (Obras & Funcionários), `/fechamento` (Fechamento & Registro de Pagamentos + Custo por Obra + Histórico/Estorno), `/relatorios` (PDF + envio WhatsApp Base64), `/whatsapp-bot` e `/login`.
- **UX Global:** `ContextualHelp` (`?`) e `GlobalCommandPalette` (`Ctrl+K`) ativos em todas as telas; `RadarWhatsAppBell` (sino de aviso no topo).
- **Banco de Dados:** Migration `supabase/migration_v30_jhoston_v2.sql` executada em produção (`whatsapp_avisos`, `pagamentos_folha`, `caixinha_movimentacoes.meio_pagamento/responsavel_custo/comprovante_ok`, `obras_config.status_obra`).

### Remoções Autorizadas (Sanitização)
- Removidas 24 pastas de páginas legadas em `src/app/` (`ajuda`, `auditoria`, `bordero`, `chaves-autorizacao`, `compras`, `conciliacao`, `config-geral`, `configuracoes`, `diario-obra`, `extrato`, `gadap`, `medicoes`, `mensageria`, `pitwall`, `ponto`, `ponto-direto`, `produtos`, `projetos`, `reembolsos`, `relatorio-gerencial`, `setup`, `validacao`, `validacoes`, `whatsapp`).
- Removidos artefatos de provedores antigos e arquivos soltos da raiz (`cloudflared.exe` 55MB, `fly.toml`, `render.yaml`, `Dockerfile`, `.dockerignore`, `start-production.js`, PDFs e docs legados da v1).


### Remoção Total da Intermack & Dupla Alçada (14/12/2026)
- Convertido `src/lib/tenant.ts` para **Single-Tenant exclusivo Jhoston Revest** (`0` ocorrências de `intermack`, `EMPREITA` ou `duplaAlcada` em `src/`).
- Removida completamente a trava de **Dupla Alçada (PIN)** (`src/lib/duplaAlcada.ts`, `/api/dupla-alcada/pin`, bloqueios em `/api/lancamentos/editar`, `/api/lancamentos/excluir` e `ExtratoIndividualModal.tsx`).
- Removidas APIs e componentes órfãos da v1 (`/api/diario-obra`, `/api/compras`, `/api/medicoes`, `/api/terminal`, `/api/config-geral`, `/api/feature-flags`, `/api/ponto-campo`, `/api/conciliacao`, `/api/projetos`, `/api/reembolsos`, `SetupIntermackPanel.tsx`, `FeatureFlagsHomologacaoPanel.tsx`, `ValidacaoTabsHeader.tsx`, `CommandPalette.tsx`, `OnboardingChecklist.tsx`).


---

## GADAP Ponto diário (PWA v3.0) + Sanitização Profunda (27/12/2026)

### Arquitetura & Entregas
- **Projeto autônomo em `c:\diaria`** (futuro módulo plugável ao ERP via `company_id` + prefixo `field_time_*`), **identidade visual dark herdada de `c:\gadap crm`**, **zero chaves novas**, **zero Intermack** e **zero Dupla Alçada**.
- **Banco Supabase (`supabase/migration_v31_gadap_ponto_diario_v3.sql` + `supabase/seed_jhoston_v3.sql`):**
  - 18 tabelas `field_time_*` com RLS habilitado, tabelas de `rates` e `pix` fisicamente separadas, CHECK rígido `fator_diaria IN (0.5, 1.0)` (sem 1,5) e trigger atômico `pg_advisory_xact_lock` garantindo `SUM(fator_diaria) <= 1.0` por `(company_id, employee_id, work_date)`.
  - Seed oficial do 1º tenant piloto **Jhoston Revest**: `21` colaboradores (`FUN-01` a `FUN-21`), `21` registros de diárias, `10` obras de dez/2026 (`OBR-01` a `OBR-10`) e empréstimo ativo de Mateus (`#EMP-001`, saldo R$ 1.467,00 com 2 parcelas em aberto).
- **Domínio, Contratos & APIs v3:**
  - `src/lib/gadapPontoDomain.ts`, `src/lib/gadapApiContracts.ts`, `src/lib/gadapServerHelpers.ts`, `src/lib/gadapOfflineQueue.ts`.
  - `/api/gadap/campo`, `/api/gadap/admin`, `/api/gadap/fechamento`, `/api/gadap/config`.
- **Telas v3:**
  - `/campo`: PWA Offline-First mobile-first (4 abas: `Ponto`, `Vale`, `Pedidos`, `Meus`), zero valores em R$ de folha/vale/PIX, GPS só no ato, ação única `Salvar e enviar no WhatsApp` (`wa.me/?text=` + Web Share API).
  - `/admin-ponto`: Área Administrativa (5 abas: `Fila` com 7 KPIs + Consolidado do Dia Diretoria/Operacional + Bonificação Eventual com motivo obrigatório, `Fechar` com Fechamento Parcial Flexível, `Extratos` com os 4 relatórios incl. Extrato Tipo Conta Bancária + PDF A4 + CSV UTF-8, `Lançar`, `Config` com GPS presencial e `Revelar PIX` auditado).
- **Shell & Robôs:** `Sidebar.tsx`, `MobileHeader.tsx`, `MobileBottomNav.tsx`, `GlobalCommandPalette.tsx`, `ContextualHelp.tsx`, `public/manifest.json` e `scripts/robo-smoke-test.mjs` atualizados.

### Sanitização Profunda (Justificativa)
Após confirmação por busca estática de `0` referências nas telas ativas, foram removidos para eliminar código morto e acelerar build/manutenção:
- **Componentes órfãos (5):** `HelpCenter.tsx`, `MemoriaAprendizadoPanel.tsx`, `TerminalIA.tsx`, `WhatsAppStandbySetupCard.tsx`, `ReceiptLightbox.tsx`.
- **APIs v1 órfãs (13):** `apelidos`, `aprendizado`, `bordero`, `liquidar`, `mensageria`, `nlp`, `pendentes`, `ponto-direto`, `precos-duplos`, `recibo-liquidacao`, `regras-diarias`, `trabalhadores`, `validar`.
- **Scripts v1/Fly obsoletos (4):** `migrar-sessao-fly-para-supabase.js`, `limparBanco.js`, `seed_oficial.js`, `checkDb.js`.
- **Preservados intencionalmente:** `ReembolsosPanel.tsx`, `SaudeSistemaPanel.tsx` e `CalendarioVisualObra.tsx` (referenciados por `/caixinha` e `/relatorios`), `.env`, chaves de API e infraestrutura ativa.


### Fechamento 100% da Spec PWA v3.0 — RBAC + R2 Privado Assinado (27/12/2026)
- **RBAC Real (`src/lib/gadapAuth.ts`, `src/middleware.ts`, `src/app/api/auth/login/route.ts`):**
  - Perfis `OWNER` (Daniel/Joabson), `FINANCE_MANAGER` (Patrícia), `FIELD_LEADER` (Gil/Peu/Manoel — senha inicial `Jhoston2026`) e `FIELD_WORKER` (fallback seguro).
  - Perfis de campo são redirecionados para `/campo` pelo middleware (sem menu admin) e recebem `HTTP 403` + log em `field_time_audit_log` se tentarem acessar `/api/gadap/{admin,fechamento,config}`.
- **Upload Privado Cloudflare R2 + URL Temporária Assinada (zero chaves novas):**
  - `src/services/r2Storage.ts`: `uploadGadapPrivateToR2` (prefixo `gadap-ponto-diario/{companyId}/{inicio|fim|nota}/`) e `downloadPrivateFromR2` (e `catch (error: unknown)` strict).
  - `src/app/api/gadap/midia/route.ts`: upload autenticado e leitura exclusivamente via assinatura temporária HMAC-SHA256 com expiração (`ttl = 900s`).
  - Integrado em `/campo` (upload automático de fotos início/fim e nota) e `/admin-ponto` (links `Foto INICIO`/`Foto FIM`/`Ver Nota` assinados).
- Removido também o último diretório legado travado (`src/app/api/relatorio-gerencial`).
