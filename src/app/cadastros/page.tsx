'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Users,
  Plus,
  Pencil,
  Check,
  X,
  RefreshCw,
  Waves,
  HardHat,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface ObraItem {
  id: string;
  nome: string;
  local: string | null;
  tipo_obra: 'PISCINA' | 'OBRA_CIVIL' | string;
  ativo: boolean;
  status_obra?: 'EM_ANDAMENTO' | 'FINALIZADA' | string;
}

interface FuncionarioItem {
  id: string;
  nome_trabalhador: string;
  valor_diaria: number | null;
  valor_diaria_piscina: number | null;
  valor_diaria_obra: number | null;
  chave_pix: string | null;
  telefone: string | null;
  ativo: boolean;
}

export default function CadastrosPage() {
  const [aba, setAba] = useState<'obras' | 'funcionarios'>('obras');
  const [obras, setObras] = useState<ObraItem[]>([]);
  const [funcionarios, setFuncionarios] = useState<FuncionarioItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form Obra
  const [obraEditId, setObraEditId] = useState<string | null>(null);
  const [obraNome, setObraNome] = useState('');
  const [obraLocal, setObraLocal] = useState('');
  const [obraTipo, setObraTipo] = useState<'PISCINA' | 'OBRA_CIVIL'>('PISCINA');

  // Form Funcionário
  const [funcEditId, setFuncEditId] = useState<string | null>(null);
  const [funcNome, setFuncNome] = useState('');
  const [funcDiariaPiscina, setFuncDiariaPiscina] = useState('');
  const [funcDiariaObra, setFuncDiariaObra] = useState('');
  const [funcPix, setFuncPix] = useState('');
  const [funcTelefone, setFuncTelefone] = useState('');

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const [resObras, resFuncs] = await Promise.all([
        fetch('/api/obras', { cache: 'no-store' }),
        fetch('/api/funcionarios', { cache: 'no-store' }),
      ]);
      const dataObras = (await resObras.json()) as { obras?: ObraItem[] };
      const dataFuncs = (await resFuncs.json()) as { funcionarios?: FuncionarioItem[] };
      setObras(dataObras.obras || []);
      setFuncionarios(dataFuncs.funcionarios || []);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  const mostrarFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const limparFormObra = () => {
    setObraEditId(null);
    setObraNome('');
    setObraLocal('');
    setObraTipo('PISCINA');
  };

  const salvarObra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obraNome.trim()) return;
    setSalvando(true);
    try {
      const method = obraEditId ? 'PUT' : 'POST';
      const payload = obraEditId
        ? { id: obraEditId, nome: obraNome.trim(), local: obraLocal.trim(), tipo_obra: obraTipo }
        : { nome: obraNome.trim(), local: obraLocal.trim(), tipo_obra: obraTipo };

      const res = await fetch('/api/obras', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        alert(err.error || 'Erro ao salvar obra');
        return;
      }
      mostrarFeedback(obraEditId ? 'Obra atualizada com sucesso!' : 'Obra criada com sucesso!');
      limparFormObra();
      await carregarDados();
    } finally {
      setSalvando(false);
    }
  };

  const iniciarEdicaoObra = (o: ObraItem) => {
    setObraEditId(o.id);
    setObraNome(o.nome);
    setObraLocal(o.local || '');
    setObraTipo(o.tipo_obra === 'OBRA_CIVIL' ? 'OBRA_CIVIL' : 'PISCINA');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const limparFormFunc = () => {
    setFuncEditId(null);
    setFuncNome('');
    setFuncDiariaPiscina('');
    setFuncDiariaObra('');
    setFuncPix('');
    setFuncTelefone('');
  };

  const salvarFuncionario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!funcNome.trim()) return;
    setSalvando(true);
    try {
      const vPiscina = Number(funcDiariaPiscina) || 0;
      const vObra = Number(funcDiariaObra) || vPiscina;
      const method = funcEditId ? 'PUT' : 'POST';
      const payload = {
        ...(funcEditId ? { id: funcEditId } : {}),
        nome_trabalhador: funcNome.trim(),
        valor_diaria: vPiscina || vObra,
        valor_diaria_piscina: vPiscina,
        valor_diaria_obra: vObra,
        chave_pix: funcPix.trim() || null,
        telefone: funcTelefone.trim() || null,
        ativo: true,
      };

      const res = await fetch('/api/funcionarios', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        alert(err.error || 'Erro ao salvar funcionário');
        return;
      }
      mostrarFeedback(
        funcEditId ? 'Funcionário atualizado com sucesso!' : 'Funcionário cadastrado com sucesso!'
      );
      limparFormFunc();
      await carregarDados();
    } finally {
      setSalvando(false);
    }
  };

  const iniciarEdicaoFunc = (f: FuncionarioItem) => {
    setFuncEditId(f.id);
    setFuncNome(f.nome_trabalhador);
    setFuncDiariaPiscina(String(f.valor_diaria_piscina ?? f.valor_diaria ?? ''));
    setFuncDiariaObra(String(f.valor_diaria_obra ?? f.valor_diaria ?? ''));
    setFuncPix(f.chave_pix || '');
    setFuncTelefone(f.telefone || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Obras & Funcionários
          </h1>
          <p className="text-xs text-slate-500">
            Cadastro central da Jhoston Revest · Diárias de Piscina e Obra Civil
          </p>
        </div>
        <button
          type="button"
          onClick={() => void carregarDados()}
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
      <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
        <button
          type="button"
          onClick={() => setAba('obras')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            aba === 'obras'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Obras ({obras.length})
        </button>
        <button
          type="button"
          onClick={() => setAba('funcionarios')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            aba === 'funcionarios'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Funcionários ({funcionarios.length})
        </button>
      </div>

      {aba === 'obras' ? (
        <div className="space-y-6">
          {/* Formulário Obra */}
          <form
            onSubmit={salvarObra}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">
                {obraEditId ? 'Editar Obra' : 'Nova Obra'}
              </h2>
              {obraEditId && (
                <button
                  type="button"
                  onClick={limparFormObra}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Cancelar edição
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nome da Obra *
                </label>
                <input
                  type="text"
                  required
                  value={obraNome}
                  onChange={(e) => setObraNome(e.target.value)}
                  placeholder="Ex: PISCINA PORTO SEGURO"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Tipo (Define a tabela de diária)
                </label>
                <select
                  value={obraTipo}
                  onChange={(e) => setObraTipo(e.target.value as 'PISCINA' | 'OBRA_CIVIL')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="PISCINA">Piscina (Diária Piscina)</option>
                  <option value="OBRA_CIVIL">Obra Civil (Diária Obra)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Cidade / Local
                </label>
                <input
                  type="text"
                  value={obraLocal}
                  onChange={(e) => setObraLocal(e.target.value)}
                  placeholder="Ex: Porto Seguro - BA"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
            >
              {obraEditId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {salvando ? 'Salvando...' : obraEditId ? 'Salvar Alterações' : 'Criar Obra'}
            </button>
          </form>

          {/* Lista de Obras */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="divide-y divide-slate-100">
              {obras.map((o) => (
                <div
                  key={o.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        o.tipo_obra === 'OBRA_CIVIL'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      {o.tipo_obra === 'OBRA_CIVIL' ? (
                        <HardHat className="w-4 h-4" />
                      ) : (
                        <Waves className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-black text-slate-900 truncate">{o.nome}</p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            o.tipo_obra === 'OBRA_CIVIL'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {o.tipo_obra === 'OBRA_CIVIL' ? 'Obra Civil' : 'Piscina'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <Clock className="w-2.5 h-2.5" />
                          {o.status_obra === 'FINALIZADA' ? 'Finalizada' : 'Em Andamento'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {o.local || 'Canteiro Volante'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => iniciarEdicaoObra(o)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Formulário Funcionário */}
          <form
            onSubmit={salvarFuncionario}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">
                {funcEditId ? 'Editar Funcionário' : 'Novo Funcionário'}
              </h2>
              {funcEditId && (
                <button
                  type="button"
                  onClick={limparFormFunc}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Cancelar edição
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  required
                  value={funcNome}
                  onChange={(e) => setFuncNome(e.target.value)}
                  placeholder="Ex: Gil"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Diária Piscina (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={funcDiariaPiscina}
                  onChange={(e) => setFuncDiariaPiscina(e.target.value)}
                  placeholder="400"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Diária Obra Civil (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={funcDiariaObra}
                  onChange={(e) => setFuncDiariaObra(e.target.value)}
                  placeholder="230"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Chave PIX
                </label>
                <input
                  type="text"
                  value={funcPix}
                  onChange={(e) => setFuncPix(e.target.value)}
                  placeholder="CPF, Celular ou E-mail"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  WhatsApp / Telefone
                </label>
                <input
                  type="text"
                  value={funcTelefone}
                  onChange={(e) => setFuncTelefone(e.target.value)}
                  placeholder="5524999999999"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
            >
              {funcEditId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {salvando
                ? 'Salvando...'
                : funcEditId
                  ? 'Salvar Alterações'
                  : 'Cadastrar Funcionário'}
            </button>
          </form>

          {/* Tabela de Funcionários */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500">
                  <th className="py-3 px-4">Funcionário</th>
                  <th className="py-3 px-4 text-right">Diária Piscina</th>
                  <th className="py-3 px-4 text-right">Diária Obra</th>
                  <th className="py-3 px-4">Chave PIX</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {funcionarios.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{f.nome_trabalhador}</td>
                    <td className="py-3 px-4 text-right font-bold text-sky-700 tabular-nums">
                      R$ {Number(f.valor_diaria_piscina ?? f.valor_diaria ?? 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-amber-700 tabular-nums">
                      R$ {Number(f.valor_diaria_obra ?? f.valor_diaria ?? 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                      {f.chave_pix || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => iniciarEdicaoFunc(f)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
