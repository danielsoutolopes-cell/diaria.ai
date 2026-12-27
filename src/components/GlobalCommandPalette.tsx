'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  X,
  LayoutDashboard,
  CalendarCheck2,
  Banknote,
  Wallet,
  Clock4,
  Building2,
  BadgeDollarSign,
  FileSpreadsheet,
  QrCode,
  ArrowRight,
  HelpCircle,
  BookOpen,
} from 'lucide-react';

interface CommandAction {
  id: string;
  label: string;
  sublabel: string;
  href?: string;
  eventName?: string;
  fieldSafe: boolean;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACTIONS: CommandAction[] = [
  {
    id: 'campo',
    label: 'GADAP Campo PWA (Offline + wa.me)',
    sublabel: 'Lançar ponto (1,0 / 0,5), vale sem valor, pedidos e foto tardia',
    href: '/campo',
    fieldSafe: true,
    keywords: 'gadap campo pwa offline leader lider whatsapp wame',
    icon: CalendarCheck2,
  },
  {
    id: 'ajuda-central',
    label: 'Central de Ajuda & Manual v3',
    sublabel: 'Guias completos, regras de diária, atalhos e RBAC',
    href: '/ajuda',
    fieldSafe: true,
    keywords: 'ajuda manual guia tutorial faq atalhos duvidas help',
    icon: BookOpen,
  },
  {
    id: 'ajuda-tela',
    label: 'Abrir Ajuda desta Tela (?)',
    sublabel: 'Passo a passo contextual da tela em que você está',
    eventName: 'gadap:open-help',
    fieldSafe: true,
    keywords: 'ajuda tela contextual interrogacao ? dica passo',
    icon: HelpCircle,
  },
  {
    id: 'admin-ponto',
    label: 'GADAP Admin Ponto v3 (Fila, Fechar, Extratos)',
    sublabel: '7 KPIs, Consolidado do Dia, Fechamento Parcial, Extrato Bancário',
    href: '/admin-ponto',
    fieldSafe: false,
    keywords: 'gadap admin fila consolidado extrato bancario fechamento parcial bonus',
    icon: BadgeDollarSign,
  },
  {
    id: 'dashboard',
    label: 'Dashboard — Visão Geral Jhoston',
    sublabel: 'KPIs, alertas de ponto faltante e saldos',
    href: '/',
    fieldSafe: false,
    keywords: 'inicio home dashboard painel resumo',
    icon: LayoutDashboard,
  },
  {
    id: 'diarias',
    label: 'Lançar Diárias (Ponto)',
    sublabel: 'Obra, dia, equipe, cheia, 1/2 dia, chuva, viagem/motorista',
    href: '/diarias',
    fieldSafe: false,
    keywords: 'diaria ponto presenca chuva viagem motorista',
    icon: CalendarCheck2,
  },
  {
    id: 'vales',
    label: 'Lançar Vales (PIX)',
    sublabel: 'Inclusão em lote de vales (Patrícia / Joabson)',
    href: '/vales',
    fieldSafe: false,
    keywords: 'vale pix adiantamento dinheiro patricia joabson',
    icon: Banknote,
  },
  {
    id: 'caixinha',
    label: 'Caixinha de Campo & Cartão',
    sublabel: 'Suprimentos PIX, notas, cartão empresa e extrato',
    href: '/caixinha',
    fieldSafe: false,
    keywords: 'caixinha combustivel pedagio uber nota cartao reembolso',
    icon: Wallet,
  },
  {
    id: 'adiantamentos',
    label: 'Adiantamentos de Diárias',
    sublabel: 'Controle de diárias pagas antecipadamente',
    href: '/adiantamentos',
    fieldSafe: false,
    keywords: 'adiantamento credito dias desconto',
    icon: Clock4,
  },
  {
    id: 'cadastros',
    label: 'Obras & Funcionários',
    sublabel: 'Criar e editar obras (Piscina/Obra) e diárias dos funcionários',
    href: '/cadastros',
    fieldSafe: false,
    keywords: 'obra funcionario colaborador cadastro pix diaria piscina',
    icon: Building2,
  },
  {
    id: 'fechamento',
    label: 'Fechamento & Pagamentos',
    sublabel: 'Registrar pagamento de diárias, recibo PDF e histórico',
    href: '/fechamento',
    fieldSafe: false,
    keywords: 'fechamento pagar pagamento liquidar recibo bordero',
    icon: BadgeDollarSign,
  },
  {
    id: 'relatorios',
    label: 'Relatórios & Exportação (PDF + Zap)',
    sublabel: 'Espelho, extratos e DRE por obra em PDF Base64',
    href: '/relatorios',
    fieldSafe: false,
    keywords: 'relatorio pdf exportar espelho extrato zap whatsapp dre',
    icon: FileSpreadsheet,
  },
  {
    id: 'whatsapp',
    label: 'Conexão WhatsApp (Baileys)',
    sublabel: 'Status do Radar e envio de PDF Base64',
    href: '/whatsapp-bot',
    fieldSafe: false,
    keywords: 'whatsapp zap qr baileys conexao',
    icon: QrCode,
  },
];

export default function GlobalCommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const isCampo = pathname === '/campo' || pathname.startsWith('/campo/');

  const filtrados = useMemo(() => {
    const base = isCampo ? ACTIONS.filter((a) => a.fieldSafe) : ACTIONS;
    const q = busca.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.sublabel.toLowerCase().includes(q) ||
        a.keywords.includes(q)
    );
  }, [busca, isCampo]);

  const executarAcao = (item: CommandAction) => {
    setAberto(false);
    setBusca('');
    setSelectedIndex(0);
    if (item.eventName) {
      window.dispatchEvent(new CustomEvent(item.eventName));
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  useEffect(() => {
    const abrir = () => {
      setAberto(true);
      setBusca('');
      setSelectedIndex(0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAberto((v) => !v);
        setBusca('');
        setSelectedIndex(0);
      } else if (e.key === 'Escape') {
        setAberto(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('gadap:open-command-palette', abrir);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('gadap:open-command-palette', abrir);
    };
  }, []);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtrados.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filtrados.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtrados.length) % filtrados.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const escolhido = filtrados[selectedIndex] ?? filtrados[0];
      if (escolhido) executarAcao(escolhido);
    }
  };

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-20 px-4 print:hidden"
      onClick={() => setAberto(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Busca rápida"
        className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950/60">
          <Search className="w-4 h-4 text-emerald-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              isCampo
                ? 'Ir para Campo ou Ajuda...'
                : 'Ir para tela ou ação... (ex.: diárias, vales, ajuda, extrato)'
            }
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setAberto(false)}
            aria-label="Fechar busca rápida"
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/80">
          {filtrados.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Nenhum resultado encontrado para &ldquo;{busca}&rdquo;.
            </div>
          ) : (
            filtrados.map((item, idx) => {
              const Icon = item.icon;
              const ativo = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => executarAcao(item)}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 transition-colors text-left cursor-pointer ${
                    ativo
                      ? 'bg-emerald-500/15 border-l-2 border-emerald-400'
                      : 'border-l-2 border-transparent hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        ativo
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.label}</p>
                      <p className="text-[11px] text-slate-400 truncate">{item.sublabel}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      ativo ? 'text-emerald-400' : 'text-slate-600'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between gap-2 text-[10px] text-slate-400 flex-wrap">
          <span>
            {isCampo ? 'Modo Campo · Navegação Rápida' : 'GADAP Ponto diário · Navegação Rápida'}
          </span>
          <span>↑↓ navegar · Enter abrir · ? ajuda · ESC fechar</span>
        </div>
      </div>
    </div>
  );
}
