/**
 * Fila Offline IndexedDB para o PWA de Campo (GADAP Ponto diário v3.0)
 * Preserva id_requisicao idempotente, hora do ato e GPS do ato até voltar o sinal.
 */

export interface OfflineQueueItem {
  id_requisicao: string;
  criado_em: string;
  payload: Record<string, unknown>;
  waText: string;
  resumoLabel: string;
}

const DB_NAME = 'gadap_ponto_offline_v3';
const STORE_NAME = 'fila_envios';
const FALLBACK_KEY = 'gadap_ponto_offline_fallback_v3';

export function gerarIdRequisicao(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `req-${crypto.randomUUID()}`;
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function abrirDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id_requisicao' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function lerFallback(): OfflineQueueItem[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

function salvarFallback(items: OfflineQueueItem[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // silencioso
  }
}

export async function enfileirarAcaoOffline(item: OfflineQueueItem): Promise<void> {
  const db = await abrirDb();
  if (!db) {
    const atual = lerFallback().filter((i) => i.id_requisicao !== item.id_requisicao);
    salvarFallback([...atual, item]);
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function listarFilaOffline(): Promise<OfflineQueueItem[]> {
  const db = await abrirDb();
  if (!db) return lerFallback();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as OfflineQueueItem[]) || []);
    req.onerror = () => resolve([]);
  });
}

export async function removerItemFilaOffline(idRequisicao: string): Promise<void> {
  const db = await abrirDb();
  if (!db) {
    salvarFallback(lerFallback().filter((i) => i.id_requisicao !== idRequisicao));
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(idRequisicao);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function sincronizarFilaOffline(): Promise<{
  enviados: number;
  falhas: number;
  restantes: number;
}> {
  const items = await listarFilaOffline();
  let enviados = 0;
  let falhas = 0;

  for (const item of items) {
    try {
      const res = await fetch('/api/gadap/campo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (res.ok || res.status === 409) {
        await removerItemFilaOffline(item.id_requisicao);
        enviados++;
      } else {
        falhas++;
      }
    } catch {
      falhas++;
    }
  }

  const restantes = (await listarFilaOffline()).length;
  return { enviados, falhas, restantes };
}

/** Comprime foto no aparelho antes de enviar (max 1280px, JPEG 0.75) */
export async function comprimirFotoCampo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida.'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
