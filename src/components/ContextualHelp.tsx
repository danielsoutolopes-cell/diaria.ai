'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { HelpCircle, X, CheckCircle2 } from 'lucide-react';

interface HelpGuide {
  titulo: string;
  resumo: string;
  passos: string[];
  dica?: string;
}

const HELP_GUIDES: Record<string, HelpGuide> = {
  '/campo': {
    titulo: 'GADAP Ponto diário — Modo Campo (PWA)',
    resumo:
      'Tela mobile-first para líderes lançarem ponto (1,0 ou 0,5 — sem 1,5), vale em lote sem valores e pedidos de reembolso/caixinha, mesmo offline.',
    passos: [
      'Em Ponto: escolha a obra (ou toque em Sugerir por GPS), a data, o tipo de diária e marque a equipe.',
      'Fotos de início/fim são opcionais (ausência vira PENDENTE e nunca trava o envio).',
      'Toque em "Salvar e enviar no WhatsApp": o sistema salva primeiro e já abre o WhatsApp pronto via wa.me (sem valores em R$ para ponto e vale).',
      'Em Meus: reenvie no WhatsApp, anexe Foto Fim de Obra ou preste nota da caixinha pendente.',
    ],
    dica: 'Sem sinal? O lançamento fica salvo na fila offline com hora e GPS do ato e sincroniza quando a internet voltar.',
  },
  '/admin-ponto': {
    titulo: 'GADAP Ponto diário — Central Administrativa v3',
    resumo:
      'Área da Patrícia e Joabson com Fila Única (7 KPIs), Consolidado do Dia, Fechamento Parcial Flexível, Extrato Bancário, Config/GPS e PIX mascarado.',
    passos: [
      'Na aba Fila: confirme/recuse pontos, aplique Bonificação Eventual (motivo obrigatório) e abra o Consolidado do Dia (Diretoria c/ R$ ou Operacional s/ R$).',
      'Na aba Fechar: marque opcionalmente Vales, Adiantamentos Formais ou Parcela de Empréstimo — a obra permanece ATIVA.',
      'Na aba Extratos: gere os 4 relatórios oficiais em PDF A4 (Imprimir) ou CSV para Excel.',
      'Na aba Config: capture o GPS presencial das obras, revise os 7 colaboradores pendentes e revele PIX (auditado).',
    ],
  },
  '/': {
    titulo: 'Dashboard — Visão Geral Jhoston Revest',
    resumo:
      'Acompanhe o saldo em aberto a pagar, vales acumulados, saldo da caixinha e quais obras estão sem ponto lançado na semana.',
    passos: [
      'Confira nos cards do topo o Líquido em Aberto, Total de Vales e Saldo da Caixinha.',
      'Olhe a Grade Semanal para ver rapidamente se alguma obra ativa ficou sem ponto lançado.',
      'Use o Sino "Radar Zap" no topo para ver avisos de novas mensagens no grupo sem precisar abrir o WhatsApp.',
      'Pressione Ctrl + K a qualquer momento para saltar direto para qualquer aba.',
    ],
    dica: 'Use os botões de atalho rápido no topo para lançar Diárias, Vales ou Caixinha em segundos.',
  },
  '/diarias': {
    titulo: 'Inclusão de Diárias (Ponto)',
    resumo:
      'Lance rapidamente as diárias da equipe por Obra e Dia, respeitando automaticamente os valores de Piscina e Obra Civil da Jhoston.',
    passos: [
      'Escolha a Obra (o sistema já sabe se é Piscina ou Obra Civil e aplica a diária correta de cada funcionário).',
      'Selecione o Dia e marque os funcionários clicando nos nomes (ou use "Repetir equipe de ontem").',
      'Escolha o tipo: Diária Cheia (1,0), 1/2 Diária (0,5), Chuva (R$ 120), Viagem (R$ 150 ou Motorista = diária integral) ou Bonificada (2x/3x).',
      'Clique em Salvar Diárias. Abaixo você pode filtrar, editar ou excluir qualquer lançamento.',
    ],
    dica: 'Para quem trabalhou 1/2 dia em uma obra e 1/2 dia em outra, basta lançar 0,5 em cada obra na mesma data.',
  },
  '/vales': {
    titulo: 'Inclusão de Vales (PIX)',
    resumo:
      'Registre vales individuais ou em lote (padrão R$ 100,00) escolhendo quem enviou o PIX (Patrícia ou Joabson).',
    passos: [
      'Escolha a Data e Quem Pagou (Patrícia ou Joabson).',
      'Marque os funcionários que receberam vale — cada um já entra com R$ 100,00 padrão.',
      'Se alguém recebeu valor diferente (ex.: R$ 50,00), basta alterar o campo de valor na linha da pessoa.',
      'Clique em Lançar Vales. É permitido lançar mais de 1 vale no mesmo dia para o mesmo funcionário.',
    ],
    dica: 'Todos os vales em aberto são abatidos automaticamente na aba Fechamento & Pagamentos.',
  },
  '/caixinha': {
    titulo: 'Caixinha de Campo & Cartão da Empresa',
    resumo:
      'Controle PIX enviados aos encarregados (Gil, Peu, Manoel), despesas com notas fiscais e gastos no Cartão da Empresa.',
    passos: [
      'Escolha o Tipo: Entrada PIX (suprimento) ou Saída (despesa/nota).',
      'Informe o Portador, Meio (PIX Caixinha, Cartão Empresa ou Dinheiro), Responsável pelo custo (Jhoston ou Cliente) e se já possui comprovante.',
      'Gastos no Cartão entram no custo da obra, mas não alteram o saldo/troco em mãos do portador.',
      'Use o botão PDF Extrato para baixar ou enviar no WhatsApp em PDF (Base64).',
    ],
    dica: 'Múltiplos abastecimentos ou pedágios iguais no mesmo dia são sempre preservados sem ocultação.',
  },
  '/adiantamentos': {
    titulo: 'Adiantamentos de Diárias',
    resumo:
      'Controle diárias pagas antecipadamente (ex.: 0,5 ou 1,0 dia) para abatimento no fechamento.',
    passos: [
      'Selecione o funcionário, a quantidade de diárias adiantadas e a data.',
      'O valor é calculado automaticamente pela diária do funcionário.',
      'Acompanhe o saldo em aberto (ATIVO) e dê baixa quando for compensado no Fechamento.',
    ],
  },
  '/cadastros': {
    titulo: 'Obras & Funcionários',
    resumo:
      'Crie e edite obras (Piscina ou Obra Civil) e gerencie a equipe da Jhoston com seus valores de diária e chave PIX.',
    passos: [
      'Na aba Obras: cadastre novas obras definindo se é Piscina ou Obra Civil e altere o status entre Em Andamento e Finalizada.',
      'Na aba Funcionários: cadastre ou edite nome, diária de Piscina, diária de Obra Civil, chave PIX e telefone.',
      'Obras finalizadas saem do seletor diário mas permanecem disponíveis no Fechamento e nos Relatórios.',
    ],
  },
  '/fechamento': {
    titulo: 'Fechamento & Registro de Pagamentos',
    resumo:
      'Calcule o líquido a pagar (Diárias - Vales - Adiantamentos +/- Caixinha) e registre oficialmente o pagamento de cada funcionário.',
    passos: [
      'Escolha o período (Semanal, Quinzenal, Mensal ou Tudo em Aberto).',
      'Confira os valores de cada funcionário e copie a Chave PIX em 1 clique.',
      'Clique em Registrar Pagamento, informe Data, Quem Pagou (Patrícia/Joabson) e Forma (PIX/Dinheiro).',
      'Após registrar, baixe o Recibo PDF ou envie direto no WhatsApp em PDF (Base64). Se errar, você pode estornar no Histórico.',
    ],
  },
  '/relatorios': {
    titulo: 'Relatórios & Exportação (PDF + WhatsApp)',
    resumo:
      'Gere Espelho de Ponto, Extrato Individual, Extrato da Caixinha e Custo Total por Obra em PDF limpo, com envio direto via WhatsApp (.pdf Base64).',
    passos: [
      'Selecione o relatório desejado e o período (Semanal, Quinzenal ou Mensal).',
      'Clique em Baixar PDF ou em Enviar PDF no Zap escolhendo Patrícia, Joabson, Daniel ou o próprio funcionário.',
    ],
  },
  '/whatsapp-bot': {
    titulo: 'Conexão WhatsApp (Radar + Envio PDF)',
    resumo:
      'Gerencie a conexão do WhatsApp usado para o Radar de avisos do grupo e para o envio de PDFs Base64.',
    passos: [
      'Verifique se o farol está VERDE (Conectado).',
      'Se desconectar, escaneie o QR Code ou use o código de pareamento.',
    ],
  },
};

export function ContextualHelp() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  if (pathname === '/login' || pathname.startsWith('/ponto/')) {
    return null;
  }

  const chave =
    HELP_GUIDES[pathname]
      ? pathname
      : Object.keys(HELP_GUIDES).find((k) => k !== '/' && pathname.startsWith(k)) || '/';
  const guide = HELP_GUIDES[chave];

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="fixed bottom-16 lg:bottom-5 right-4 z-40 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-lg border border-slate-700 transition-all cursor-pointer"
        title="Ajuda desta tela (?)"
      >
        <HelpCircle className="w-4 h-4 text-emerald-400" />
        <span>Ajuda (?)</span>
      </button>

      {aberto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAberto(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-slate-950 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-black">{guide.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">{guide.resumo}</p>

              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Passo a passo
                </p>
                {guide.passos.map((passo, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{passo}</span>
                  </div>
                ))}
              </div>

              {guide.dica && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <strong className="font-bold">Dica:</strong> {guide.dica}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>Atalho global: Ctrl + K</span>
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ContextualHelp;
