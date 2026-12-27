'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
} from 'lucide-react';

interface CommandAction {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACTIONS: CommandAction[] = [
  {
    id: 'admin-ponto',
    label: 'GADAP Admin Ponto v3 (Fila, Fechar, Extratos)',
    sublabel: '7 KPIs, Consolidado do Dia, Fechamento Parcial, Extrato Bancário',
    href: '/admin-ponto',
    keywords: 'gadap admin fila consolidado extrato bancario fechamento parcial bonus',
    icon: BadgeDollarSign,
  },
  {
    id: 'campo',
    label: 'GADAP Campo PWA (Offline + wa.me)',
    sublabel: 'Lançar ponto (1,0 / 0,5), vale sem valor, pedidos e foto tardia',
    href: '/campo',
    keywords: 'gadap campo pwa offline leader lider whatsapp wame',
    icon: CalendarCheck2,
  },
  {
    id: 'dashboard',
    label: 'Dashboard — Visão Geral Jhoston',
    sublabel: 'KPIs, alertas de ponto faltante e saldos',
    href: '/',
    keywords: 'inicio home dashboard painel resumo',
    icon: LayoutDashboard,
  },
  {
    id: 'diarias',
    label: 'Lançar Diárias (Ponto)',
    sublabel: 'Obra, dia, equipe, cheia, 1/2 dia, chuva, viagem/motorista',
    href: '/diarias',
    keywords: 'diaria ponto presenca chuva viagem motorista',
    icon: CalendarCheck2,
  },
  {
    id: 'vales',
    label: 'Lançar Vales (PIX)',
    sublabel: 'Inclusão em lote de vales (Patrícia / Joabson)',
    href: '/vales',
    keywords: 'vale pix adiantamento dinheiro patricia joabson',
    icon: Banknote,
  },
  {
    id: 'caixinha',
    label: 'Caixinha de Campo & Cartão',
    sublabel: 'Suprimentos PIX, notas, cartão empresa e extrato',
    href: '/caixinha',
    keywords: 'caixinha combustivel pedagio uber nota cartao reembolso',
    icon: Wallet,
  },
  {
    id: 'adiantamentos',
    label: 'Adiantamentos de Diárias',
    sublabel: 'Controle de diárias pagas antecipadamente',
    href: '/adiantamentos',
    keywords: 'adiantamento credito dias desconto',
    icon: Clock4,
  },
  {
    id: 'cadastros',
    label: 'Obras & Funcionários',
    sublabel: 'Criar e editar obras (Piscina/Obra) e diárias dos funcionários',
    href: '/cadastros',
    keywords: 'obra funcionario colaborador cadastro pix diaria piscina',
    icon: Building2,
  },
  {
    id: 'fechamento',
    label: 'Fechamento & Pagamentos',
    sublabel: 'Registrar pagamento de diárias, recibo PDF e histórico',
    href: '/fechamento',
    keywords: 'fechamento pagar pagamento liquidar recibo bordero',
    icon: BadgeDollarSign,
  },
  {
    id: 'relatorios',
    label: 'Relatórios & Exportação (PDF + Zap)',
    sublabel: 'Espelho, extratos e DRE por obra em PDF Base64',
    href: '/relatorios',
    keywords: 'relatorio pdf exportar espelho extrato zap whatsapp dre',
    icon: FileSpreadsheet,
  },
  {
    id: 'whatsapp',
    label: 'Conexão WhatsApp (Baileys)',
    sublabel: 'Status do Radar e envio de PDF Base64',
    href: '/whatsapp-bot',
    keywords: 'whatsapp zap qr baileys conexao',
    icon: QrCode,
  },
];

export default function GlobalCommandPalette() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAberto((v) => !v);
        setBusca('');
      } else if (e.key === 'Escape') {
        setAberto(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return ACTIONS;
    return ACTIONS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.sublabel.toLowerCase().includes(q) ||
        a.keywords.includes(q)
    );
  }, [busca]);

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
      onClick={() => setAberto(false)}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ir para tela ou ação... (ex: diárias, vales, caixinha, pagar)"
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setAberto(false)}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
          {filtrados.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Nenhum resultado encontrado para &ldquo;{busca}&rdquo;.
            </div>
          ) : (
            filtrados.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAberto(false);
                    router.push(item.href);
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/60 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.sublabel}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
          <span>Jhoston Revest · Navegação Rápida</span>
          <span>ESC para fechar</span>
        </div>
      </div>
    </div>
  );
}
