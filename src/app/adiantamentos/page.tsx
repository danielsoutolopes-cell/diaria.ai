'use client';

import React from 'react';
import AdiantamentoDiariasPanel from '@/components/AdiantamentoDiariasPanel';

export default function AdiantamentosPage() {
  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Adiantamentos de Diárias
        </h1>
        <p className="text-xs text-slate-500">
          Jhoston Revest · Controle de diárias adiantadas (ex.: 0,5 ou 1,0 dia) com saldo em aberto
        </p>
      </div>
      <AdiantamentoDiariasPanel />
    </div>
  );
}
