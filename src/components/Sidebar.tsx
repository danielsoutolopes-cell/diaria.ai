'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarCheck2,
  Banknote,
  Wallet,
  Clock4,
  Building2,
  BadgeDollarSign,
  FileSpreadsheet,
  Search,
  LogOut,
  QrCode,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import FarolWhatsApp from '@/components/FarolWhatsApp';
import RadarWhatsAppBell from '@/components/RadarWhatsAppBell';

export interface NavItemConfig {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const JHOSTON_NAV_ITEMS: NavItemConfig[] = [
  { name: 'Admin Ponto v3', href: '/admin-ponto', icon: BadgeDollarSign, badge: 'NOVO' },
  { name: 'Campo PWA (Líder)', href: '/campo', icon: CalendarCheck2, badge: 'OFFLINE' },
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Diárias', href: '/diarias', icon: CalendarCheck2, badge: 'Ponto' },
  { name: 'Vales', href: '/vales', icon: Banknote, badge: 'PIX' },
  { name: 'Caixinha', href: '/caixinha', icon: Wallet, badge: 'Campo' },
  { name: 'Adiantamentos', href: '/adiantamentos', icon: Clock4 },
  { name: 'Obras & Funcionários', href: '/cadastros', icon: Building2 },
  { name: 'Fechamento & Pagamentos', href: '/fechamento', icon: BadgeDollarSign, badge: 'Pagar' },
  { name: 'Relatórios & Exportação', href: '/relatorios', icon: FileSpreadsheet, badge: 'PDF' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [usuarioNome, setUsuarioNome] = useState('Administração');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ponto_patricia_user');
      if (raw) {
        const parsed = JSON.parse(raw) as { nome?: string };
        if (parsed.nome) setUsuarioNome(parsed.nome);
      }
    } catch {
      // silencioso
    }
  }, []);

  if (pathname === '/login' || pathname === '/campo' || pathname.startsWith('/campo/') || pathname.startsWith('/ponto/')) {
    return null;
  }

  const abrirBuscaRapida = () => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
    );
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('ponto_patricia_user');
      document.cookie = 'ponto_patricia_auth=; path=/; max-age=0';
    } catch {
      // silencioso
    }
    router.push('/login');
  };

  return (
    <aside className="hidden lg:flex lg:flex-col w-68 shrink-0 bg-slate-950 text-slate-100 border-r border-slate-800/80 min-h-screen sticky top-0 h-screen">
      {/* Topo: Marca Exclusiva Jhoston Revest */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-sm tracking-tight text-white truncate">
                  GADAP Ponto diário
                </span>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  v3
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Piloto: Jhoston Revest
              </p>
            </div>
          </div>
          <RadarWhatsAppBell />
        </div>

        <FarolWhatsApp />

        {/* Atalho Busca Rápida Ctrl+K */}
        <button
          type="button"
          onClick={abrirBuscaRapida}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 text-xs text-slate-400 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Busca rápida...
          </span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-800 text-slate-300 rounded border border-slate-700">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Navegação Principal (8 Abas) */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Operação & Gestão
        </p>
        {JHOSTON_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const ativo =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                ativo
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/50'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${ativo ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.name}</span>
              </span>
              {item.badge && (
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                    ativo
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-800 text-slate-300 border border-slate-700/80'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-800/80 space-y-1">
          <Link
            href="/whatsapp-bot"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
              pathname === '/whatsapp-bot'
                ? 'bg-slate-800 text-emerald-300'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>Conexão WhatsApp</span>
          </Link>
          <Link
            href="/ajuda"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
              pathname === '/ajuda'
                ? 'bg-slate-800 text-emerald-300'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Central de Ajuda</span>
          </Link>
        </div>
      </nav>

      {/* Rodapé Usuário */}
      <div className="p-3 border-t border-slate-800/80 flex items-center justify-between gap-2 bg-slate-950/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center font-black text-xs shrink-0">
            {usuarioNome.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{usuarioNome}</p>
            <p className="text-[10px] text-emerald-400">Jhoston Revest</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition-colors cursor-pointer"
          title="Sair"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
