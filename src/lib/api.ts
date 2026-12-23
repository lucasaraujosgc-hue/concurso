import { useSyncExternalStore } from 'react';
import { applySync, dirtyCount, dropProgress, getGen, getRev, setOnDirty, setRev, takeDirty } from './store';

const TOKEN = 'tf.token';
export interface Status {
  ok: boolean;
  version: string;
  setup: boolean;
  authRequired: boolean;
  authed: boolean;
}
export interface Net {
  status: Status | null;
  checked: boolean;
  syncing: boolean;
  last: number;
  error: string;
}
let net: Net = { status: null, checked: false, syncing: false, last: Number(localStorage.getItem('tf.last') ?? 0), error: '' };
const subs = new Set<() => void>();
const set = (p: Partial<Net>) => {
  net = { ...net, ...p };
  subs.forEach((f) => f());
};
export const useNet = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => net,
  );

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const t = localStorage.getItem(TOKEN);
  const res = await fetch(`./api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers as object), ...(t ? { Authorization: `Bearer ${t}` } : {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(body?.error ?? `Erro ${res.status}`), { status: res.status });
  if (!body) throw new Error('Resposta inesperada do servidor');
  return body as T;
}

export async function refresh() {
  try {
    const status = await api<Status>('/status');
    set({ status, checked: true });
  } catch {
    set({ status: null, checked: true });
  }
  return net.status;
}

export async function login(password: string) {
  const r = await api<{ token: string }>('/login', { method: 'POST', body: JSON.stringify({ password }) });
  if (r.token) localStorage.setItem(TOKEN, r.token);
  await refresh();
  await syncNow();
}
export function logout() {
  localStorage.removeItem(TOKEN);
  void refresh();
}

export async function syncNow(): Promise<boolean> {
  if (net.syncing) return false;
  const s = net.status ?? (await refresh());
  if (!s?.authed) return false;
  set({ syncing: true, error: '' });
  try {
    for (let i = 0; i < 200; i++) {
      const docs = await takeDirty();
      const r = await api<{ rev: number; docs: { k: string; v: any }[]; more: boolean; reset?: { gen: number; at: number } }>('/sync', {
        method: 'POST',
        body: JSON.stringify({ rev: getRev(), gen: getGen(), docs: docs.map(({ k, v }) => ({ k, v })) }),
      });
      await applySync(docs, r.docs);
      setRev(r.rev);
      // o progresso foi zerado em outro aparelho: apaga aqui o que é de antes
      if (r.reset && r.reset.gen > getGen()) await dropProgress(r.reset.at, r.reset.gen);
      if (!r.more && (!dirtyCount() || !docs.length)) break;
    }
    localStorage.setItem('tf.last', String(Date.now()));
    set({ syncing: false, last: Date.now() });
    return true;
  } catch (e: any) {
    set({ syncing: false, error: e.message });
    if (e.status === 401) void refresh();
    return false;
  }
}

let timer = 0;
export function startSync() {
  setOnDirty(() => {
    clearTimeout(timer);
    timer = window.setTimeout(() => void syncNow(), 5000);
  });
  void refresh().then(() => syncNow());
  window.addEventListener('online', () => void refresh().then(() => syncNow()));
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    void (net.status ? syncNow() : refresh().then(() => syncNow()));
  });
}

/**
 * Zera o progresso: primeiro no servidor (senão a sincronização traria tudo de volta), depois no aparelho.
 * Sem servidor configurado, zera só o aparelho.
 */
export async function resetProgress(): Promise<number> {
  const s = net.status ?? (await refresh());
  if (s?.authed) {
    const r = await api<{ gen: number; at: number }>('/reset', { method: 'POST' });
    return dropProgress(r.at + 1, r.gen);
  }
  if (s && !s.setup && s.authRequired) throw new Error('Entre com a senha antes de zerar: o servidor também guarda o progresso.');
  return dropProgress(Date.now() + 1, getGen());
}
