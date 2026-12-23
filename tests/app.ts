// Carrega o código do app (material, editais, motor) dentro do Node, com o banco do aparelho em memória.
import { createServer, type Plugin } from 'vite';

const box = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
};
/** linhas do IndexedDB de mentira */
export const rows = new Map<string, { k: string; v: any; dirty?: 1 }>();
const G = globalThis as any;
G.__rows = rows;
G.window = { dispatchEvent: () => true, addEventListener: () => {} };
G.localStorage = box();
G.sessionStorage = box();

const memory: Plugin = {
  name: 'idb-em-memoria',
  enforce: 'pre',
  resolveId: (id, from) => (id === './idb' && from?.endsWith('/src/lib/store.ts') ? '\0idb' : undefined),
  load: (id) =>
    id === '\0idb'
      ? `const R = globalThis.__rows; const c = (x) => structuredClone(x);
         export const loadLight = async () => [...R.values()].filter((r) => !r.k.startsWith('ink:')).map(c);
         export const inkKeys = async () => [...R.values()].filter((r) => r.k.startsWith('ink:')).map((r) => ({ k: r.k, dirty: !!r.dirty }));
         export const readRow = async (k) => (R.has(k) ? c(R.get(k)) : undefined);
         export const readMany = async (ks) => ks.filter((k) => R.has(k)).map((k) => c(R.get(k)));
         export const writeRows = async (rs) => { for (const r of rs) R.set(r.k, c(r)); };
         export const clearAll = async () => R.clear();
         export const deleteRows = async (ks) => { for (const k of ks) R.delete(k); };
         export const allKeys = async () => [...R.keys()];`
      : undefined,
};

export async function boot() {
  const vite = await createServer({ configFile: 'vite.config.ts', plugins: [memory], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
  const load = <T>(p: string) => vite.ssrLoadModule(p) as Promise<T>;
  const app = {
    store: await load<typeof import('../src/lib/store')>('/src/lib/store.ts'),
    engine: await load<typeof import('../src/lib/engine')>('/src/lib/engine.ts'),
    coach: await load<typeof import('../src/lib/coach')>('/src/lib/coach.ts'),
    session: await load<typeof import('../src/lib/session')>('/src/lib/session.ts'),
    bank: await load<typeof import('../src/lib/bank')>('/src/lib/bank.ts'),
    content: await load<typeof import('../src/content')>('/src/content/index.ts'),
    dates: await load<typeof import('../src/lib/dates')>('/src/lib/dates.ts'),
    lei: await load<typeof import('../src/lib/lei')>('/src/lib/lei.ts'),
    treino: await load<typeof import('../src/lib/sessaolei')>('/src/lib/sessaolei.ts'),
    exercicio: await load<typeof import('../src/lib/exercicio')>('/src/lib/exercicio.ts'),
    disc: await load<typeof import('../src/lib/discursiva')>('/src/lib/discursiva.ts'),
    leiui: await load<typeof import('../src/components/Lei')>('/src/components/Lei.tsx'),
  };
  return { ...app, close: () => vite.close() };
}
