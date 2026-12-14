'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  BadgeDollarSign,
  Copy,
  CheckCircle2,
  RefreshCw,
  Building2,
  History,
  RotateCcw,
  X,
} from 'lucide-react';

interface ItemAPagar {
  nome_trabalhador: string;
  funcionario_id: string | null;
  chave_pix: string | null;
  telefone: string | null;
  dias: number;
  bruto_diarias: number;
  total_vales: number;
  total_adiantamentos: number;
  liquido: number;
  lancamentos_ids: string[];
  adiantamentos_ids: string[];
}

interface CustoObra {
  obra: string;
  dias: number;
  diarias: number;
  caixinha: number;
  total: number;
}

interface PagamentoHistorico {
  id: string;
  nome_trabalhador: string;
  data_pagamento: string;
  quem_pagou: string;
  forma_pagamento: string;
  dias_pagos: number;
  valor_pago: number;
  observacao: string | null;
  estornado: boolean;
}

function getHojeISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export default function FechamentoPage() {
  const [aba, setAba] = useState<'pagar' | 'obras' | 'historico'>('pagar');
  const [aPagar, setAPagar] = useState<ItemAPagar[]>([]);
  const [custoObras, setCustoObras] = useState<CustoObra[]>([]);
  const [historico, setHistorico] = useState<PagamentoHistorico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal de Registro de Pagamento
  const [modalItem, setModalItem] = useState<ItemAPagar | null>(null);
  const [dataPag, setDataPag] = useState(getHojeISO);
  const [quemPagou, setQuemPagou] = useState<'Patrícia' | 'Joabson'>('Patrícia');
  const [formaPag, setFormaPag] = useState<'PIX' | 'Dinheiro' | 'Transferência'>('PIX');
  const [valorPago, setValorPago] = useState('');
  const [obsPag, setObsPag] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch('/api/fechamento', { cache: 'no-store' });
      const data = (await res.json()) as {
        aPagar?: ItemAPagar[];
        custoObras?: CustoObra[];
        historico?: PagamentoHistorico[];
      };
      setAPagar(data.aPagar || []);
      setCustoObras(data.custoObras || []);
      setHistorico(data.historico || []);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const totalLiquidoGeral = useMemo(
    () => aPagar.reduce((acc, i) => acc + i.liquido, 0),
    [aPagar]
  );

  const mostrarFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const abrirModalPagamento = (item: ItemAPagar) => {
    setModalItem(item);
    setDataPag(getHojeISO());
    setQuemPagou('Patrícia');
    setFormaPag('PIX');
    setValorPago(item.liquido.toFixed(2));
    setObsPag('');
  };

  const confirmarPagamento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem) return;
    setSalvando(true);
    try {
      const res = await fetch('/api/fechamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome_trabalhador: modalItem.nome_trabalhador,
          funcionario_id: modalItem.funcionario_id,
          data_pagamento: dataPag,
          quem_pagou: quemPagou,
          forma_pagamento: formaPag,
          dias_pagos: modalItem.dias,
          valor_diarias: modalItem.bruto_diarias,
          valor_vales: modalItem.total_vales,
          valor_adiantamentos: modalItem.total_adiantamentos,
          valor_pago: Number(valorPago) || modalItem.liquido,
          observacao: obsPag.trim() || undefined,
          lancamentos_ids: modalItem.lancamentos_ids,
          adiantamentos_ids: modalItem.adiantamentos_ids,
        }),
      });
      if (!res.ok) {
        alert('Erro ao registrar pagamento.');
        return;
      }
      mostrarFeedback(`Pagamento de ${modalItem.nome_trabalhador} registrado com sucesso!`);
      setModalItem(null);
      await carregar();
    } finally {
      setSalvando(false);
    }
  };

  const estornarPagamento = async (id: string, nome: string) => {
    if (!window.confirm(`Estornar pagamento de ${nome}? Os lançamentos voltarão para EM ABERTO.`)) {
      return;
    }
    await fetch('/api/fechamento', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, estornar: true }),
    });
    mostrarFeedback(`Pagamento de ${nome} estornado.`);
    await carregar();
  };

  const copiarPix = (pix: string) => {
    navigator.clipboard.writeText(pix);
    mostrarFeedback(`Chave PIX copiada: ${pix}`);
  };

  const copiarResumoZap = (item: ItemAPagar) => {
    const txt =
      `*JHOSTON REVEST — FECHAMENTO*\n` +
      `Colaborador: *${item.nome_trabalhador}*\n` +
      `Diárias: ${item.dias} dia(s) = R$ ${item.bruto_diarias.toFixed(2)}\n` +
      `Vales: - R$ ${item.total_vales.toFixed(2)}\n` +
      (item.total_adiantamentos > 0
        ? `Adiantamentos: - R$ ${item.total_adiantamentos.toFixed(2)}\n`
        : '') +
      `*Líquido a Pagar: R$ ${item.liquido.toFixed(2)}*`;
    navigator.clipboard.writeText(txt);
    mostrarFeedback(`Resumo de ${item.nome_trabalhador} copiado para o WhatsApp!`);
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Fechamento & Pagamentos
          </h1>
          <p className="text-xs text-slate-500">
            Total líquido em aberto:{' '}
            <strong className="text-emerald-700 tabular-nums">
              R$ {totalLiquidoGeral.toFixed(2)}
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

      {/* Sub-abas */}
      <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 flex-wrap">
        <button
          type="button"
          onClick={() => setAba('pagar')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            aba === 'pagar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <BadgeDollarSign className="w-4 h-4" />
          A Pagar ({aPagar.length})
        </button>
        <button
          type="button"
          onClick={() => setAba('obras')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            aba === 'obras' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Custo por Obra ({custoObras.length})
        </button>
        <button
          type="button"
          onClick={() => setAba('historico')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            aba === 'historico' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <History className="w-4 h-4" />
          Histórico ({historico.length})
        </button>
      </div>

      {aba === 'pagar' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                <th className="py-3 px-4">Funcionário / PIX</th>
                <th className="py-3 px-4 text-center">Dias</th>
                <th className="py-3 px-4 text-right">Diárias</th>
                <th className="py-3 px-4 text-right">Vales</th>
                <th className="py-3 px-4 text-right">Adiant.</th>
                <th className="py-3 px-4 text-right">Líquido</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {aPagar.map((item) => (
                <tr key={item.nome_trabalhador} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-black text-slate-900">{item.nome_trabalhador}</p>
                    {item.chave_pix && (
                      <button
                        type="button"
                        onClick={() => copiarPix(item.chave_pix!)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 hover:text-emerald-700 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> {item.chave_pix}
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-bold tabular-nums">{item.dias}</td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-700">
                    R$ {item.bruto_diarias.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-rose-600">
                    - R$ {item.total_vales.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-amber-700">
                    - R$ {item.total_adiantamentos.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-black tabular-nums text-emerald-700 text-sm">
                    R$ {item.liquido.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => copiarResumoZap(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                    >
                      Copiar Zap
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirModalPagamento(item)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] cursor-pointer"
                    >
                      Registrar Pagamento
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'obras' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                <th className="py-3 px-4">Obra</th>
                <th className="py-3 px-4 text-center">Dias</th>
                <th className="py-3 px-4 text-right">Diárias</th>
                <th className="py-3 px-4 text-right">Caixinha / Despesas</th>
                <th className="py-3 px-4 text-right">Custo Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {custoObras.map((o) => (
                <tr key={o.obra} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-black text-slate-900">{o.obra}</td>
                  <td className="py-3 px-4 text-center font-bold tabular-nums">{o.dias}</td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums">
                    R$ {o.diarias.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-amber-700">
                    R$ {o.caixinha.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-black tabular-nums text-slate-900 text-sm">
                    R$ {o.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'historico' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Funcionário</th>
                <th className="py-3 px-4">Quem Pagou / Forma</th>
                <th className="py-3 px-4 text-right">Valor Pago</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {historico.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-bold tabular-nums">
                    {h.data_pagamento.split('-').reverse().join('/')}
                  </td>
                  <td className="py-3 px-4 font-black text-slate-900">{h.nome_trabalhador}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {h.quem_pagou} · {h.forma_pagamento}
                  </td>
                  <td className="py-3 px-4 text-right font-black tabular-nums text-emerald-700">
                    R$ {Number(h.valor_pago).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        h.estornado
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {h.estornado ? 'ESTORNADO' : 'PAGO'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {!h.estornado && (
                      <button
                        type="button"
                        onClick={() => void estornarPagamento(h.id, h.nome_trabalhador)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Estornar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Registrar Pagamento */}
      {modalItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalItem(null)}
        >
          <form
            onSubmit={confirmarPagamento}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="p-4 bg-slate-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">Registrar Pagamento</h3>
                <p className="text-xs text-emerald-400 font-bold">{modalItem.nome_trabalhador}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Data do Pagamento
                  </label>
                  <input
                    type="date"
                    required
                    value={dataPag}
                    onChange={(e) => setDataPag(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Valor Pago (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={valorPago}
                    onChange={(e) => setValorPago(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Quem Pagou
                  </label>
                  <select
                    value={quemPagou}
                    onChange={(e) => setQuemPagou(e.target.value as 'Patrícia' | 'Joabson')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
                  >
                    <option value="Patrícia">Patrícia</option>
                    <option value="Joabson">Joabson</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Forma
                  </label>
                  <select
                    value={formaPag}
                    onChange={(e) =>
                      setFormaPag(e.target.value as 'PIX' | 'Dinheiro' | 'Transferência')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
                  >
                    <option value="PIX">PIX</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Transferência">Transferência</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Observação (opcional)
                </label>
                <input
                  type="text"
                  value={obsPag}
                  onChange={(e) => setObsPag(e.target.value)}
                  placeholder="Ex: Quinzena 01/12 a 15/12"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={salvando}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
              >
                {salvando ? 'Registrando...' : 'Confirmar Pagamento'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
