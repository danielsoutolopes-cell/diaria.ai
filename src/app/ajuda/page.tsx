'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Keyboard,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';

type CategoriaAjuda =
  | 'TODAS'
  | 'CAMPO'
  | 'ADMIN'
  | 'REGRAS'
  | 'SEGURANCA';

interface SecaoAjuda {
  id: string;
  categoria: Exclude<CategoriaAjuda, 'TODAS'>;
  categoriaLabel: string;
  titulo: string;
  resumo: string;
  icon: React.ComponentType<{ className?: string }>;
  itens: Array<{
    pergunta: string;
    resposta: string;
    exemplo?: string;
  }>;
}

const CATEGORIAS: Array<{ id: CategoriaAjuda; label: string }> = [
  { id: 'TODAS', label: 'Todos' },
  { id: 'CAMPO', label: 'Campo (PWA)' },
  { id: 'ADMIN', label: 'Administração' },
  { id: 'REGRAS', label: 'Regras Financeiras' },
  { id: 'SEGURANCA', label: 'Atalhos & Segurança' },
];

const SECOES_AJUDA: SecaoAjuda[] = [
  {
    id: 'campo-ponto',
    categoria: 'CAMPO',
    categoriaLabel: 'Campo (PWA)',
    titulo: 'Modo Campo (/campo) — Lançamento de Ponto',
    resumo:
      'Tela mobile-first e offline-first para líderes lançarem presença diária sem exibir valores em R$ ou chaves PIX.',
    icon: CalendarCheck2,
    itens: [
      {
        pergunta: 'Quais frações de diária existem? Posso lançar 1,5?',
        resposta:
          'Apenas duas frações existem no sistema: 1,0 (Diária Cheia) e 0,5 (Meio Dia). Não existe diária 1,5. Um colaborador pode dividir o dia em duas obras diferentes (0,5 em cada), totalizando no máximo 1,0 no mesmo dia — trava atômica garantida direto no banco de dados.',
        exemplo: 'Ex.: 0,5 na Obra A pela manhã + 0,5 na Obra B à tarde = 1,0 no dia (OK).',
      },
      {
        pergunta: 'Fotos de início e fim de obra são obrigatórias para enviar?',
        resposta:
          'Não. As fotos são opcionais no momento do lançamento. Se você salvar sem foto, o lote entra normalmente como PENDENTE de foto e nunca trava o envio. Depois, pela aba Meus, é possível anexar a Foto Fim de Obra tardia.',
      },
      {
        pergunta: 'Como funciona o GPS e a fila offline?',
        resposta:
          'O GPS é capturado exclusivamente no instante em que você toca em salvar/enviar (nunca em segundo plano). Sem sinal de internet, o lançamento fica salvo na fila local do aparelho (IndexedDB) com horário e GPS do ato e é sincronizado automaticamente assim que o sinal voltar.',
      },
    ],
  },
  {
    id: 'campo-vale-zap',
    categoria: 'CAMPO',
    categoriaLabel: 'Campo (PWA)',
    titulo: 'Modo Campo (/campo) — Vale, Pedidos & WhatsApp',
    resumo:
      'Fluxo de Ação Única (salva primeiro, abre WhatsApp depois via wa.me) e aba Meus para acompanhamento.',
    icon: Wallet,
    itens: [
      {
        pergunta: 'Como lançar Vale e Pedidos pelo celular?',
        resposta:
          'Na aba Vale, selecione a equipe que precisa de adiantamento (sem exibir valores em R$ na tela de campo). Na aba Pedidos, solicite Reembolso, Caixinha ou Adiantamento Formal anexando foto da nota quando disponível.',
      },
      {
        pergunta: 'Como funciona o botão "Salvar e enviar no WhatsApp"?',
        resposta:
          'O sistema sempre grava primeiro no banco (ou na fila offline). Somente após salvar, abre o WhatsApp pronto via wa.me/?text= (ou compartilhamento nativo com foto). Mensagens de ponto e vale nunca expõem valores financeiros.',
      },
      {
        pergunta: 'O que faço na aba Meus?',
        resposta:
          'Reenvie no WhatsApp qualquer lançamento já salvo, anexe Foto Fim de Obra pendente ou informe a prestação de nota de um suprimento de caixinha.',
      },
    ],
  },
  {
    id: 'admin-fila',
    categoria: 'ADMIN',
    categoriaLabel: 'Administração',
    titulo: 'Administração (/admin-ponto) — Fila Única, KPIs e Consolidado',
    resumo:
      'Painel executivo da gestão com 7 KPIs em tempo real, aprovação humana, bonificação auditada e resumo pronto para WhatsApp.',
    icon: Sparkles,
    itens: [
      {
        pergunta: 'O que aparece na aba 1. Fila?',
        resposta:
          'Todos os pontos, vales e pedidos pendentes em uma fila única com 7 KPIs consolidados. A aprovação ou recusa exige ação humana explícita (Human-in-the-Loop).',
      },
      {
        pergunta: 'Como funciona a Bonificação Eventual?',
        resposta:
          'Para premiar um desempenho excepcional sem criar fator 1,5, a gestão pode aplicar Bonificação Eventual (ex.: 2x, 3x ou valor fixo). O motivo é obrigatório e toda alteração fica gravada na trilha de auditoria.',
      },
      {
        pergunta: 'Qual a diferença entre os dois modos do Consolidado do Dia?',
        resposta:
          'O Consolidado Diretoria inclui valores em R$ para conferência financeira. O Consolidado Operacional omite valores em R$, ideal para repassar presença e obras no grupo operacional.',
      },
    ],
  },
  {
    id: 'admin-fechamento',
    categoria: 'ADMIN',
    categoriaLabel: 'Administração',
    titulo: 'Fechamento Parcial Flexível & Extratos Oficiais',
    resumo:
      'Liquidação parcial sem encerrar a obra, abatimentos opcionais e 4 relatórios oficiais em PDF A4 e CSV.',
    icon: BookOpen,
    itens: [
      {
        pergunta: 'Fechar um período encerra a obra?',
        resposta:
          'Não. O Fechamento Parcial Flexível liquida apenas os itens selecionados do período, por obra ou colaborador, e mantém a obra com status ATIVA para continuar recebendo lançamentos.',
      },
      {
        pergunta: 'Os vales e parcelas são descontados automaticamente?',
        resposta:
          'Nunca de forma compulsória. Na aba 2. Fechar, a gestão marca manualmente quais Vales, Adiantamentos Formais ou Parcelas de Empréstimo serão abatidos neste pagamento. O que ficar desmarcado continua em aberto para os próximos fechamentos.',
      },
      {
        pergunta: 'Quais relatórios existem na aba 3. Extratos?',
        resposta:
          'Quatro relatórios oficiais prontos para impressão em PDF A4 e exportação CSV (separador ";" em UTF-8 para Excel): Extrato Bancário (Débito/Crédito/Saldo), Custo por Obra, Resumo por Colaborador e Caixinha (com saldo ZERADO / Troco em mãos / A reembolsar e histórico completo de movimentações).',
      },
      {
        pergunta: 'Onde registrar o PIX enviado para cobrir reembolso ou zerar o caixinha?',
        resposta:
          'Na aba 4. Lançar do /admin-ponto, use o card "Registrar PIX Enviado / Acertar Caixinha": escolha o responsável, o tipo (PIX Enviado, Nota Comprovada, Devolução de Troco ou PIX Diferença), quem enviou, o valor e a descrição. Você também pode clicar em "+ Lançar PIX / Acertar" direto no card do responsável em 3. Extratos → 4. Caixinha.',
        exemplo: 'Ex.: PIX de R$ 505,00 cobrindo duas despesas (R$ 354,71 + R$ 150,29) zera o saldo em mãos (R$ 0,00).',
      },
    ],
  },
  {
    id: 'regras-financeiras',
    categoria: 'REGRAS',
    categoriaLabel: 'Regras Financeiras',
    titulo: 'Diárias, Chuva, Viagem e Limites',
    resumo:
      'Regras financeiras server-side e histórico preservado sem recalcular períodos passados.',
    icon: Lock,
    itens: [
      {
        pergunta: 'Como funciona a Diária de Chuva?',
        resposta:
          'A Diária de Chuva segue corte histórico automático no servidor: até 17/11/2026 vale R$ 120,00; a partir de 18/11/2026 vale R$ 150,00. Assim, registros anteriores não sofrem alteração retroativa.',
      },
      {
        pergunta: 'E a Diária de Viagem / Motorista?',
        resposta:
          'O cálculo respeita o papel configurado para o dia: quem conduz o veículo (Motorista) recebe a diária integral correspondente; passageiros seguem a regra de viagem definida para o tenant.',
      },
      {
        pergunta: 'Qual o valor padrão do Vale e como funcionam exceções?',
        resposta:
          'O valor padrão de cada vale é R$ 100,00. Valores diferentes são tratados como exceção controlada, exigindo conferência da gestão e respeito aos limites de aprovação configurados.',
      },
    ],
  },
  {
    id: 'seguranca-rbac',
    categoria: 'SEGURANCA',
    categoriaLabel: 'Atalhos & Segurança',
    titulo: 'Perfis de Acesso (RBAC), R2 Privado & PIX Auditado',
    resumo:
      'Isolamento estrito entre campo e administração, mídia privada assinada e auditoria de dados sensíveis.',
    icon: ShieldCheck,
    itens: [
      {
        pergunta: 'Como os dados financeiros ficam protegidos do Modo Campo?',
        resposta:
          'Perfis FIELD_LEADER e FIELD_WORKER acessam exclusivamente /campo e esta Central de Ajuda (/ajuda). Todas as APIs administrativas bloqueiam acesso de campo e as APIs de campo nunca retornam valores de diária, saldo de vale ou chaves PIX.',
      },
      {
        pergunta: 'Como funciona o armazenamento de fotos e a revelação de PIX?',
        resposta:
          'Fotos de ponto e comprovantes ficam em bucket privado (R2) sob caminho isolado por empresa e só são servidas via URL temporária assinada com HMAC. Na aba 5. Config, as chaves PIX aparecem mascaradas e cada clique em "Revelar PIX" é auditado.',
      },
      {
        pergunta: 'Como atualizar o GPS de referência de uma obra?',
        resposta:
          'Na aba 5. Config do painel administrativo, utilize a captura de GPS presencial para gravar latitude e longitude exatas da obra — usadas pelo botão "Sugerir por GPS" no celular do líder.',
      },
    ],
  },
];

const ATALHOS = [
  { teclas: 'Ctrl + K', mac: 'Cmd + K', acao: 'Abrir Busca Rápida e navegar para qualquer tela ou ação' },
  { teclas: '?', mac: '?', acao: 'Abrir Ajuda Contextual da tela atual (fora de campos de texto)' },
  { teclas: '↑ / ↓', mac: '↑ / ↓', acao: 'Navegar pelos resultados da Busca Rápida' },
  { teclas: 'Enter', mac: 'Enter', acao: 'Abrir o item destacado na Busca Rápida' },
  { teclas: 'ESC', mac: 'ESC', acao: 'Fechar janelas de ajuda, busca rápida ou modais abertos' },
];

const PERFIS_RBAC = [
  {
    perfil: 'OWNER / FINANCE_MANAGER',
    acesso: 'Acesso completo (/admin-ponto, /campo, /ajuda e demais módulos de gestão)',
    financeiro: 'Vê valores, aprova fila, fecha períodos e revela PIX (auditado)',
    cor: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  },
  {
    perfil: 'FIELD_LEADER / FIELD_WORKER',
    acesso: 'Exclusivo /campo e /ajuda (redirecionamento automático em rotas admin)',
    financeiro: 'Zero valores de folha/vale e zero chaves PIX expostas',
    cor: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
  },
];

export default function AjudaPage() {
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState<CategoriaAjuda>('TODAS');
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});

  const abrirBuscaRapida = () => {
    window.dispatchEvent(new CustomEvent('gadap:open-command-palette'));
  };

  const alternarItem = (chave: string) => {
    setAbertos((prev) => ({ ...prev, [chave]: !prev[chave] }));
  };

  const secoesFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return SECOES_AJUDA.filter((sec) => categoria === 'TODAS' || sec.categoria === categoria)
      .map((sec) => {
        if (!q) return sec;
        const bateSecao =
          sec.titulo.toLowerCase().includes(q) ||
          sec.resumo.toLowerCase().includes(q) ||
          sec.categoriaLabel.toLowerCase().includes(q);
        if (bateSecao) return sec;
        const itens = sec.itens.filter(
          (item) =>
            item.pergunta.toLowerCase().includes(q) ||
            item.resposta.toLowerCase().includes(q) ||
            (item.exemplo && item.exemplo.toLowerCase().includes(q))
        );
        return { ...sec, itens };
      })
      .filter((sec) => sec.itens.length > 0);
  }, [busca, categoria]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 pb-24">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <header className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <HelpCircle className="w-3 h-3" /> GADAP Ponto diário v3.0 • Central de Ajuda
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Central de Ajuda &amp; Manual Operacional
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
                Guias práticos do Modo Campo (PWA offline), Administração, regras de diária,
                fechamento parcial, atalhos de teclado e segurança RBAC.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={abrirBuscaRapida}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Busca Rápida (Ctrl + K)
              </button>
              <Link
                href="/campo"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 transition-colors"
              >
                <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                Campo PWA
              </Link>
              <Link
                href="/admin-ponto"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Admin Ponto v3
              </Link>
            </div>
          </div>

          {/* Busca Instantânea + Filtros */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por assunto... (ex.: offline, chuva, 0,5, bonificação, PIX, Ctrl+K)"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {CATEGORIAS.map((cat) => {
                const ativo = categoria === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoria(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      ativo
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Seções do Manual (Accordions) */}
        <section className="space-y-4">
          {secoesFiltradas.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-200">
                Nenhum tópico encontrado para &ldquo;{busca}&rdquo;.
              </p>
              <p className="text-xs text-slate-400">
                Tente buscar por &ldquo;ponto&rdquo;, &ldquo;vale&rdquo;, &ldquo;offline&rdquo;,
                &ldquo;chuva&rdquo; ou &ldquo;fechamento&rdquo;.
              </p>
            </div>
          ) : (
            secoesFiltradas.map((sec) => {
              const Icon = sec.icon;
              return (
                <article
                  key={sec.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
                >
                  <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                        {sec.categoriaLabel}
                      </span>
                      <h2 className="text-base font-black text-white">{sec.titulo}</h2>
                      <p className="text-xs text-slate-400 mt-0.5">{sec.resumo}</p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-800/80">
                    {sec.itens.map((item, idx) => {
                      const chave = `${sec.id}-${idx}`;
                      const expandido = Boolean(abertos[chave]) || Boolean(busca.trim());
                      return (
                        <div key={chave}>
                          <button
                            type="button"
                            onClick={() => alternarItem(chave)}
                            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <span className="text-xs sm:text-sm font-bold text-slate-100">
                              {item.pergunta}
                            </span>
                            {expandido ? (
                              <ChevronUp className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                            )}
                          </button>
                          {expandido && (
                            <div className="px-4 sm:px-5 pb-4 space-y-2">
                              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                {item.resposta}
                              </p>
                              {item.exemplo && (
                                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-300">
                                  <strong className="font-black">Exemplo prático:</strong>{' '}
                                  {item.exemplo}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })
          )}
        </section>

        {/* Tabela de Atalhos de Teclado */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-base font-black text-white">Atalhos de Teclado</h2>
              <p className="text-xs text-slate-400">
                Navegue rapidamente sem tirar as mãos do teclado.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 font-black">Atalho (Windows / Linux)</th>
                  <th className="px-4 py-2.5 font-black">Mac</th>
                  <th className="px-4 py-2.5 font-black">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {ATALHOS.map((a) => (
                  <tr key={a.teclas} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <kbd className="px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-emerald-300 font-bold text-[11px]">
                        {a.teclas}
                      </kbd>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <kbd className="px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-300 font-bold text-[11px]">
                        {a.mac}
                      </kbd>
                    </td>
                    <td className="px-4 py-3 text-slate-200">{a.acao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Matriz Resumida RBAC */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-base font-black text-white">Perfis de Acesso (RBAC)</h2>
              <p className="text-xs text-slate-400">
                Isolamento automático entre operação de campo e dados financeiros.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 p-4 sm:p-5">
            {PERFIS_RBAC.map((p) => (
              <div
                key={p.perfil}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black border ${p.cor}`}
                >
                  {p.perfil}
                </span>
                <p className="text-xs text-slate-200">
                  <strong className="text-white">Telas permitidas:</strong> {p.acesso}
                </p>
                <p className="text-xs text-slate-400">
                  <strong className="text-slate-200">Visibilidade financeira:</strong> {p.financeiro}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
