'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, Sparkles, X, QrCode, HelpCircle } from 'lucide-react';
import { JHOSTON_NAV_ITEMS } from '@/components/Sidebar';
import RadarWhatsAppBell from '@/components/RadarWhatsAppBell';

export default function MobileHeader() {
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);

  if (pathname === '/login' || pathname === '/campo' || pathname.startsWith('/campo/') || pathname.startsWith('/ponto/')) {
    return null;
  }

  const abrirBusca = () => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
    );
  };

  return (
    <>
      <header className="lg:hidden sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black tracking-tight leading-tight truncate">
              GADAP Ponto diário
            </p>
            <p className="text-[10px] text-emerald-400 font-semibold leading-tight">
              Piloto: Jhoston Revest
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={abrirBusca}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            title="Busca rápida (Ctrl+K)"
          >
            <Search className="w-4 h-4" />
          </button>
          <RadarWhatsAppBell />
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
            aria-label="Abrir menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {menuAberto && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex justify-end">
          <div className="w-72 bg-slate-950 text-white h-full border-l border-slate-800 flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-black text-sm">Menu Jhoston Revest</span>
              <button
                type="button"
                onClick={() => setMenuAberto(false)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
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
                    onClick={() => setMenuAberto(false)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold ${
                      ativo
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              <div className="pt-3 mt-3 border-t border-slate-800 space-y-1">
                <Link
                  href="/whatsapp-bot"
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-900"
                >
                  <QrCode className="w-4 h-4" />
                  Conexão WhatsApp
                </Link>
                <Link
                  href="/ajuda"
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-900"
                >
                  <HelpCircle className="w-4 h-4" />
                  Central de Ajuda
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
