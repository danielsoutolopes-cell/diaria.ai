'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  CalendarCheck2,
  Banknote,
  Wallet,
  BadgeDollarSign,
  Building2,
  FileSpreadsheet,
  Clock4,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface DashboardResumo {
  liquidoAPagar: number;
  brutoDiarias: number;
  valesAbertos: number;
  saldoCaixinha: number;
  obrasAtivas: number;
  funcionariosAtivos: number;
  adiantamentosAbertos: number;
}

export default function DashboardPage() {
  const [resumo, setResumo] = useState<DashboardResumo>({
    liquidoAPagar: 0,
    brutoDiarias: 0,
    valesAbertos: 0,
    saldoCaixinha: 0,
    obrasAtivas: 0,
    funcionariosAtivos: 0,
    adiantamentosAbertos: 0,
  });
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [rFech, rCaixa, rObras, rFuncs, rAdv] = await Promise.all([
        fetch('/api/fechamento', { cache: 'no-store' }),
        fetch('/api/caixa-campo', { cache: 'no-store' }),
        fetch('/api/obras', { cache: 'no-store' }),
        fetch('/api/funcionarios', { cache: 'no-store' }),
        fetch('/api/adiantamentos-diarias', { cache: 'no-store' }),
      ]);

      const dFech = (await rFech.json().catch(() => ({}))) as {
        aPagar?: Array<{ bruto_diarias: number; total_vales: number; liquido: number }>;
      };
      const dCaixa = (await rCaixa.json().catch(() => ({}))) as {
        resumo?: { saldoEmMaos?: number };
      };
      const dObras = (await rObras.json().catch(() => ({}))) as { obras?: unknown[] };
      const dFuncs = (await rFuncs.json().catch(() => ({}))) as { funcionarios?: unknown[] };
      const dAdv = (await rAdv.json().catch(() => ({}))) as {
        adiantamentos?: Array<{ status: string }>;
      };

      const listaPagar = dFech.aPagar || [];
      const brutoDiarias = listaPagar.reduce((a, b) => a + Number(b.bruto_diarias || 0), 0);
      const valesAbertos = listaPagar.reduce((a, b) => a + Number(b.total_vales || 0), 0);
      const liquidoAPagar = listaPagar.reduce((a, b) => a + Number(b.liquido || 0), 0);
      const adiantamentosAbertos = (dAdv.adiantamentos || []).filter(
        (x) => x.status === 'ATIVO'
      ).length;

      setResumo({
        liquidoAPagar,
        brutoDiarias,
        valesAbertos,
        saldoCaixinha: Number(dCaixa.resumo?.saldoEmMaos || 0),
        obrasAtivas: (dObras.obras || []).length,
        funcionariosAtivos: (dFuncs.funcionarios || []).length,
        adiantamentosAbertos,
      });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const hojeLabel = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    timeZone: 'America/Sao_Paulo',
  });

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full capitalize">
            <Sparkles className="w-3 h-3" /> Jhoston Revest · {hojeLabel}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
            Painel Executivo
          </h1>
          <p className="text-xs text-slate-500">
            Controle central de Diárias, Vales, Caixinha, Adiantamentos e Pagamentos
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void carregar()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <Link
            href="/diarias"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-colors"
          >
            <CalendarCheck2 className="w-4 h-4" />
            Lançar Diárias
          </Link>
        </div>
      </div>

      {/* Card Destaque Líquido */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
            Posição Consolidada em Aberto
          </p>
          <p className="text-4xl sm:text-5xl font-black tabular-nums tracking-tight mt-1">
            R$ {resumo.liquidoAPagar.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-300 mt-1.5 tabular-nums">
            Diárias em aberto: R$ {resumo.brutoDiarias.toFixed(2)} · Vales a abater: - R${' '}
            {resumo.valesAbertos.toFixed(2)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 shrink-0">
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
            <p className="text-[10px] font-bold uppercase text-slate-300">Vales em Aberto</p>
            <p className="text-lg font-black text-rose-300 tabular-nums mt-0.5">
              R$ {resumo.valesAbertos.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
            <p className="text-[10px] font-bold uppercase text-slate-300">Saldo Caixinha</p>
            <p className="text-lg font-black text-amber-300 tabular-nums mt-0.5">
              R$ {resumo.saldoCaixinha.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* KPIs Secundários */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/cadastros"
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 transition-all shadow-xs"
        >
          <p className="text-[11px] font-bold uppercase text-slate-400">Obras</p>
          <p className="text-2xl font-black text-slate-900 tabular-nums mt-1">
            {resumo.obrasAtivas}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Piscinas & Obras Civis</p>
        </Link>

        <Link
          href="/cadastros"
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 transition-all shadow-xs"
        >
          <p className="text-[11px] font-bold uppercase text-slate-400">Equipe</p>
          <p className="text-2xl font-black text-slate-900 tabular-nums mt-1">
            {resumo.funcionariosAtivos}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Funcionários com diária e PIX</p>
        </Link>

        <Link
          href="/adiantamentos"
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 transition-all shadow-xs"
        >
          <p className="text-[11px] font-bold uppercase text-slate-400">Adiantamentos</p>
          <p className="text-2xl font-black text-amber-700 tabular-nums mt-1">
            {resumo.adiantamentosAbertos}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Em aberto para abater</p>
        </Link>

        <Link
          href="/fechamento"
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 transition-all shadow-xs"
        >
          <p className="text-[11px] font-bold uppercase text-slate-400">Fechamento</p>
          <p className="text-lg font-black text-emerald-700 mt-1 flex items-center gap-1">
            Pagar Folha <ArrowRight className="w-4 h-4" />
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Registrar pagamentos & recibos</p>
        </Link>
      </div>

      {/* Atalhos Rápidos */}
      <div>
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
          Acesso Rápido
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              title: 'Lançar Diárias',
              desc: 'Obra, dia, equipe, cheia, 1/2, chuva e viagem/motorista',
              href: '/diarias',
              icon: CalendarCheck2,
            },
            {
              title: 'Lançar Vales (PIX)',
              desc: 'Inclusão em lote R$ 100 padrão (Patrícia / Joabson)',
              href: '/vales',
              icon: Banknote,
            },
            {
              title: 'Caixinha de Campo',
              desc: 'Suprimentos PIX, notas fiscais e extrato PDF Base64',
              href: '/caixinha',
              icon: Wallet,
            },
            {
              title: 'Adiantamentos',
              desc: 'Controle de diárias pagas antecipadamente',
              href: '/adiantamentos',
              icon: Clock4,
            },
            {
              title: 'Obras & Funcionários',
              desc: 'Criar e editar obras e valores de diárias',
              href: '/cadastros',
              icon: Building2,
            },
            {
              title: 'Relatórios & Exportação',
              desc: 'Espelho, extratos e DRE por obra em PDF + WhatsApp',
              href: '/relatorios',
              icon: FileSpreadsheet,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900">{card.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{card.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
