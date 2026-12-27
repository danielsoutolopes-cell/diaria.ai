'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ClipboardCheck,
  ShieldCheck,
  CalendarCheck2,
  Banknote,
  BadgeDollarSign,
} from 'lucide-react';

const MOBILE_TABS = [
  { name: 'Campo', href: '/campo', icon: ClipboardCheck },
  { name: 'Admin', href: '/admin-ponto', icon: ShieldCheck },
  { name: 'Diárias', href: '/diarias', icon: CalendarCheck2 },
  { name: 'Vales', href: '/vales', icon: Banknote },
  { name: 'Pagar', href: '/fechamento', icon: BadgeDollarSign },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  if (pathname === '/login' || pathname === '/campo' || pathname.startsWith('/campo/') || pathname.startsWith('/ponto/')) {
    return null;
  }

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur border-t border-slate-800 px-1 py-1.5 flex items-center justify-around shadow-lg">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const ativo =
          tab.href === '/'
            ? pathname === '/'
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition-colors ${
              ativo ? 'text-emerald-300 bg-emerald-500/15' : 'text-slate-400'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{tab.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
