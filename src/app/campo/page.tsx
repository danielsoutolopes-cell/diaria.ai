'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  CloudRain,
  Copy,
  Car,
  Flag,
  HelpCircle,
  MapPin,
  Receipt,
  RefreshCw,
  Send,
  Share2,
  Sun,
  Clock,
  Wifi,
  WifiOff,
  Banknote,
  FilePlus2,
  AlertCircle,
} from 'lucide-react';
import {
  calcularDistanciaMetros,
  montarLinkWaMe,
  SUBCATEGORIAS_DESPESA_V3,
  templatePontoWhatsApp,
  templateValeWhatsApp,
  type SubcategoriaDespesaV3,
  type TipoDiariaV3,
} from '@/lib/gadapPontoDomain';
import type {
  CampoBatchDTO,
  CampoEmployeeDTO,
  CampoGetResponseDTO,
  CampoPedidoDTO,
  CampoValeDTO,
  CampoWorksiteDTO,
} from '@/lib/gadapApiContracts';
import {
  comprimirFotoCampo,
  enfileirarAcaoOffline,
  gerarIdRequisicao,
  listarFilaOffline,
  sincronizarFilaOffline,
} from '@/lib/gadapOfflineQueue';

interface GeoCoords {
  latitude: number;
  longitude: number;
  precisao: number;
}

interface PosEnvioState {
  codigoCurto: string;
  titulo: string;
  waText: string;
  waTextPrivado?: string;
  offline: boolean;
  fotoFile?: File | null;
}

function getHojeISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

function getHoraAtualHHMM(): string {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
}

const TIPOS_DIARIA_OPTS: ReadonlyArray<{
  id: TipoDiariaV3;
  label: string;
  fatorLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'NORMAL', label: 'Normal', fatorLabel: '1,0 dia', icon: Sun },
  { id: 'MEIO_DIA', label: 'Meio dia', fatorLabel: '0,5 dia', icon: Clock },
  { id: 'CHUVA', label: 'Chuva', fatorLabel: '1,0 dia', icon: CloudRain },
  { id: 'VIAGEM', label: 'Viagem', fatorLabel: '1,0 dia', icon: Car },
  { id: 'OBRA_FINALIZADA', label: 'Obra finalizada', fatorLabel: '1,0 dia', icon: Flag },
];

export default function CampoPage() {
  const [aba, setAba] = useState<'ponto' | 'vale' | 'pedidos' | 'meus'>('ponto');
  const [worksites, setWorksites] = useState<CampoWorksiteDTO[]>([]);
  const [employees, setEmployees] = useState<CampoEmployeeDTO[]>([]);
  const [meusLotes, setMeusLotes] = useState<CampoBatchDTO[]>([]);
  const [meusVales, setMeusVales] = useState<CampoValeDTO[]>([]);
  const [meusPedidos, setMeusPedidos] = useState<CampoPedidoDTO[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [online, setOnline] = useState(true);
  const [filaCount, setFilaCount] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoSync, setAvisoSync] = useState<string | null>(null);
  const [posEnvio, setPosEnvio] = useState<PosEnvioState | null>(null);

  // Preferência memorizada: Abrir WhatsApp ao salvar
  const [abrirZapAuto, setAbrirZapAuto] = useState(true);
  const [lancadoPor, setLancadoPor] = useState('Gil');
  const [equipeFiltro, setEquipeFiltro] = useState<'TODOS' | 'GIL' | 'PEU' | 'GERAL'>('TODOS');
  const [gpsAtual, setGpsAtual] = useState<GeoCoords | null>(null);

  // Form Ponto
  const [pontoObraId, setPontoObraId] = useState('');
  const [pontoData, setPontoData] = useState(getHojeISO);
  const [pontoTipo, setPontoTipo] = useState<TipoDiariaV3>('NORMAL');
  const [pontoSelecionados, setPontoSelecionados] = useState<string[]>([]);
  const [pontoObsPorPessoa, setPontoObsPorPessoa] = useState<Record<string, string>>({});
  const [fotoInicioFile, setFotoInicioFile] = useState<File | null>(null);
  const [fotoFimFile, setFotoFimFile] = useState<File | null>(null);
  const [fotoInicioPreview, setFotoInicioPreview] = useState<string | null>(null);
  const [fotoFimPreview, setFotoFimPreview] = useState<string | null>(null);

  // Form Vale (ZERO R$ 100 na tela de campo!)
  const [valeObraId, setValeObraId] = useState('');
  const [valeData, setValeData] = useState(getHojeISO);
  const [valeSelecionados, setValeSelecionados] = useState<string[]>([]);

  // Form Pedidos
  const [pedTipo, setPedTipo] = useState<'REEMBOLSO' | 'ADIANT_VIAGEM' | 'ADIANT_FORMAL'>('REEMBOLSO');
  const [pedObraId, setPedObraId] = useState('');
  const [pedEmpId, setPedEmpId] = useState('');
  const [pedSubcat, setPedSubcat] = useState<SubcategoriaDespesaV3>('COMBUSTIVEL');
  const [pedValor, setPedValor] = useState('');
  const [pedMotivo, setPedMotivo] = useState('');
  const [pedNotaFile, setPedNotaFile] = useState<File | null>(null);

  // Modal prestação de nota na aba Meus
  const [notaModalPedidoId, setNotaModalPedidoId] = useState<string | null>(null);
  const [notaModalValor, setNotaModalValor] = useState('');

  useEffect(() => {
    setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    try {
      const savedZap = localStorage.getItem('gadap_campo_abrir_zap');
      if (savedZap !== null) setAbrirZapAuto(savedZap === '1');
      const savedAutor = localStorage.getItem('gadap_campo_autor');
      if (savedAutor) setLancadoPor(savedAutor);
    } catch {
      // silencioso
    }
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const atualizarContagemFila = useCallback(async () => {
    const lista = await listarFilaOffline();
    setFilaCount(lista.length);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch('/api/gadap/campo', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as CampoGetResponseDTO;
      setWorksites(data.worksites || []);
      setEmployees(data.employees || []);
      setMeusLotes(data.meusLotes || []);
      setMeusVales(data.meusVales || []);
      setMeusPedidos(data.meusPedidos || []);
      if (data.worksites?.length) {
        setPontoObraId((prev) => prev || data.worksites[0].id);
        setValeObraId((prev) => prev || data.worksites[0].id);
        setPedObraId((prev) => prev || data.worksites[0].id);
      }
    } finally {
      setCarregando(false);
      await atualizarContagemFila();
    }
  }, [atualizarContagemFila]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Captura GPS apenas no ato (sem rastreamento contínuo, nunca bloqueia se negado)
  const capturarGpsNoAto = async (): Promise<GeoCoords | null> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            precisao: Math.round(pos.coords.accuracy),
          };
          setGpsAtual(coords);
          resolve(coords);
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 4500, maximumAge: 60000 }
      );
    });
  };

  // Sugere obra mais próxima quando GPS estiver disponível
  const obraMaisProximaId = useMemo(() => {
    if (!gpsAtual) return null;
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const w of worksites) {
      if (w.latitude !== null && w.longitude !== null) {
        const d = calcularDistanciaMetros(gpsAtual.latitude, gpsAtual.longitude, w.latitude, w.longitude);
        if (d < bestDist) {
          bestDist = d;
          bestId = w.id;
        }
      }
    }
    return bestId;
  }, [gpsAtual, worksites]);

  const employeesFiltrados = useMemo(() => {
    if (equipeFiltro === 'TODOS') return employees;
    return employees.filter((e) => e.equipe_codigo === equipeFiltro);
  }, [employees, equipeFiltro]);

  const toggleZapAuto = () => {
    const next = !abrirZapAuto;
    setAbrirZapAuto(next);
    try {
      localStorage.setItem('gadap_campo_abrir_zap', next ? '1' : '0');
    } catch {
      // silencioso
    }
  };

  const mudarAutor = (nome: string) => {
    setLancadoPor(nome);
    try {
      localStorage.setItem('gadap_campo_autor', nome);
    } catch {
      // silencioso
    }
  };

  const handleFoto = async (file: File | undefined, tipo: 'inicio' | 'fim') => {
    if (!file) return;
    try {
      const dataUrl = await comprimirFotoCampo(file);
      if (tipo === 'inicio') {
        setFotoInicioFile(file);
        setFotoInicioPreview(dataUrl);
      } else {
        setFotoFimFile(file);
        setFotoFimPreview(dataUrl);
      }
    } catch {
      setErro('Não foi possível processar a imagem.');
    }
  };

  const sincronizarAgora = async () => {
    const res = await sincronizarFilaOffline();
    await atualizarContagemFila();
    setAvisoSync(
      res.enviados > 0
        ? `${res.enviados} envio(s) sincronizado(s)!${res.restantes > 0 ? ` (${res.restantes} pendente(s))` : ''}`
        : res.restantes > 0
          ? `Ainda há ${res.restantes} envio(s) aguardando sinal.`
          : 'Tudo sincronizado.'
    );
    setTimeout(() => setAvisoSync(null), 4000);
    if (res.enviados > 0) await carregar();
  };

  const abrirWhatsApp = async (texto: string, foto?: File | null) => {
    if (foto && typeof navigator !== 'undefined' && 'share' in navigator) {
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [foto] });
      if (canShareFiles) {
        try {
          await navigator.share({ text: texto, files: [foto] });
          return;
        } catch {
          // fallback wa.me
        }
      }
    }
    window.open(montarLinkWaMe(texto), '_blank', 'noopener,noreferrer');
  };

  const copiarTexto = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setAvisoSync('Texto copiado para a área de transferência!');
      setTimeout(() => setAvisoSync(null), 3000);
    } catch {
      setErro('Não foi possível copiar automaticamente.');
    }
  };

  // --- ENVIAR PONTO ---
  const enviarPonto = async () => {
    setErro(null);
    if (!pontoObraId || pontoSelecionados.length === 0) {
      setErro('Selecione a obra e toque em pelo menos um colaborador.');
      return;
    }
    setEnviando(true);
    const idReq = gerarIdRequisicao();
    const horaAto = new Date().toISOString();
    const gps = await capturarGpsNoAto();
    const obra = worksites.find((w) => w.id === pontoObraId);

    const payload = {
      acao: 'PONTO',
      id_requisicao: idReq,
      worksite_id: pontoObraId,
      work_date: pontoData,
      lancado_por: lancadoPor,
      hora_ato: horaAto,
      latitude: gps?.latitude ?? null,
      longitude: gps?.longitude ?? null,
      precisao_metros: gps?.precisao ?? null,
      foto_inicio_ok: Boolean(fotoInicioFile),
      foto_fim_ok: Boolean(fotoFimFile),
      itens: pontoSelecionados.map((empId) => ({
        employee_id: empId,
        tipo_diaria: pontoTipo,
        fator_diaria: pontoTipo === 'MEIO_DIA' ? 0.5 : 1.0,
        observacao_campo: pontoObsPorPessoa[empId]?.trim() || undefined,
      })),
    };

    const waLocal = templatePontoWhatsApp({
      obraNome: obra?.nome || 'Obra',
      dataIso: pontoData,
      lancadoPor,
      horaHHMM: getHoraAtualHHMM(),
      codigoCurto: '#LOT-OFF',
      itens: pontoSelecionados.map((id) => ({
        nome: employees.find((e) => e.id === id)?.nome || 'Colaborador',
        tipo: pontoTipo,
        obs: pontoObsPorPessoa[id],
      })),
      fotoInicioOk: Boolean(fotoInicioFile),
      fotoFimOk: Boolean(fotoFimFile),
      offline: true,
    });

    try {
      const res = await fetch('/api/gadap/campo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        batch_id?: string;
        codigo_curto?: string;
        waText?: string;
        error?: string;
      };
      if (!res.ok) {
        setErro(data.error || 'Não foi possível salvar o ponto.');
        setEnviando(false);
        return;
      }

      // Upload privado para Cloudflare R2 (não bloqueia se falhar)
      if (data.batch_id) {
        if (fotoInicioPreview) {
          void fetch('/api/gadap/midia', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64: fotoInicioPreview,
              tipo: 'INICIO',
              batch_id: data.batch_id,
              enviado_por: lancadoPor,
              latitude: gps?.latitude ?? null,
              longitude: gps?.longitude ?? null,
            }),
          }).catch(() => {});
        }
        if (fotoFimPreview) {
          void fetch('/api/gadap/midia', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64: fotoFimPreview,
              tipo: 'FIM',
              batch_id: data.batch_id,
              enviado_por: lancadoPor,
              latitude: gps?.latitude ?? null,
              longitude: gps?.longitude ?? null,
            }),
          }).catch(() => {});
        }
      }

      const finalWa = data.waText || waLocal;
      const state: PosEnvioState = {
        codigoCurto: data.codigo_curto || '#LOT',
        titulo: 'Ponto salvo com sucesso!',
        waText: finalWa,
        offline: false,
        fotoFile: fotoFimFile || fotoInicioFile,
      };
      setPosEnvio(state);
      setPontoSelecionados([]);
      setPontoObsPorPessoa({});
      setFotoInicioFile(null);
      setFotoFimFile(null);
      setFotoInicioPreview(null);
      setFotoFimPreview(null);
      await carregar();
      if (abrirZapAuto) void abrirWhatsApp(finalWa, state.fotoFile);
    } catch {
      await enfileirarAcaoOffline({
        id_requisicao: idReq,
        criado_em: horaAto,
        payload,
        waText: waLocal,
        resumoLabel: `Ponto ${obra?.nome || ''} (${pontoSelecionados.length})`,
      });
      await atualizarContagemFila();
      setPosEnvio({
        codigoCurto: '#LOT-OFF',
        titulo: 'Salvo na fila offline!',
        waText: waLocal,
        offline: true,
        fotoFile: fotoFimFile || fotoInicioFile,
      });
      if (abrirZapAuto) void abrirWhatsApp(waLocal, fotoFimFile || fotoInicioFile);
    } finally {
      setEnviando(false);
    }
  };

  // --- ENVIAR VALE (SEM VALORES EM R$) ---
  const enviarVale = async () => {
    setErro(null);
    if (valeSelecionados.length === 0) {
      setErro('Selecione pelo menos um nome para solicitar vale.');
      return;
    }
    setEnviando(true);
    const idReq = gerarIdRequisicao();
    const horaAto = new Date().toISOString();
    const obra = worksites.find((w) => w.id === valeObraId);

    const payload = {
      acao: 'VALE',
      id_requisicao: idReq,
      worksite_id: valeObraId || null,
      request_date: valeData,
      solicitado_por: lancadoPor,
      hora_ato: horaAto,
      employee_ids: valeSelecionados,
    };

    const waLocal = templateValeWhatsApp({
      obraNome: obra?.nome || 'Geral',
      dataIso: valeData,
      pedidoPor: lancadoPor,
      horaHHMM: getHoraAtualHHMM(),
      codigoCurto: '#VAL-OFF',
      nomes: valeSelecionados.map(
        (id) => employees.find((e) => e.id === id)?.nome || 'Colaborador'
      ),
      offline: true,
    });

    try {
      const res = await fetch('/api/gadap/campo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        codigo_curto?: string;
        waText?: string;
        error?: string;
      };
      if (!res.ok) {
        setErro(data.error || 'Erro ao solicitar vale.');
        setEnviando(false);
        return;
      }
      const finalWa = data.waText || waLocal;
      setPosEnvio({
        codigoCurto: data.codigo_curto || '#VAL',
        titulo: 'Solicitação de vale salva!',
        waText: finalWa,
        offline: false,
      });
      setValeSelecionados([]);
      await carregar();
      if (abrirZapAuto) void abrirWhatsApp(finalWa);
    } catch {
      await enfileirarAcaoOffline({
        id_requisicao: idReq,
        criado_em: horaAto,
        payload,
        waText: waLocal,
        resumoLabel: `Vale (${valeSelecionados.length} pessoas)`,
      });
      await atualizarContagemFila();
      setPosEnvio({
        codigoCurto: '#VAL-OFF',
        titulo: 'Vale salvo na fila offline!',
        waText: waLocal,
        offline: true,
      });
      if (abrirZapAuto) void abrirWhatsApp(waLocal);
    } finally {
      setEnviando(false);
    }
  };

  // --- ENVIAR PEDIDO (Reembolso / Caixinha / Adiantamento Formal) ---
  const enviarPedido = async () => {
    setErro(null);
    const val = Number(pedValor);
    if (!val || val <= 0 || !pedMotivo.trim()) {
      setErro('Informe o valor e o motivo do pedido.');
      return;
    }
    setEnviando(true);
    const idReq = gerarIdRequisicao();
    const gps = await capturarGpsNoAto();

    const payload = {
      acao: 'PEDIDO',
      id_requisicao: idReq,
      worksite_id: pedObraId || null,
      employee_id: pedTipo === 'ADIANT_FORMAL' ? pedEmpId || null : null,
      tipo_pedido: pedTipo,
      subcategoria: pedSubcat,
      request_date: getHojeISO(),
      solicitado_por: lancadoPor,
      valor: val,
      motivo: pedMotivo.trim(),
      nota_anexada: Boolean(pedNotaFile),
      latitude: gps?.latitude ?? null,
      longitude: gps?.longitude ?? null,
    };

    try {
      const res = await fetch('/api/gadap/campo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        expense_request_id?: string;
        codigo_curto?: string;
        waText?: string;
        waTextPrivado?: string;
        error?: string;
      };
      if (!res.ok) {
        setErro(data.error || 'Erro ao enviar pedido.');
        setEnviando(false);
        return;
      }
      if (pedNotaFile && data.expense_request_id) {
        try {
          const base64Nota = await comprimirFotoCampo(pedNotaFile);
          void fetch('/api/gadap/midia', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64: base64Nota,
              tipo: 'NOTA',
              expense_request_id: data.expense_request_id,
              enviado_por: lancadoPor,
              file_name: pedNotaFile.name,
            }),
          }).catch(() => {});
        } catch {
          // não bloqueia
        }
      }
      const waEscolhido =
        pedTipo === 'ADIANT_FORMAL' ? data.waTextPrivado || data.waText || '' : data.waText || '';
      setPosEnvio({
        codigoCurto: data.codigo_curto || '#DES',
        titulo: 'Pedido registrado!',
        waText: data.waText || '',
        waTextPrivado: data.waTextPrivado,
        offline: false,
        fotoFile: pedNotaFile,
      });
      setPedValor('');
      setPedMotivo('');
      setPedNotaFile(null);
      await carregar();
      if (abrirZapAuto && waEscolhido) void abrirWhatsApp(waEscolhido, pedNotaFile);
    } catch {
      setErro('Sem conexão no momento. Tente novamente ao recuperar o sinal.');
    } finally {
      setEnviando(false);
    }
  };

  const enviarFotoTardia = async (batchId: string) => {
    const res = await fetch('/api/gadap/campo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'FOTO_TARDIA', batch_id: batchId, enviado_por: lancadoPor }),
    });
    if (res.ok) {
      setAvisoSync('Foto de fim de obra marcada como enviada!');
      setTimeout(() => setAvisoSync(null), 3000);
      await carregar();
    }
  };

  const confirmarPrestacaoNota = async () => {
    if (!notaModalPedidoId || !Number(notaModalValor)) return;
    const res = await fetch('/api/gadap/campo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        acao: 'PRESTACAO_NOTA',
        expense_request_id: notaModalPedidoId,
        valor_nota_prestada: Number(notaModalValor),
        enviado_por: lancadoPor,
      }),
    });
    if (res.ok) {
      setNotaModalPedidoId(null);
      setNotaModalValor('');
      setAvisoSync('Prestação de nota enviada para conferência!');
      setTimeout(() => setAvisoSync(null), 3000);
      await carregar();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28">
      <div className="max-w-xl mx-auto px-3.5 py-4 space-y-4">
        {/* Topo PWA Campo — Tema Dark c:\gadap crm */}
        <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
          <div className="min-w-0">
            <h1 className="text-base font-black tracking-tight text-white truncate">
              GADAP Ponto diário
            </h1>
            <p className="text-[11px] text-emerald-400 font-semibold">
              Modo Campo · Jhoston Revest
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={lancadoPor}
              onChange={(e) => mudarAutor(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-slate-100"
              aria-label="Quem está lançando"
            >
              <option value="Gil">Gil</option>
              <option value="Peu">Peu</option>
              <option value="Manoel">Manoel</option>
            </select>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('gadap:open-help'))}
              aria-label="Abrir ajuda desta tela"
              title="Ajuda desta tela (?)"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-950 border border-slate-700 text-emerald-400 hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>

            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${
                online
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Barra de Fila Offline */}
        {filaCount > 0 && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-2 text-amber-200 font-bold">
              <CloudOff className="w-4 h-4 shrink-0" />
              {filaCount} envio(s) pendente(s) na fila offline
            </span>
            <button
              type="button"
              onClick={() => void sincronizarAgora()}
              className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px] cursor-pointer"
            >
              Sincronizar
            </button>
          </div>
        )}

        {avisoSync && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {avisoSync}
          </div>
        )}

        {erro && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {erro}
          </div>
        )}

        {/* Navegação 4 Abas de Campo */}
        <div className="grid grid-cols-4 gap-1.5 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl">
          {(
            [
              { id: 'ponto', label: 'Ponto', icon: ClipboardCheck },
              { id: 'vale', label: 'Vale', icon: Banknote },
              { id: 'pedidos', label: 'Pedidos', icon: Receipt },
              { id: 'meus', label: 'Meus', icon: FilePlus2 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = aba === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setAba(t.id);
                  setPosEnvio(null);
                  setErro(null);
                }}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tela Pós-Envio (Ação Única wa.me / Web Share) */}
        {posEnvio && (
          <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {posEnvio.codigoCurto} {posEnvio.offline ? '• Offline' : '• Gravado'}
                </span>
                <h2 className="text-lg font-black text-white mt-1.5">{posEnvio.titulo}</h2>
              </div>
              <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
            </div>

            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
              {posEnvio.waText}
            </pre>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void abrirWhatsApp(posEnvio.waText, posEnvio.fotoFile)}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {posEnvio.fotoFile ? <Share2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                Enviar no WhatsApp (Grupo Adm)
              </button>

              {posEnvio.waTextPrivado && (
                <button
                  type="button"
                  onClick={() => void abrirWhatsApp(posEnvio.waTextPrivado!)}
                  className="w-full py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 font-bold text-xs cursor-pointer"
                >
                  Enviar versão com valor (Privado Patrícia)
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void copiarTexto(posEnvio.waText)}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Só copiar texto
                </button>
                <button
                  type="button"
                  onClick={() => setPosEnvio(null)}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Novo lançamento
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABA 1 — PONTO (ZERO VALORES EM R$) */}
        {!posEnvio && aba === 'ponto' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-black uppercase text-slate-400">
                      Obra
                    </label>
                    <button
                      type="button"
                      onClick={() => void capturarGpsNoAto()}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" /> Sugerir por GPS
                    </button>
                  </div>
                  <select
                    value={pontoObraId}
                    onChange={(e) => setPontoObraId(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm font-bold text-white"
                  >
                    {worksites.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nome} ({w.tipo_servico})
                        {obraMaisProximaId === w.id ? ' • Próxima' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-400 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    value={pontoData}
                    onChange={(e) => setPontoData(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm font-bold text-white"
                  />
                </div>
              </div>

              {/* Tipo de Diária em Botões Grandes (SOMENTE 1,0 ou 0,5) */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-400 mb-2">
                  Tipo de diária (máx. 1,0 dia/pessoa/data)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {TIPOS_DIARIA_OPTS.map((opt) => {
                    const Icon = opt.icon;
                    const active = pontoTipo === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPontoTipo(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-black'
                            : 'bg-slate-950 text-slate-200 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-black">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{opt.label}</span>
                        </div>
                        <p
                          className={`text-[10px] mt-0.5 ${
                            active ? 'text-slate-900 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {opt.fatorLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Lista de Equipe */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-black uppercase text-slate-400">
                  Equipe ({pontoSelecionados.length})
                </label>
                <div className="flex gap-1">
                  {(['TODOS', 'GIL', 'PEU', 'GERAL'] as const).map((eq) => (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => setEquipeFiltro(eq)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                        equipeFiltro === eq
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {eq}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {employeesFiltrados.map((emp) => {
                  const marcado = pontoSelecionados.includes(emp.id);
                  return (
                    <div
                      key={emp.id}
                      className={`rounded-xl border transition-all ${
                        marcado
                          ? 'bg-emerald-500/15 border-emerald-500'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPontoSelecionados((prev) =>
                            prev.includes(emp.id)
                              ? prev.filter((x) => x !== emp.id)
                              : [...prev, emp.id]
                          )
                        }
                        className="w-full px-3.5 py-3 flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-black text-white truncate">{emp.nome}</p>
                          <p className="text-[11px] text-slate-400">
                            {emp.funcao} • {emp.equipe_codigo}
                            {emp.motorista ? ' • Motorista' : ''}
                          </p>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${
                            marcado
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                              : 'border-slate-600 text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                      </button>
                      {marcado && (
                        <div className="px-3.5 pb-3">
                          <input
                            type="text"
                            value={pontoObsPorPessoa[emp.id] || ''}
                            onChange={(e) =>
                              setPontoObsPorPessoa((prev) => ({
                                ...prev,
                                [emp.id]: e.target.value,
                              }))
                            }
                            placeholder="Observação opcional (ex.: esforço extra)"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fotos Opcionais (Ausência vira PENDENTE, nunca trava) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <p className="text-[11px] font-black uppercase text-slate-400">
                Fotos da obra (opcional — não trava o envio)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="p-3 rounded-xl border border-dashed border-slate-700 bg-slate-950 text-center cursor-pointer block">
                  <Camera className="w-5 h-5 mx-auto text-emerald-400 mb-1" />
                  <span className="text-xs font-bold text-slate-200 block">
                    {fotoInicioPreview ? 'Foto início OK ✓' : 'Foto início'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handleFoto(e.target.files?.[0], 'inicio')}
                  />
                </label>
                <label className="p-3 rounded-xl border border-dashed border-slate-700 bg-slate-950 text-center cursor-pointer block">
                  <Camera className="w-5 h-5 mx-auto text-sky-400 mb-1" />
                  <span className="text-xs font-bold text-slate-200 block">
                    {fotoFimPreview ? 'Foto fim OK ✓' : 'Foto fim'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handleFoto(e.target.files?.[0], 'fim')}
                  />
                </label>
              </div>
            </div>

            {/* Ação Única */}
            <div className="space-y-2.5">
              <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-200 cursor-pointer">
                <span>Abrir WhatsApp ao salvar</span>
                <input
                  type="checkbox"
                  checked={abrirZapAuto}
                  onChange={toggleZapAuto}
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>
              <button
                type="button"
                disabled={enviando || pontoSelecionados.length === 0}
                onClick={() => void enviarPonto()}
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {enviando ? 'Salvando...' : 'Salvar e enviar no WhatsApp'}
              </button>
            </div>
          </div>
        )}

        {/* ABA 2 — VALE EM LOTE (SEM VALORES EM R$) */}
        {!posEnvio && aba === 'vale' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <p className="text-xs text-slate-300">
                Marque apenas os nomes da equipe para o pedido diário de vale. Valores e exceções são tratados apenas no financeiro.
              </p>
              <select
                value={valeObraId}
                onChange={(e) => setValeObraId(e.target.value)}
                className="w-full px-3 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm font-bold text-white"
              >
                {worksites.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nome}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={valeData}
                onChange={(e) => setValeData(e.target.value)}
                className="w-full px-3 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm font-bold text-white"
              />
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
              <p className="text-[11px] font-black uppercase text-slate-400 mb-2">
                Nomes ({valeSelecionados.length})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {employees.map((emp) => {
                  const active = valeSelecionados.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() =>
                        setValeSelecionados((prev) =>
                          prev.includes(emp.id)
                            ? prev.filter((x) => x !== emp.id)
                            : [...prev, emp.id]
                        )
                      }
                      className={`p-3 rounded-xl border text-left text-xs font-black transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-950 text-slate-200 border-slate-800'
                      }`}
                    >
                      {emp.nome}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={enviando || valeSelecionados.length === 0}
              onClick={() => void enviarVale()}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {enviando ? 'Salvando...' : 'Salvar e enviar pedido no WhatsApp'}
            </button>
          </div>
        )}

        {/* ABA 3 — PEDIDOS (Reembolso, Caixinha, Adiantamento Formal) */}
        {!posEnvio && aba === 'pedidos' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'REEMBOLSO', label: 'Reembolso' },
                  { id: 'ADIANT_VIAGEM', label: 'Caixinha' },
                  { id: 'ADIANT_FORMAL', label: 'Adiant. Formal' },
                ] as const
              ).map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setPedTipo(tp.id)}
                  className={`py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                    pedTipo === tp.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Obra</label>
              <select
                value={pedObraId}
                onChange={(e) => setPedObraId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white"
              >
                {worksites.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nome}
                  </option>
                ))}
              </select>
            </div>

            {pedTipo === 'ADIANT_FORMAL' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Colaborador
                </label>
                <select
                  value={pedEmpId}
                  onChange={(e) => setPedEmpId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white"
                >
                  <option value="">Selecione...</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Categoria
              </label>
              <select
                value={pedSubcat}
                onChange={(e) => setPedSubcat(e.target.value as SubcategoriaDespesaV3)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white"
              >
                {SUBCATEGORIAS_DESPESA_V3.map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Valor (R$)
              </label>
              <input
                type="number"
                step="0.01"
                value={pedValor}
                onChange={(e) => setPedValor(e.target.value)}
                placeholder="0,00"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-sm font-black tabular-nums text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Motivo</label>
              <textarea
                rows={2}
                value={pedMotivo}
                onChange={(e) => setPedMotivo(e.target.value)}
                placeholder="Descreva o gasto ou finalidade..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white"
              />
            </div>

            <label className="p-3 rounded-xl border border-dashed border-slate-700 bg-slate-950 text-center cursor-pointer block">
              <Camera className="w-4 h-4 mx-auto text-emerald-400 mb-1" />
              <span className="text-xs font-bold text-slate-300">
                {pedNotaFile ? `Nota selecionada: ${pedNotaFile.name}` : 'Anexar foto da nota (opcional)'}
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => setPedNotaFile(e.target.files?.[0] || null)}
              />
            </label>

            <button
              type="button"
              disabled={enviando}
              onClick={() => void enviarPedido()}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {enviando ? 'Enviando...' : 'Salvar e enviar no WhatsApp'}
            </button>
          </div>
        )}

        {/* ABA 4 — MEUS REGISTROS (Foto tardia + Prestação de nota + Reenvio wa.me) */}
        {!posEnvio && aba === 'meus' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase text-slate-400">
                Últimos envios
              </p>
              <button
                type="button"
                onClick={() => void carregar()}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
                Atualizar
              </button>
            </div>

            {meusLotes.map((l) => (
              <div
                key={l.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    {l.codigo_curto} • {l.obra_nome}
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300">
                    {l.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {l.work_date.split('-').reverse().join('/')} • {l.itens.length} pessoa(s) • Fotos: início {l.foto_inicio_status} / fim {l.foto_fim_status}
                </p>
                <div className="flex gap-2 flex-wrap">
                  {l.foto_fim_status === 'PENDENTE' && (
                    <button
                      type="button"
                      onClick={() => void enviarFotoTardia(l.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-200 text-[11px] font-bold cursor-pointer"
                    >
                      Enviar Foto Fim
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const txt = templatePontoWhatsApp({
                        obraNome: l.obra_nome,
                        dataIso: l.work_date,
                        lancadoPor: l.lancado_por,
                        horaHHMM: getHoraAtualHHMM(),
                        codigoCurto: l.codigo_curto,
                        itens: l.itens.map((i) => ({
                          nome: i.employee_nome,
                          tipo: i.tipo_diaria,
                          obs: i.observacao_campo,
                        })),
                        fotoInicioOk: l.foto_inicio_status === 'OK',
                        fotoFimOk: l.foto_fim_status === 'OK',
                      });
                      void abrirWhatsApp(txt);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    Reenviar no Zap
                  </button>
                </div>
              </div>
            ))}

            {meusPedidos
              .filter((p) => p.tipo_pedido === 'ADIANT_VIAGEM' && p.prestacao_status === 'PENDENTE')
              .map((p) => (
                <div
                  key={p.id}
                  className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-3.5 space-y-2"
                >
                  <p className="text-xs font-black text-amber-200">
                    {p.codigo_curto} • Prestação de nota pendente ({p.obra_nome})
                  </p>
                  <p className="text-[11px] text-slate-300">{p.motivo}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotaModalPedidoId(p.id);
                      setNotaModalValor(String(p.valor));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Prestar Nota
                  </button>
                </div>
              ))}

            {meusVales.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
                <p className="text-[11px] font-black uppercase text-slate-400">
                  Vales solicitados (sem valor)
                </p>
                {meusVales.slice(0, 10).map((v) => (
                  <div key={v.id} className="flex items-center justify-between text-xs text-slate-300">
                    <span>
                      {v.codigo_curto} • {v.employee_nome}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{v.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Prestação de Nota */}
      {notaModalPedidoId && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setNotaModalPedidoId(null)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-white">Prestar Nota da Caixinha</h3>
            <input
              type="number"
              step="0.01"
              value={notaModalValor}
              onChange={(e) => setNotaModalValor(e.target.value)}
              placeholder="Valor da nota (R$)"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white tabular-nums"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNotaModalPedidoId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void confirmarPrestacaoNota()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
