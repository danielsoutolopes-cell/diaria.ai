'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Bell, Check, CheckCheck, Image as ImageIcon, MessageSquare, X } from 'lucide-react';

interface WhatsAppAviso {
  id: string;
  remetente: string;
  texto: string | null;
  tem_midia: boolean;
  lido: boolean;
  recebido_em: string;
}

export default function RadarWhatsAppBell() {
  const [aberto, setAberto] = useState(false);
  const [avisos, setAvisos] = useState<WhatsAppAviso[]>([]);
  const [naoLidos, setNaoLidos] = useState(0);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      const res = await fetch('/api/whatsapp-avisos', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { avisos?: WhatsAppAviso[]; naoLidos?: number };
      setAvisos(data.avisos || []);
      setNaoLidos(data.naoLidos || 0);
    } catch {
      // silencioso
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
    const timer = setInterval(() => void carregar(), 45000);
    return () => clearInterval(timer);
  }, [carregar]);

  const marcarLido = async (id: string) => {
    setAvisos((prev) => prev.map((a) => (a.id === id ? { ...a, lido: true } : a)));
    setNaoLidos((n) => Math.max(0, n - 1));
    await fetch('/api/whatsapp-avisos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, lido: true }),
    }).catch(() => {});
  };

  const marcarTodos = async () => {
    setAvisos((prev) => prev.map((a) => ({ ...a, lido: true })));
    setNaoLidos(0);
    await fetch('/api/whatsapp-avisos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marcarTodos: true, lido: true }),
    }).catch(() => {});
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAberto(true);
          void carregar();
        }}
        className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-semibold transition-colors cursor-pointer"
        title="Radar WhatsApp — Avisos do grupo Jhoston Revest - Adm"
      >
        <Bell className="w-4 h-4 text-emerald-400" />
        <span className="hidden sm:inline">Radar Zap</span>
        {naoLidos > 0 && (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums">
            {naoLidos}
          </span>
        )}
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="text-sm font-black tracking-tight">Radar WhatsApp</h2>
                  <p className="text-[11px] text-slate-400">
                    Somente aviso do grupo Jhoston Revest - Adm
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {naoLidos > 0 && (
                  <button
                    type="button"
                    onClick={marcarTodos}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Ler todas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
                  aria-label="Fechar Radar WhatsApp"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {carregando && avisos.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">Carregando avisos...</div>
              ) : avisos.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">Nenhum aviso recente</p>
                  <p className="text-xs text-slate-500">
                    Quando chegar mensagem no grupo Jhoston Revest - Adm, ela aparecerá aqui para você lançar manualmente com 100% de precisão.
                  </p>
                </div>
              ) : (
                avisos.map((av) => (
                  <div
                    key={av.id}
                    className={`p-4 transition-colors ${av.lido ? 'bg-white' : 'bg-emerald-50/50'}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-extrabold text-slate-900 truncate">
                        {av.remetente}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {new Date(av.recebido_em).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {av.texto || '[Mensagem sem texto]'}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {av.tem_midia ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                          <ImageIcon className="w-3 h-3" /> Contém mídia/foto
                        </span>
                      ) : (
                        <span />
                      )}
                      {!av.lido && (
                        <button
                          type="button"
                          onClick={() => marcarLido(av.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-100 hover:bg-emerald-200 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Marcar lançada
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
