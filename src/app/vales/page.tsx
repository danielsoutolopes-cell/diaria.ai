'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Banknote, CheckCircle2, Trash2, RefreshCw } from 'lucide-react';

interface FuncItem {
  id: string;
  nome_trabalhador: string;
}

interface ValeRow {
  id: string;
  nome_trabalhador: string;
  valor_monetario: number;
  status: string;
  data_referencia: string;
  observacao: string | null;
}

function getHojeISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export default function ValesPage() {
  const [funcionarios, setFuncionarios] = useState<FuncItem[]>([]);
  const [vales, setVales] = useState<ValeRow[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [dataRef, setDataRef] = useState(getHojeISO);
  const [quemPagou, setQuemPagou] = useState<'Patrícia' | 'Joabson'>('Patrícia');
  const [observacao, setObservacao] = useState('');
  const [valoresSelecionados, setValoresSelecionados] = useState<Record<string, number>>({});

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [rF, rV] = await Promise.all([
        fetch('/api/funcionarios', { cache: 'no-store' }),
        fetch('/api/vales-v2', { cache: 'no-store' }),
      ]);
      const dF = (await rF.json()) as { funcionarios?: FuncItem[] };
      const dV = (await rV.json()) as { vales?: ValeRow[] };
      setFuncionarios(dF.funcionarios || []);
      setVales(dV.vales || []);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const selecionadosNomes = useMemo(
    () => Object.keys(valoresSelecionados),
    [valoresSelecionados]
  );

  const totalLote = useMemo(
    () => Object.values(valoresSelecionados).reduce((acc, v) => acc + (Number(v) || 0), 0),
    [valoresSelecionados]
  );

  const totalEmAberto = useMemo(
    () =>
      vales
        .filter((v) => v.status !== 'LIQUIDADO')
        .reduce((acc, v) => acc + Number(v.valor_monetario || 0), 0),
    [vales]
  );

  const toggleFunc = (nome: string) => {
    setValoresSelecionados((prev) => {
      const next = { ...prev };
      if (next[nome] !== undefined) {
        delete next[nome];
      } else {
        next[nome] = 100;
      }
      return next;
    });
  };

  const salvarVales = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selecionadosNomes.length === 0) return;
    setSalvando(true);
    try {
      const itens = selecionadosNomes.map((nome) => ({
        nome_trabalhador: nome,
        valor: Number(valoresSelecionados[nome] || 100),
      }));

      const res = await fetch('/api/vales-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data_referencia: dataRef,
          quem_pagou: quemPagou,
          observacao: observacao.trim() || undefined,
          itens,
        }),
      });
      if (!res.ok) {
        alert('Erro ao lançar vales.');
        return;
      }
      setFeedback(`${itens.length} vale(s) lançado(s) · Total R$ ${totalLote.toFixed(2)}`);
      setTimeout(() => setFeedback(null), 3500);
      setValoresSelecionados({});
      setObservacao('');
      await carregar();
    } finally {
      setSalvando(false);
    }
  };

  const excluirVale = async (id: string) => {
    if (!window.confirm('Excluir este vale?')) return;
    await fetch(`/api/vales-v2?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await carregar();
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Inclusão de Vales (PIX)
          </h1>
          <p className="text-xs text-slate-500">
            Lançamento em lote padrão R$ 100,00 · Total em aberto:{' '}
            <strong className="text-rose-600 tabular-nums">
              R$ {totalEmAberto.toFixed(2)}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void carregar()}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {feedback}
        </div>
      )}

      <form
        onSubmit={salvarVales}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
              1. Data
            </label>
            <input
              type="date"
              value={dataRef}
              onChange={(e) => setDataRef(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
              2. Quem Pagou (PIX)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Patrícia', 'Joabson'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setQuemPagou(p)}
                  className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    quemPagou === p
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex: Vale extra janta"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Seleção Múltipla com Valor Editável */}
        <div>
          <label className="block text-[11px] font-black uppercase text-slate-500 mb-2">
            3. Selecione os Funcionários (clique para marcar com R$ 100,00)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {funcionarios.map((f) => {
              const marcado = valoresSelecionados[f.nome_trabalhador] !== undefined;
              return (
                <div
                  key={f.id}
                  className={`rounded-xl border p-2.5 transition-all ${
                    marcado
                      ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFunc(f.nome_trabalhador)}
                    className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-xs font-black text-slate-900 truncate">
                      {f.nome_trabalhador}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-md border flex items-center justify-center text-[10px] shrink-0 ${
                        marcado
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {marcado ? '✓' : ''}
                    </span>
                  </button>

                  {marcado && (
                    <div className="mt-2 pt-2 border-t border-emerald-200 flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-emerald-800">R$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={valoresSelecionados[f.nome_trabalhador]}
                        onChange={(e) =>
                          setValoresSelecionados((prev) => ({
                            ...prev,
                            [f.nome_trabalhador]: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2 py-1 rounded-lg border border-emerald-300 bg-white text-xs font-black tabular-nums focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-600 tabular-nums">
            Selecionados: <strong>{selecionadosNomes.length}</strong> · Total do lote:{' '}
            <strong className="text-emerald-700">R$ {totalLote.toFixed(2)}</strong>
          </p>
          <button
            type="submit"
            disabled={salvando || selecionadosNomes.length === 0}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black transition-colors cursor-pointer disabled:opacity-50"
          >
            <Banknote className="w-4 h-4" />
            {salvando ? 'Salvando...' : 'Lançar Vales'}
          </button>
        </div>
      </form>

      {/* Histórico */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-sm font-black text-slate-900">
            Histórico de Vales ({vales.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                <th className="py-2.5 px-4">Data</th>
                <th className="py-2.5 px-4">Funcionário</th>
                <th className="py-2.5 px-4">Detalhes</th>
                <th className="py-2.5 px-4 text-right">Valor</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {vales.slice(0, 80).map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-bold tabular-nums text-slate-700">
                    {v.data_referencia.split('-').reverse().join('/')}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-slate-900">{v.nome_trabalhador}</td>
                  <td className="py-2.5 px-4 text-slate-500">{v.observacao || '—'}</td>
                  <td className="py-2.5 px-4 text-right font-black text-rose-700 tabular-nums">
                    R$ {Number(v.valor_monetario).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        v.status === 'LIQUIDADO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {v.status === 'LIQUIDADO' ? 'ABATIDO' : 'EM ABERTO'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {v.status !== 'LIQUIDADO' && (
                      <button
                        type="button"
                        onClick={() => void excluirVale(v.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Excluir vale"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
