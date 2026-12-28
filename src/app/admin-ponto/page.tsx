'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  HelpCircle,
  Lock,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  formatarDataBR,
  formatarMoedaBR,
  montarLinkWaMe,
  SUBCATEGORIAS_DESPESA_V3,
  type SubcategoriaDespesaV3,
  type TipoDiariaV3,
  type TipoServicoObra,
} from '@/lib/gadapPontoDomain';
import type {
  AdminPontoItemDTO,
  AdminResponseDTO,
  AdminValeDTO,
  ConfigEmployeeDTO,
  ConfigGetResponseDTO,
  FechamentoGetResponseDTO,
} from '@/lib/gadapApiContracts';

function getHojeISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

function getInicioMesISO(): string {
  const hoje = getHojeISO();
  return `${hoje.slice(0, 7)}-01`;
}

function baixarCsv(nomeArquivo: string, cabecalhos: string[], linhas: Array<Array<string | number>>) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const conteudo =
    '\uFEFF' +
    [cabecalhos.map(esc).join(';'), ...linhas.map((l) => l.map(esc).join(';'))].join('\r\n');
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPontoPage() {
  const [aba, setAba] = useState<'fila' | 'fechar' | 'extratos' | 'lancar' | 'config'>('fila');
  const [dataConsolidado, setDataConsolidado] = useState(getHojeISO);
  const [adminData, setAdminData] = useState<AdminResponseDTO | null>(null);
  const [fechData, setFechData] = useState<FechamentoGetResponseDTO | null>(null);
  const [cfgData, setCfgData] = useState<ConfigGetResponseDTO | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Modais da Aba Fila
  const [modalConsolidado, setModalConsolidado] = useState(false);
  const [modoConsolidado, setModoConsolidado] = useState<'DIRETORIA' | 'OPERACIONAL'>('DIRETORIA');
  const [bonusItem, setBonusItem] = useState<AdminPontoItemDTO | null>(null);
  const [bonusMult, setBonusMult] = useState('2');
  const [bonusAbono, setBonusAbono] = useState('0');
  const [bonusMotivo, setBonusMotivo] = useState('');
  const [excecaoVale, setExcecaoVale] = useState<AdminValeDTO | null>(null);
  const [excecaoValor, setExcecaoValor] = useState('');
  const [excecaoMotivo, setExcecaoMotivo] = useState('');

  // Filtros Aba Fechar & Extratos
  const [filtroObra, setFiltroObra] = useState('');
  const [filtroEmp, setFiltroEmp] = useState('');
  const [filtroInicio, setFiltroInicio] = useState(getInicioMesISO);
  const [filtroFim, setFiltroFim] = useState(getHojeISO);
  const [incVales, setIncVales] = useState(false);
  const [incAdiant, setIncAdiant] = useState(false);
  const [incEmp, setIncEmp] = useState(false);
  const [relatorioTipo, setRelatorioTipo] = useState<'bancario' | 'obra' | 'colaborador' | 'caixinha'>('bancario');

  // Aba Lançar Admin
  const [lanObraId, setLanObraId] = useState('');
  const [lanEmpId, setLanEmpId] = useState('');
  const [lanData, setLanData] = useState(getHojeISO);
  const [lanTipo, setLanTipo] = useState<TipoDiariaV3>('NORMAL');
  const [lanSubcat, setLanSubcat] = useState<SubcategoriaDespesaV3>('COMBUSTIVEL');
  const [lanValor, setLanValor] = useState('');
  const [lanMotivo, setLanMotivo] = useState('');

  // Acerto de Caixinha / PIX de Reembolso
  const [caixResp, setCaixResp] = useState('Peu');
  const [caixTipo, setCaixTipo] = useState<
    'SAIDA_ADIANTAMENTO' | 'PRESTACAO_NOTA' | 'DEVOLUCAO' | 'REEMBOLSO_DIFERENCA'
  >('SAIDA_ADIANTAMENTO');
  const [caixCriadoPor, setCaixCriadoPor] = useState('Patrícia');
  const [caixValor, setCaixValor] = useState('');
  const [caixDesc, setCaixDesc] = useState('');
  const [salvandoCaixinha, setSalvandoCaixinha] = useState(false);
  const [acaoEmAndamentoId, setAcaoEmAndamentoId] = useState<string | null>(null);

  // Aba Config
  const [pixRevelados, setPixRevelados] = useState<Record<string, string>>({});
  const [obraFormNome, setObraFormNome] = useState('');
  const [obraFormCidade, setObraFormCidade] = useState('');
  const [obraFormTipo, setObraFormTipo] = useState<TipoServicoObra>('PISCINA');

  const avisar = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const qFech = new URLSearchParams({
        worksite_id: filtroObra,
        employee_id: filtroEmp,
        inicio: filtroInicio,
        fim: filtroFim,
        incluir_vales: incVales ? '1' : '0',
        incluir_adiant: incAdiant ? '1' : '0',
        incluir_emprestimo: incEmp ? '1' : '0',
      });
      const [rAdm, rFech, rCfg] = await Promise.all([
        fetch(`/api/gadap/admin?data=${encodeURIComponent(dataConsolidado)}`, { cache: 'no-store' }),
        fetch(`/api/gadap/fechamento?${qFech.toString()}`, { cache: 'no-store' }),
        fetch('/api/gadap/config', { cache: 'no-store' }),
      ]);
      if (rAdm.ok) setAdminData((await rAdm.json()) as AdminResponseDTO);
      if (rFech.ok) setFechData((await rFech.json()) as FechamentoGetResponseDTO);
      if (rCfg.ok) {
        const cfg = (await rCfg.json()) as ConfigGetResponseDTO;
        setCfgData(cfg);
        if (!lanObraId && cfg.worksites.length) setLanObraId(cfg.worksites[0].id);
        if (!lanEmpId && cfg.employees.length) setLanEmpId(cfg.employees[0].id);
      }
    } catch {
      setErro('Erro ao carregar painel administrativo.');
    } finally {
      setCarregando(false);
    }
  }, [dataConsolidado, filtroObra, filtroEmp, filtroInicio, filtroFim, incVales, incAdiant, incEmp, lanObraId, lanEmpId]);

  useEffect(() => {
    void carregarTudo();
  }, [carregarTudo]);

  const patchAdmin = async (payload: Record<string, unknown>, okMsg: string) => {
    const idLock = typeof payload.id === 'string' ? payload.id : null;
    if (idLock && acaoEmAndamentoId === idLock) return false;
    if (idLock) setAcaoEmAndamentoId(idLock);
    try {
      const res = await fetch('/api/gadap/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, autor: 'Patrícia', perfil: 'OWNER' }),
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErro(d.error || 'Erro ao executar ação.');
        return false;
      }
      avisar(okMsg);
      await carregarTudo();
      return true;
    } finally {
      if (idLock) setAcaoEmAndamentoId(null);
    }
  };

  const aplicarBonificacao = async () => {
    if (!bonusItem) return;
    if (bonusMotivo.trim().length < 3) {
      setErro('Informe o motivo obrigatório da bonificação.');
      return;
    }
    const ok = await patchAdmin(
      {
        entidade: 'PONTO_ITEM',
        id: bonusItem.id,
        acao: 'BONIFICACAO',
        multiplicador_bonificacao: Number(bonusMult || 1),
        abono_bonificacao: Number(bonusAbono || 0),
        motivo_bonificacao: bonusMotivo.trim(),
      },
      `Bonificação aplicada em ${bonusItem.employee_nome}!`
    );
    if (ok) {
      setBonusItem(null);
      setBonusMotivo('');
    }
  };

  const salvarExcecaoVale = async () => {
    if (!excecaoVale) return;
    const ok = await patchAdmin(
      {
        entidade: 'VALE',
        id: excecaoVale.id,
        acao: 'EXCECAO',
        valor_final: Number(excecaoValor),
        motivo_excecao: excecaoMotivo.trim(),
      },
      `Exceção registrada no vale de ${excecaoVale.employee_nome}!`
    );
    if (ok) {
      setExcecaoVale(null);
      setExcecaoMotivo('');
    }
  };

  const confirmarFechamentoParcial = async () => {
    if (
      !window.confirm(
        'Confirmar Fechamento Parcial? Os itens selecionados serão congelados como FECHADO e a obra continuará ATIVA.'
      )
    ) {
      return;
    }
    const res = await fetch('/api/gadap/fechamento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        worksite_id: filtroObra || null,
        periodo_inicio: filtroInicio,
        periodo_fim: filtroFim,
        incluir_vales: incVales,
        incluir_adiant_formais: incAdiant,
        incluir_parcelas_emprestimo: incEmp,
        fechado_por: 'Patrícia',
      }),
    });
    const d = (await res.json()) as { ok?: boolean; total_liquido?: number; error?: string };
    if (!res.ok) {
      setErro(d.error || 'Erro ao fechar período.');
      return;
    }
    avisar(`Fechamento parcial concluído! Líquido: ${formatarMoedaBR(Number(d.total_liquido || 0))}`);
    await carregarTudo();
  };

  const capturarGpsObra = (obraId: string, obraNome: string, tipoServico: TipoServicoObra) => {
    if (!navigator.geolocation) {
      setErro('Geolocalização não suportada neste navegador.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await fetch('/api/gadap/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entidade: 'WORKSITE',
            id: obraId,
            nome: obraNome,
            tipo_servico: tipoServico,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            raio_metros: 300,
          }),
        });
        if (res.ok) {
          avisar(`GPS capturado para ${obraNome}!`);
          await carregarTudo();
        }
      },
      () => setErro('Permissão de GPS negada ou indisponível.')
    );
  };

  const revelarPix = async (emp: ConfigEmployeeDTO) => {
    const res = await fetch('/api/gadap/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entidade: 'REVELAR_PIX', employee_id: emp.id, autor: 'Patrícia', perfil: 'OWNER' }),
    });
    const d = (await res.json()) as { chave_pix?: string | null };
    setPixRevelados((prev) => ({
      ...prev,
      [emp.id]: d.chave_pix || 'Não cadastrada',
    }));
    avisar(`Chave PIX de ${emp.nome} revelada (ação gravada em auditoria).`);
  };

  const criarObra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obraFormNome.trim()) return;
    const res = await fetch('/api/gadap/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entidade: 'WORKSITE',
        nome: obraFormNome.trim(),
        cidade: obraFormCidade.trim() || null,
        tipo_servico: obraFormTipo,
        status: 'ATIVA',
      }),
    });
    if (res.ok) {
      setObraFormNome('');
      setObraFormCidade('');
      avisar('Obra criada com sucesso!');
      await carregarTudo();
    }
  };

  const lancarPontoAdmin = async () => {
    const res = await fetch('/api/gadap/campo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        acao: 'PONTO',
        worksite_id: lanObraId,
        work_date: lanData,
        lancado_por: 'Patrícia (Admin)',
        itens: [{ employee_id: lanEmpId, tipo_diaria: lanTipo, fator_diaria: lanTipo === 'MEIO_DIA' ? 0.5 : 1.0 }],
      }),
    });
    const d = (await res.json()) as { codigo_curto?: string; error?: string };
    if (!res.ok) {
      setErro(d.error || 'Erro ao lançar ponto.');
      return;
    }
    avisar(`Ponto lançado (${d.codigo_curto})!`);
    await carregarTudo();
  };

  const lancarDespesaAdmin = async () => {
    if (!Number(lanValor) || !lanMotivo.trim()) {
      setErro('Informe valor e motivo para lançar a despesa.');
      return;
    }
    const res = await fetch('/api/gadap/campo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        acao: 'PEDIDO',
        worksite_id: lanObraId || null,
        tipo_pedido: 'REEMBOLSO',
        subcategoria: lanSubcat,
        request_date: lanData,
        solicitado_por: 'Patrícia (Admin)',
        valor: Number(lanValor),
        motivo: lanMotivo.trim(),
      }),
    });
    if (res.ok) {
      setLanValor('');
      setLanMotivo('');
      avisar('Despesa lançada na fila!');
      await carregarTudo();
    }
  };

  const registrarMovimentoCaixinha = async () => {
    setErro(null);
    const val = Number(caixValor);
    if (!caixResp.trim() || !Number.isFinite(val) || val <= 0 || caixDesc.trim().length < 3) {
      setErro('Informe responsável, valor maior que zero e descrição (mín. 3 caracteres).');
      return;
    }
    if (salvandoCaixinha) return;
    setSalvandoCaixinha(true);
    try {
      const res = await fetch('/api/gadap/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          acao: 'MOVIMENTO_CAIXINHA',
          responsavel_nome: caixResp.trim(),
          tipo_movimento: caixTipo,
          valor: val,
          descricao: caixDesc.trim(),
          criado_por: caixCriadoPor,
        }),
      });
      const d = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErro(d.error || 'Erro ao registrar movimento no caixinha.');
        return;
      }
      setCaixValor('');
      setCaixDesc('');
      avisar(`Movimento de ${formatarMoedaBR(val)} registrado no caixinha de ${caixResp.trim()}!`);
      await carregarTudo();
    } finally {
      setSalvandoCaixinha(false);
    }
  };

  const totaisExtrato = useMemo(() => {
    const linhas = fechData?.extratoBancario || [];
    const creditos = linhas.reduce((a, l) => a + l.credito, 0);
    const debitos = linhas.reduce((a, l) => a + l.debito, 0);
    return { creditos, debitos, saldo: creditos - debitos };
  }, [fechData]);

  const exportarCsvAtual = () => {
    if (!fechData) return;
    if (relatorioTipo === 'bancario') {
      baixarCsv(
        'gadap-extrato-bancario.csv',
        ['Data', 'Obra', 'Histórico', 'Código', 'Débito', 'Crédito', 'Saldo', 'Status'],
        fechData.extratoBancario.map((l) => [
          formatarDataBR(l.data),
          l.obra,
          l.historico,
          l.codigo,
          l.debito.toFixed(2),
          l.credito.toFixed(2),
          l.saldo.toFixed(2),
          l.status,
        ])
      );
    } else if (relatorioTipo === 'obra') {
      baixarCsv(
        'gadap-relatorio-obras.csv',
        ['Obra', 'Serviço', 'Dias', 'Confirmadas', 'Aguardando', 'Bonificações', 'Despesas', 'Total'],
        fechData.relatorioObras.map((o) => [
          o.obra_nome,
          o.tipo_servico,
          o.dias,
          o.diariasConfirmadas.toFixed(2),
          o.diariasAguardando.toFixed(2),
          o.bonificacoes.toFixed(2),
          o.despesasTotal.toFixed(2),
          o.total.toFixed(2),
        ])
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 pb-24 print:bg-white print:text-black">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="w-3 h-3" /> GADAP Ponto diário v3.0 • Admin
            </span>
            <h1 className="text-2xl font-black tracking-tight text-white mt-1">
              Central Administrativa — Jhoston Revest
            </h1>
            <p className="text-xs text-slate-400">
              Fila Única, Bonificação Eventual Auditada, Fechamento Parcial e Extrato Bancário
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('gadap:open-command-palette'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Abrir busca rápida (Ctrl + K)"
            >
              <Search className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Ctrl + K</span>
            </button>
            <Link
              href="/ajuda"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-800"
              title="Abrir Central de Ajuda"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Ajuda</span>
            </Link>
            <button
              type="button"
              onClick={() => setModalConsolidado(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Consolidado do Dia
            </button>
            <button
              type="button"
              onClick={() => void carregarTudo()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </div>
        )}
        {erro && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2 print:hidden">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {erro}
            <button type="button" onClick={() => setErro(null)} className="ml-auto cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 5 Abas Administrativas */}
        <div className="inline-flex p-1 rounded-2xl bg-slate-900 border border-slate-800 flex-wrap gap-1 print:hidden">
          {(
            [
              { id: 'fila', label: '1. Fila', icon: ClipboardList },
              { id: 'fechar', label: '2. Fechar', icon: Lock },
              { id: 'extratos', label: '3. Extratos', icon: FileSpreadsheet },
              { id: 'lancar', label: '4. Lançar', icon: Plus },
              { id: 'config', label: '5. Config', icon: Settings },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAba(t.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  aba === t.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ABA 1 — FILA ÚNICA + 7 KPIs */}
        {aba === 'fila' && adminData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {[
                { label: 'Pontos agu.', val: adminData.kpis.pontosAguardando, cor: 'text-amber-300' },
                { label: 'Fotos pend.', val: adminData.kpis.fotosPendentes, cor: 'text-sky-300' },
                { label: 'Vales fila', val: adminData.kpis.valesFila, cor: 'text-emerald-300' },
                { label: 'Vales exceção', val: adminData.kpis.valesExcecao, cor: 'text-rose-300' },
                { label: 'Notas pend.', val: adminData.kpis.notasPendentes, cor: 'text-amber-300' },
                { label: 'Exige Joabson', val: adminData.kpis.exigeJoabson, cor: 'text-rose-400' },
                { label: 'Bloq. >1,0', val: adminData.kpis.bloqueiosDia, cor: 'text-rose-300' },
              ].map((k) => (
                <div key={k.label} className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400">{k.label}</p>
                  <p className={`text-2xl font-black tabular-nums mt-0.5 ${k.cor}`}>{k.val}</p>
                </div>
              ))}
            </div>

            {/* Pontos na Fila */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-black text-white">
                  Pontos Diários ({adminData.filaPontos.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                      <th className="py-2.5 px-3">Data / Cód.</th>
                      <th className="py-2.5 px-3">Colaborador / Obra</th>
                      <th className="py-2.5 px-3">Tipo / Jornada</th>
                      <th className="py-2.5 px-3 text-right">Base</th>
                      <th className="py-2.5 px-3 text-right">Final (c/ Bônus)</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {adminData.filaPontos.slice(0, 50).map((p) => (
                      <tr key={p.id} className="hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 tabular-nums">
                          <div className="font-bold text-slate-200">{formatarDataBR(p.work_date)}</div>
                          <div className="text-[10px] text-emerald-400">{p.codigo_curto}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-black text-white">{p.employee_nome}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.obra_nome} ({p.tipo_servico})
                            {p.fotos_urls && p.fotos_urls.length > 0 && (
                              <span className="ml-2 inline-flex gap-1.5">
                                {p.fotos_urls.map((fu, idx) => (
                                  <a
                                    key={idx}
                                    href={fu.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sky-400 hover:underline font-bold"
                                  >
                                    Foto {fu.tipo}
                                  </a>
                                ))}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold">{p.tipo_diaria}</span> · {p.fator_diaria.toFixed(1)}
                          {p.multiplicador_bonificacao > 1 && (
                            <span className="ml-1.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                              {p.multiplicador_bonificacao}×
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-300">
                          {formatarMoedaBR(p.valor_base)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-black text-emerald-300">
                          {formatarMoedaBR(p.valor_congelado)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                          {p.status !== 'FECHADO' && (
                            <>
                              <button
                                type="button"
                                onClick={() => void patchAdmin({ entidade: 'PONTO_ITEM', id: p.id, acao: 'CONFIRMAR' }, 'Ponto confirmado!')}
                                className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
                              >
                                <Check className="w-3 h-3 inline" /> OK
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBonusItem(p);
                                  setBonusMult(String(p.multiplicador_bonificacao || 2));
                                  setBonusAbono(String(p.abono_bonificacao || 0));
                                  setBonusMotivo(p.motivo_bonificacao || '');
                                }}
                                className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold text-[10px] cursor-pointer"
                              >
                                Bônus
                              </button>
                              <button
                                type="button"
                                onClick={() => void patchAdmin({ entidade: 'PONTO_ITEM', id: p.id, acao: 'RECUSAR' }, 'Ponto recusado.')}
                                className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-[10px] cursor-pointer"
                              >
                                Recusar
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Vales e Pedidos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <h3 className="text-sm font-black text-white">
                  Vales ({adminData.filaVales.length})
                </h3>
                {adminData.filaVales.length === 0 && (
                  <p className="text-xs text-slate-500">Nenhum vale na fila.</p>
                )}
                {adminData.filaVales.slice(0, 20).map((v) => (
                  <div key={v.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-black text-white">
                        {v.employee_nome} • <span className="text-emerald-400">{formatarMoedaBR(v.valor_final)}</span>
                        {v.excecao && <span className="ml-1.5 text-[10px] text-rose-300 font-black">EXCEÇÃO</span>}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {v.codigo_curto} • {formatarDataBR(v.request_date)} • {v.status}
                      </p>
                    </div>
                    {v.status !== 'FECHADO' && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setExcecaoVale(v);
                            setExcecaoValor(String(v.valor_final));
                            setExcecaoMotivo(v.motivo_excecao || '');
                          }}
                          className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                        >
                          Exceção
                        </button>
                        <button
                          type="button"
                          onClick={() => void patchAdmin({ entidade: 'VALE', id: v.id, acao: 'PAGAR' }, 'Vale marcado como PAGO!')}
                          className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold cursor-pointer"
                        >
                          Pagar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <h3 className="text-sm font-black text-white">
                  Reembolsos & Adiantamentos ({adminData.filaPedidos.length})
                </h3>
                {adminData.filaPedidos.length === 0 && (
                  <p className="text-xs text-slate-500">Nenhum pedido na fila.</p>
                )}
                {adminData.filaPedidos.slice(0, 20).map((ped) => (
                  <div key={ped.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-black text-white truncate">
                        {ped.tipo_pedido} • {formatarMoedaBR(ped.valor)}
                        {ped.exige_aprovacao_dono && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                            Exige Joabson
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {ped.codigo_curto} • {ped.solicitado_por} • {ped.obra_nome} • {ped.motivo} •{' '}
                        <span className="font-bold text-slate-300">{ped.status}</span>
                        {ped.tipo_pedido === 'ADIANT_VIAGEM' && (
                          <span className="ml-1.5 text-amber-300 font-bold">
                            Nota: {ped.prestacao_status}
                          </span>
                        )}
                        {ped.nota_url && (
                          <a
                            href={ped.nota_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 text-sky-400 hover:underline font-bold"
                          >
                            Ver Nota
                          </a>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {ped.status === 'AGUARDANDO' && (
                        <button
                          type="button"
                          disabled={acaoEmAndamentoId === ped.id}
                          onClick={() => void patchAdmin({ entidade: 'PEDIDO', id: ped.id, acao: 'PAGAR' }, 'Pedido pago!')}
                          className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Pagar
                        </button>
                      )}
                      {ped.tipo_pedido === 'ADIANT_VIAGEM' && ped.prestacao_status !== 'CONFERIDA' && (
                        <button
                          type="button"
                          disabled={acaoEmAndamentoId === ped.id}
                          onClick={() => void patchAdmin({ entidade: 'PEDIDO', id: ped.id, acao: 'CONFERIR_NOTA' }, 'Nota conferida e abatida no caixinha!')}
                          className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Baixar / Conferir Nota
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ABA 2 — FECHAMENTO PARCIAL FLEXÍVEL */}
        {aba === 'fechar' && fechData && (
          <div className="space-y-5">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={filtroObra}
                  onChange={(e) => setFiltroObra(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                >
                  <option value="">Todas as obras</option>
                  {cfgData?.worksites.map((w) => (
                    <option key={w.id} value={w.id}>{w.nome}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={filtroInicio}
                  onChange={(e) => setFiltroInicio(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                />
                <input
                  type="date"
                  value={filtroFim}
                  onChange={(e) => setFiltroFim(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-bold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={incVales} onChange={(e) => setIncVales(e.target.checked)} className="accent-emerald-500" />
                  Abater vales em aberto
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={incAdiant} onChange={(e) => setIncAdiant(e.target.checked)} className="accent-emerald-500" />
                  Abater adiantamentos formais
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={incEmp} onChange={(e) => setIncEmp(e.target.checked)} className="accent-emerald-500" />
                  Abater parcela empréstimo
                </label>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-center justify-between flex-wrap gap-2">
                <span>
                  Pendências (não bloqueiam): {fechData.pendencias.pontosAguardando} ponto(s) aguardando • {fechData.pendencias.fotosPendentes} foto(s) pendente(s) • {fechData.pendencias.valesAguardando} vale(s) aguardando
                </span>
                <button
                  type="button"
                  onClick={() => void confirmarFechamentoParcial()}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Confirmar Fechamento Parcial
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                    <th className="py-2.5 px-3">Colaborador</th>
                    <th className="py-2.5 px-3 text-center">Dias</th>
                    <th className="py-2.5 px-3 text-right">Só Diárias</th>
                    <th className="py-2.5 px-3 text-right">c/ Vales</th>
                    <th className="py-2.5 px-3 text-right">c/ Vales + Emp.</th>
                    <th className="py-2.5 px-3 text-right">Líquido Selecionado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {fechData.previaFechamento.map((it) => (
                    <tr key={it.employee_id}>
                      <td className="py-2.5 px-3 font-black text-white">{it.employee_nome}</td>
                      <td className="py-2.5 px-3 text-center tabular-nums">{it.dias}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(it.cenarios.soDiarias)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(it.cenarios.comVales)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(it.cenarios.comValesEEmprestimo)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-black text-emerald-300">
                        {formatarMoedaBR(it.liquido)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA 3 — EXTRATOS (4 RELATÓRIOS + PDF A4 + CSV ;) */}
        {aba === 'extratos' && fechData && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'bancario', label: '1. Extrato Bancário' },
                    { id: 'obra', label: '2. Por Obra' },
                    { id: 'colaborador', label: '3. Por Colaborador' },
                    { id: 'caixinha', label: '4. Caixinha' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRelatorioTipo(r.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      relatorioTipo === r.id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportarCsvAtual}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV (Excel)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir / PDF A4
                </button>
              </div>
            </div>

            {relatorioTipo === 'bancario' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto print:border-slate-300 print:bg-white">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2 print:border-slate-300">
                  <div>
                    <h2 className="text-sm font-black text-white print:text-black">
                      GADAP PONTO DIÁRIO — EXTRATO DE CONTA CORRENTE
                    </h2>
                    <p className="text-[11px] text-slate-400 print:text-slate-600">
                      Período: {formatarDataBR(filtroInicio)} a {formatarDataBR(filtroFim)}
                    </p>
                  </div>
                  <div className="flex gap-4 text-xs tabular-nums">
                    <span className="text-rose-400 font-bold">Débitos: {formatarMoedaBR(totaisExtrato.debitos)}</span>
                    <span className="text-emerald-400 font-bold">Créditos: {formatarMoedaBR(totaisExtrato.creditos)}</span>
                    <span className="text-white font-black print:text-black">Saldo: {formatarMoedaBR(totaisExtrato.saldo)}</span>
                  </div>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black print:bg-slate-100 print:text-black">
                      <th className="py-2.5 px-3">Data</th>
                      <th className="py-2.5 px-3">Obra</th>
                      <th className="py-2.5 px-3">Histórico / #ID</th>
                      <th className="py-2.5 px-3 text-right">Débito (−)</th>
                      <th className="py-2.5 px-3 text-right">Crédito (+)</th>
                      <th className="py-2.5 px-3 text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 print:divide-slate-200">
                    {fechData.extratoBancario.map((l, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 tabular-nums">{formatarDataBR(l.data)}</td>
                        <td className="py-2 px-3">{l.obra}</td>
                        <td className="py-2 px-3">
                          {l.historico} <span className="text-[10px] text-emerald-400 print:text-emerald-700">{l.codigo}</span>
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-rose-400">
                          {l.debito > 0 ? formatarMoedaBR(l.debito) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-emerald-400">
                          {l.credito > 0 ? formatarMoedaBR(l.credito) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-black">
                          {formatarMoedaBR(l.saldo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {relatorioTipo === 'obra' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                      <th className="py-2.5 px-3">Obra</th>
                      <th className="py-2.5 px-3 text-center">Dias</th>
                      <th className="py-2.5 px-3 text-right">Confirmadas</th>
                      <th className="py-2.5 px-3 text-right">Aguardando</th>
                      <th className="py-2.5 px-3 text-right">Despesas</th>
                      <th className="py-2.5 px-3 text-right">Custo Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {fechData.relatorioObras.map((o) => (
                      <tr key={o.worksite_id}>
                        <td className="py-2.5 px-3 font-black text-white">{o.obra_nome} ({o.tipo_servico})</td>
                        <td className="py-2.5 px-3 text-center tabular-nums">{o.dias}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(o.diariasConfirmadas)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-amber-300">{formatarMoedaBR(o.diariasAguardando)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(o.despesasTotal)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-black text-emerald-300">{formatarMoedaBR(o.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {relatorioTipo === 'caixinha' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {fechData.relatorioCaixinha.map((c) => {
                    const zerado = Math.abs(c.saldoEmMaos) < 0.01;
                    const positivo = c.saldoEmMaos >= 0.01;
                    return (
                      <div key={c.responsavel} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-black text-white">
                            <Wallet className="w-4 h-4 text-emerald-400" />
                            {c.responsavel}
                          </div>
                          {zerado ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                              ZERADO
                            </span>
                          ) : positivo ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black">
                              Troco em mãos
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black">
                              A reembolsar
                            </span>
                          )}
                        </div>
                        <p className="text-slate-400">PIX Enviados (Empresa): <strong className="text-emerald-300 tabular-nums">{formatarMoedaBR(c.saidas)}</strong></p>
                        <p className="text-slate-400">Notas Comprovadas: <strong className="text-white tabular-nums">{formatarMoedaBR(c.notasPrestadas)}</strong></p>
                        <p className="text-slate-400">Devoluções: <strong className="text-sky-300 tabular-nums">{formatarMoedaBR(c.devolucoes)}</strong></p>
                        <p className="text-slate-400">
                          Saldo em Mãos:{' '}
                          <strong className={`tabular-nums ${zerado ? 'text-emerald-300' : positivo ? 'text-amber-300' : 'text-rose-300'}`}>
                            {formatarMoedaBR(c.saldoEmMaos)}
                          </strong>
                        </p>
                        <p className="text-[11px] text-rose-300">{c.pendentesNota} nota(s) pendente(s)</p>
                        <button
                          type="button"
                          onClick={() => {
                            setCaixResp(c.responsavel);
                            setAba('lancar');
                          }}
                          className="w-full mt-1 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-black cursor-pointer print:hidden"
                        >
                          + Lançar PIX / Acertar
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Extrato de Movimentações do Caixinha */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                  <div className="p-4 border-b border-slate-800">
                    <h3 className="text-sm font-black text-white">
                      Extrato de Movimentações do Caixinha ({fechData.movimentosCaixinha?.length || 0})
                    </h3>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                        <th className="py-2.5 px-3">Data / Hora</th>
                        <th className="py-2.5 px-3">Responsável</th>
                        <th className="py-2.5 px-3">Tipo</th>
                        <th className="py-2.5 px-3">Descrição</th>
                        <th className="py-2.5 px-3">Criado por</th>
                        <th className="py-2.5 px-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {(fechData.movimentosCaixinha || []).map((m) => {
                        const entrada =
                          m.tipo_movimento === 'SAIDA_ADIANTAMENTO' ||
                          m.tipo_movimento === 'REEMBOLSO_DIFERENCA';
                        const labelTipo =
                          m.tipo_movimento === 'SAIDA_ADIANTAMENTO'
                            ? 'PIX Enviado (+)'
                            : m.tipo_movimento === 'REEMBOLSO_DIFERENCA'
                              ? 'PIX Diferença (+)'
                              : m.tipo_movimento === 'PRESTACAO_NOTA'
                                ? 'Nota Comprovada (−)'
                                : 'Devolução Troco (−)';
                        return (
                          <tr key={m.id}>
                            <td className="py-2 px-3 tabular-nums text-slate-300 whitespace-nowrap">
                              {new Date(m.created_at).toLocaleString('pt-BR', {
                                timeZone: 'America/Sao_Paulo',
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-2 px-3 font-black text-white">{m.responsavel_nome}</td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  entrada
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-sky-500/15 text-sky-300'
                                }`}
                              >
                                {labelTipo}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-slate-300">{m.descricao}</td>
                            <td className="py-2 px-3 text-slate-400">{m.criado_por}</td>
                            <td
                              className={`py-2 px-3 text-right tabular-nums font-black whitespace-nowrap ${
                                entrada ? 'text-emerald-300' : 'text-sky-300'
                              }`}
                            >
                              {entrada ? '+' : '−'} {formatarMoedaBR(m.valor)}
                            </td>
                          </tr>
                        );
                      })}
                      {(fechData.movimentosCaixinha || []).length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-500">
                            Nenhuma movimentação registrada no caixinha ainda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {relatorioTipo === 'colaborador' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                      <th className="py-2.5 px-3">Colaborador</th>
                      <th className="py-2.5 px-3 text-center">Dias</th>
                      <th className="py-2.5 px-3 text-right">Bruto Diárias</th>
                      <th className="py-2.5 px-3 text-right">Bonificações</th>
                      <th className="py-2.5 px-3 text-right">Vales</th>
                      <th className="py-2.5 px-3 text-right">Saldo Empréstimo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {fechData.previaFechamento.map((it) => (
                      <tr key={it.employee_id}>
                        <td className="py-2.5 px-3 font-black text-white">{it.employee_nome}</td>
                        <td className="py-2.5 px-3 text-center tabular-nums">{it.dias}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(it.brutoDiarias)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-amber-300">{formatarMoedaBR(it.bonificacoes)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-rose-400">{formatarMoedaBR(it.vales)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatarMoedaBR(it.saldoEmprestimoRestante)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ABA 4 — LANÇAR ADMIN */}
        {aba === 'lancar' && cfgData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-black text-white">Lançar Ponto Retroativo</h2>
              <select value={lanObraId} onChange={(e) => setLanObraId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs">
                {cfgData.worksites.map((w) => <option key={w.id} value={w.id}>{w.nome}</option>)}
              </select>
              <select value={lanEmpId} onChange={(e) => setLanEmpId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs">
                {cfgData.employees.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={lanData} onChange={(e) => setLanData(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs" />
                <select value={lanTipo} onChange={(e) => setLanTipo(e.target.value as TipoDiariaV3)} className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs">
                  <option value="NORMAL">Normal (1,0)</option>
                  <option value="MEIO_DIA">Meio dia (0,5)</option>
                  <option value="CHUVA">Chuva (1,0)</option>
                  <option value="VIAGEM">Viagem (1,0)</option>
                  <option value="OBRA_FINALIZADA">Obra finalizada (1,0)</option>
                </select>
              </div>
              <button type="button" onClick={() => void lancarPontoAdmin()} className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer">
                Salvar Ponto Admin
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-black text-white">Lançar Despesa / Caixinha</h2>
              <select value={lanSubcat} onChange={(e) => setLanSubcat(e.target.value as SubcategoriaDespesaV3)} className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs">
                {SUBCATEGORIAS_DESPESA_V3.map((c) => <option key={c.codigo} value={c.codigo}>{c.label}</option>)}
              </select>
              <input type="number" step="0.01" placeholder="Valor (R$)" value={lanValor} onChange={(e) => setLanValor(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs tabular-nums" />
              <input type="text" placeholder="Motivo / descrição" value={lanMotivo} onChange={(e) => setLanMotivo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs" />
              <button type="button" onClick={() => void lancarDespesaAdmin()} className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer">
                Salvar Despesa
              </button>
            </div>

            <div className="md:col-span-2 bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-black text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  Registrar PIX Enviado / Acertar Caixinha (Patrícia / Joabson)
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Lance aqui o PIX enviado para cobrir reembolsos, suprir o caixinha, abater notas comprovadas ou registrar devolução de troco.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Responsável</label>
                  <select
                    value={caixResp}
                    onChange={(e) => setCaixResp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                  >
                    <option value="Peu">Peu</option>
                    <option value="Gil">Gil</option>
                    <option value="Manoel">Manoel</option>
                    {cfgData.employees.map((e) => (
                      <option key={e.id} value={e.nome}>{e.nome}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Tipo de Movimento</label>
                  <select
                    value={caixTipo}
                    onChange={(e) =>
                      setCaixTipo(
                        e.target.value as
                          | 'SAIDA_ADIANTAMENTO'
                          | 'PRESTACAO_NOTA'
                          | 'DEVOLUCAO'
                          | 'REEMBOLSO_DIFERENCA'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                  >
                    <option value="SAIDA_ADIANTAMENTO">PIX Enviado — Cobertura de Reembolso / Suprimento (+)</option>
                    <option value="PRESTACAO_NOTA">Nota / Despesa Comprovada — Abater Caixinha (−)</option>
                    <option value="DEVOLUCAO">Devolução de Troco Recebida — Abater Caixinha (−)</option>
                    <option value="REEMBOLSO_DIFERENCA">PIX de Reembolso / Cobertura de Diferença (+)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Quem enviou / conferiu</label>
                  <select
                    value={caixCriadoPor}
                    onChange={(e) => setCaixCriadoPor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold"
                  >
                    <option value="Patrícia">Patrícia</option>
                    <option value="Joabson">Joabson</option>
                    <option value="Daniel">Daniel</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Ex.: 505.00"
                    value={caixValor}
                    onChange={(e) => setCaixValor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs tabular-nums font-bold"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Descrição / Referência (ex.: PIX R$ 505,00 cobrindo Combustível + Material)"
                  value={caixDesc}
                  onChange={(e) => setCaixDesc(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs"
                />
                <button
                  type="button"
                  disabled={salvandoCaixinha}
                  onClick={() => void registrarMovimentoCaixinha()}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {salvandoCaixinha ? 'Registrando...' : 'Registrar no Caixinha'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABA 5 — CONFIG (Obras/GPS, 21 Colaboradores, PIX Mascarado, Empréstimo Mateus, Parâmetros) */}
        {aba === 'config' && cfgData && (
          <div className="space-y-5">
            {/* Empréstimos Ativos */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h2 className="text-sm font-black text-white">Empréstimos Parcelados</h2>
              {cfgData.loans.map((l) => (
                <div key={l.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-black text-white">
                      {l.codigo_curto} • {l.employee_nome}
                    </span>
                    <span className="font-black text-amber-300 tabular-nums">
                      Saldo: {formatarMoedaBR(l.saldo_devedor)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {l.installments.map((ins) => (
                      <span
                        key={ins.id}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                          ins.status === 'ABATIDA'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {ins.numero_parcela}/{ins.total_parcelas} ({ins.competencia}): {formatarMoedaBR(ins.valor)} • {ins.status}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Obras + GPS Presencial */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-sm font-black text-white">Obras ({cfgData.worksites.length})</h2>
                <form onSubmit={criarObra} className="flex gap-2 flex-wrap">
                  <input value={obraFormNome} onChange={(e) => setObraFormNome(e.target.value)} placeholder="Nova obra" className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs" />
                  <input value={obraFormCidade} onChange={(e) => setObraFormCidade(e.target.value)} placeholder="Cidade" className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs" />
                  <select value={obraFormTipo} onChange={(e) => setObraFormTipo(e.target.value as TipoServicoObra)} className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs">
                    <option value="PISCINA">PISCINA</option>
                    <option value="OBRA">OBRA</option>
                    <option value="IMPERMEABILIZACAO">IMPERMEAB.</option>
                  </select>
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer">
                    + Criar
                  </button>
                </form>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {cfgData.worksites.map((w) => (
                  <div key={w.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-white">{w.codigo} • {w.nome}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${w.status === 'ATIVA' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                        {w.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {w.tipo_servico} • Raio {w.raio_metros}m • {w.latitude ? 'GPS OK' : 'Sem GPS'}
                    </p>
                    <button
                      type="button"
                      onClick={() => capturarGpsObra(w.id, w.nome, w.tipo_servico)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-bold cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" /> Capturar GPS Presencial
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 21 Colaboradores + Diárias + PIX Mascarado */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
              <div className="p-4 border-b border-slate-800">
                <h2 className="text-sm font-black text-white">
                  Colaboradores, Diárias & PIX Mascarado ({cfgData.employees.length})
                </h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] font-black">
                    <th className="py-2.5 px-3">Colaborador</th>
                    <th className="py-2.5 px-3">Equipe</th>
                    <th className="py-2.5 px-3 text-right">Obra</th>
                    <th className="py-2.5 px-3 text-right">Piscina</th>
                    <th className="py-2.5 px-3">PIX</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {cfgData.employees.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 px-3">
                        <span className="font-black text-white">{e.codigo} • {e.nome}</span>
                        {e.pendente_confirmacao && (
                          <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            Confirmar c/ Patrícia
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-slate-400">{e.equipe_codigo}{e.motorista ? ' • Mot.' : ''}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{e.valor_obra ? formatarMoedaBR(e.valor_obra) : '—'}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{e.valor_piscina ? formatarMoedaBR(e.valor_piscina) : '—'}</td>
                      <td className="py-2 px-3 font-mono text-[11px] flex items-center gap-2">
                        <span>{pixRevelados[e.id] || e.pix_mascarado}</span>
                        <button
                          type="button"
                          onClick={() => void revelarPix(e)}
                          className="text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Revelar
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

      {/* Modal Consolidado do Dia */}
      {modalConsolidado && adminData && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setModalConsolidado(false)}
        >
          <div
            className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Consolidado do Dia</h3>
              <button type="button" onClick={() => setModalConsolidado(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dataConsolidado}
                onChange={(e) => setDataConsolidado(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold"
              />
              <button
                type="button"
                onClick={() => setModoConsolidado('DIRETORIA')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${modoConsolidado === 'DIRETORIA' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                Modo Diretoria (c/ R$)
              </button>
              <button
                type="button"
                onClick={() => setModoConsolidado('OPERACIONAL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${modoConsolidado === 'OPERACIONAL' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                Modo Operacional (s/ R$)
              </button>
            </div>

            <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
              {modoConsolidado === 'DIRETORIA'
                ? adminData.consolidadoDiretoria
                : adminData.consolidadoOperacional}
            </pre>

            <div className="flex gap-2 flex-wrap">
              <a
                href={montarLinkWaMe(
                  modoConsolidado === 'DIRETORIA'
                    ? adminData.consolidadoDiretoria
                    : adminData.consolidadoOperacional
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black"
              >
                <Send className="w-3.5 h-3.5" /> Enviar no WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  const txt =
                    modoConsolidado === 'DIRETORIA'
                      ? adminData.consolidadoDiretoria
                      : adminData.consolidadoOperacional;
                  navigator.clipboard.writeText(txt);
                  avisar('Consolidado copiado!');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Bonificação Eventual */}
      {bonusItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setBonusItem(null)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-white">
              Bonificação Eventual — {bonusItem.employee_nome}
            </h3>
            <p className="text-[11px] text-slate-400">
              Não altera a jornada (continua {bonusItem.fator_diaria.toFixed(1)}). Motivo obrigatório auditado.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Multiplicador (×)</label>
                <input type="number" min="1" step="1" value={bonusMult} onChange={(e) => setBonusMult(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs tabular-nums" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Abono extra (R$)</label>
                <input type="number" min="0" step="0.01" value={bonusAbono} onChange={(e) => setBonusAbono(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs tabular-nums" />
              </div>
            </div>
            <input
              type="text"
              placeholder="Motivo obrigatório (ex.: entrega urgente)"
              value={bonusMotivo}
              onChange={(e) => setBonusMotivo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setBonusItem(null)} className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="button" onClick={() => void aplicarBonificacao()} className="flex-1 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-black cursor-pointer">
                Aplicar Bônus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Exceção de Vale */}
      {excecaoVale && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setExcecaoVale(null)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-white">
              Exceção de Vale — {excecaoVale.employee_nome}
            </h3>
            <input type="number" step="0.01" value={excecaoValor} onChange={(e) => setExcecaoValor(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs tabular-nums" />
            <input type="text" placeholder="Motivo obrigatório" value={excecaoMotivo} onChange={(e) => setExcecaoMotivo(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setExcecaoVale(null)} className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="button" onClick={() => void salvarExcecaoVale()} className="flex-1 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer">
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
