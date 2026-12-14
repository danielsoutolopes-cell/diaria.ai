'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  CalendarCheck2,
  CloudRain,
  Car,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Sun,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { TipoDiariaV2 } from '@/app/api/diarias/route';

interface ObraOption {
  id: string;
  nome: string;
  tipo_obra: string;
  status_obra?: string;
}

interface FuncOption {
  id: string;
  nome_trabalhador: string;
  valor_diaria_piscina: number | null;
  valor_diaria_obra: number | null;
  valor_diaria: number | null;
}

interface DiariaRow {
  id: string;
  obra_id: string | null;
  nome_trabalhador: string;
  fracao_dia: number;
  valor_monetario: number;
  status: string;
  data_referencia: string;
  observacao: string | null;
  obras_config?: { nome: string; tipo_obra: string } | null;
}

function getHojeISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export default function DiariasPage() {
  const [obras, setObras] = useState<ObraOption[]>([]);
  const [funcionarios, setFuncionarios] = useState<FuncOption[]>([]);
  const [diarias, setDiarias] = useState<DiariaRow[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Formulário
  const [obraId, setObraId] = useState('');
  const [dataRef, setDataRef] = useState(getHojeISO);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [tipoDiaria, setTipoDiaria] = useState<TipoDiariaV2>('CHEIA');
  const [motoristas, setMotoristas] = useState<Record<string, boolean>>({});
  const [observacao, setObservacao] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [rObras, rFuncs, rDiarias] = await Promise.all([
        fetch('/api/obras', { cache: 'no-store' }),
        fetch('/api/funcionarios', { cache: 'no-store' }),
        fetch('/api/diarias?limit=120', { cache: 'no-store' }),
      ]);
      const dObras = (await rObras.json()) as { obras?: ObraOption[] };
      const dFuncs = (await rFuncs.json()) as { funcionarios?: FuncOption[] };
      const dDiarias = (await rDiarias.json()) as { diarias?: DiariaRow[] };

      const listaObras = (dObras.obras || []).filter((o) => o.status_obra !== 'FINALIZADA');
      setObras(listaObras);
      if (!obraId && listaObras.length > 0) {
        const porto = listaObras.find((o) => o.nome.toUpperCase().includes('PORTO SEGURO'));
        setObraId(porto?.id || listaObras[0].id);
      }
      setFuncionarios(dFuncs.funcionarios || []);
      setDiarias(dDiarias.diarias || []);
    } finally {
      setCarregando(false);
    }
  }, [obraId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const obraSelecionada = useMemo(
    () => obras.find((o) => o.id === obraId) || null,
    [obras, obraId]
  );

  // Últimos 7 dias para o mini-radar de ponto lançado
  const ultimos7Dias = useMemo(() => {
    const dias: Array<{ iso: string; label: string; qtd: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
      const label = d.toLocaleDateString('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        timeZone: 'America/Sao_Paulo',
      });
      const qtd = diarias.filter((r) => r.data_referencia === iso).length;
      dias.push({ iso, label, qtd });
    }
    return dias;
  }, [diarias]);

  const toggleFunc = (id: string) => {
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const salvarDiarias = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obraId || selecionados.length === 0) {
      alert('Selecione a obra e pelo menos um funcionário.');
      return;
    }
    setSalvando(true);
    try {
      const payloadFuncs = selecionados.map((id) => {
        const f = funcionarios.find((x) => x.id === id);
        return {
          id,
          nome_trabalhador: f?.nome_trabalhador || '',
          motorista: Boolean(motoristas[id]),
        };
      });

      const res = await fetch('/api/diarias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          obra_id: obraId,
          data_referencia: dataRef,
          tipo_diaria: tipoDiaria,
          observacao: observacao.trim() || undefined,
          funcionarios: payloadFuncs,
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        alert(err.error || 'Erro ao lançar diárias.');
        return;
      }

      setFeedback(`${selecionados.length} diária(s) lançada(s) com sucesso!`);
      setTimeout(() => setFeedback(null), 3500);
      setSelecionados([]);
      setMotoristas({});
      setObservacao('');
      await carregar();
    } finally {
      setSalvando(false);
    }
  };

  const excluirDiaria = async (id: string) => {
    if (!window.confirm('Excluir este lançamento de diária?')) return;
    await fetch(`/api/diarias?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await carregar();
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Inclusão de Diárias
          </h1>
          <p className="text-xs text-slate-500">
            Jhoston Revest · Regras automáticas de Piscina, Obra Civil, Chuva e Viagem/Motorista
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

      {/* Grade Semanal de Ponto Lançado */}
      <div className="grid grid-cols-7 gap-2">
        {ultimos7Dias.map((d) => (
          <button
            key={d.iso}
            type="button"
            onClick={() => setDataRef(d.iso)}
            className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
              dataRef === d.iso
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : d.qtd > 0
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 hover:bg-emerald-100/70'
                  : 'bg-amber-50/60 border-amber-200 text-amber-900 hover:bg-amber-100/60'
            }`}
          >
            <p className="text-[10px] font-bold uppercase truncate">{d.label}</p>
            <p className="text-xs font-black tabular-nums mt-0.5">
              {d.qtd > 0 ? `${d.qtd} ✅` : '0 ⚠️'}
            </p>
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {feedback}
        </div>
      )}

      {/* Formulário Principal */}
      <form
        onSubmit={salvarDiarias}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">
              1. Obra
            </label>
            <select
              value={obraId}
              onChange={(e) => setObraId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {obras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome} ({o.tipo_obra === 'OBRA_CIVIL' ? 'Obra Civil' : 'Piscina'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">
              2. Dia
            </label>
            <input
              type="date"
              value={dataRef}
              onChange={(e) => setDataRef(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Tipo de Diária */}
        <div>
          <label className="block text-[11px] font-black uppercase text-slate-500 mb-2">
            3. Tipo de Diária
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {(
              [
                { id: 'CHEIA', label: 'Diária Cheia', sub: '1,0 dia', icon: Sun },
                { id: 'MEIA', label: '1/2 Diária', sub: '0,5 dia', icon: Clock },
                { id: 'CHUVA', label: 'Diária de Chuva', sub: 'R$ 120,00', icon: CloudRain },
                { id: 'VIAGEM', label: 'Viagem', sub: 'R$ 150 / Motorista', icon: Car },
                { id: 'BONIFICADA_2X', label: 'Bonificada 2x', sub: '2,0 dias', icon: Sparkles },
                { id: 'BONIFICADA_3X', label: 'Bonificada 3x', sub: '3,0 dias', icon: Sparkles },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const ativo = tipoDiaria === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTipoDiaria(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    ativo
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-black text-xs">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 ${ativo ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {opt.sub}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Seleção de Funcionários */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-black uppercase text-slate-500">
              4. Funcionários ({selecionados.length} selecionado{selecionados.length === 1 ? '' : 's'})
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelecionados(funcionarios.map((f) => f.id))}
                className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                Marcar todos
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setSelecionados([])}
                className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {funcionarios.map((f) => {
              const marcado = selecionados.includes(f.id);
              const isMot = Boolean(motoristas[f.id]);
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
                    onClick={() => toggleFunc(f.id)}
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

                  {marcado && tipoDiaria === 'VIAGEM' && (
                    <label className="mt-2 pt-2 border-t border-emerald-200 flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isMot}
                        onChange={(e) =>
                          setMotoristas((prev) => ({ ...prev, [f.id]: e.target.checked }))
                        }
                        className="rounded text-emerald-600"
                      />
                      🚗 Motorista? (Sim = integral)
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Observação + Salvar */}
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex: Retorno Porto Seguro, obra finalizada..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={salvando || selecionados.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black transition-colors cursor-pointer disabled:opacity-50"
          >
            <CalendarCheck2 className="w-4 h-4" />
            {salvando
              ? 'Salvando...'
              : `Salvar ${selecionados.length || ''} Diária${selecionados.length === 1 ? '' : 's'}`}
          </button>
        </div>
        {obraSelecionada && (
          <p className="text-[11px] text-slate-400">
            Tabela aplicada automaticamente:{' '}
            <strong className="text-slate-600">
              {obraSelecionada.tipo_obra === 'OBRA_CIVIL' ? 'Obra Civil' : 'Piscina'}
            </strong>{' '}
            ({obraSelecionada.nome})
          </p>
        )}
      </form>

      {/* Histórico Recente */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900">
            Últimas Diárias Lançadas ({diarias.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                <th className="py-2.5 px-4">Data</th>
                <th className="py-2.5 px-4">Funcionário</th>
                <th className="py-2.5 px-4">Obra</th>
                <th className="py-2.5 px-4 text-center">Fração</th>
                <th className="py-2.5 px-4 text-right">Valor</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {diarias.slice(0, 60).map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-bold tabular-nums text-slate-700">
                    {d.data_referencia.split('-').reverse().join('/')}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-slate-900">{d.nome_trabalhador}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {d.obras_config?.nome || '—'}
                  </td>
                  <td className="py-2.5 px-4 text-center font-bold tabular-nums">
                    {Number(d.fracao_dia).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-black text-slate-900 tabular-nums">
                    R$ {Number(d.valor_monetario).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        d.status === 'LIQUIDADO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {d.status === 'LIQUIDADO' ? 'PAGO' : 'EM ABERTO'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {d.status !== 'LIQUIDADO' && (
                      <button
                        type="button"
                        onClick={() => void excluirDiaria(d.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Excluir diária"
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
