// Guarda tudo no aparelho (IndexedDB) e sincroniza com o servidor quando há conexão.
// Registros: settings, les:AULA, q:QUESTÃO, card:…, note:AULA, ink:AULA, day:DATA:APARELHO,
// sim:ID, bank:ID (provas importadas), top:EDITAL:TÓPICO, l:NORMA:DISPOSITIVO:ALVO (trechos da Lei Seca),
// a:NORMA:ARTIGO (artigo lido), ink:lei:NORMA:PÁGINA.
import { useSyncExternalStore } from 'react';
import { mergeDoc } from '../../shared/merge.mjs';
import { today } from './dates';
import { isProgress } from '../../shared/progress.mjs';
import { allKeys, clearAll, deleteRows, inkKeys, loadLight, readMany, readRow, writeRows, type Row } from './idb';
import { SCHEMA, upgrade } from './migrate';

const mem = new Map<string, any>();
const inks = new Set<string>();
const dirty = new Set<string>();
const subs = new Set<() => void>();
let version = 0;

export const DEVICE = (() => {
  try {
    let d = localStorage.getItem('tf.device');
    if (!d) localStorage.setItem('tf.device', (d = Math.random().toString(36).slice(2, 8)));
    return d;
  } catch {
    return 'local';
  }
})();

const emit = () => {
  version++;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
/** Muda a cada gravação: use como dependência para recalcular. */
export const useVersion = () => useSyncExternalStore(subscribe, () => version);
export const getVersion = () => version;

let day = today();
/** Virou o dia com o app aberto: recalcula revisões vencidas, metas e domínio. */
export function checkDay() {
  if (day === today()) return;
  day = today();
  emit();
}

export async function loadStore() {
  try {
    const fixed: Row[] = [];
    for (const r of await loadLight()) {
      const v = upgrade(r.k, r.v);
      if (v !== r.v) fixed.push({ ...r, v });
      mem.set(r.k, v);
      if (r.dirty) dirty.add(r.k);
    }
    for (const r of await inkKeys()) {
      inks.add(r.k);
      if (r.dirty) dirty.add(r.k);
    }
    if (fixed.length) await writeRows(fixed);
  } catch (e) {
    console.error('Armazenamento local indisponível', e);
  }
  emit();
}

export const get = <T = any>(k: string): T | undefined => mem.get(k);
export function list<T = any>(prefix: string): [string, T][] {
  const out: [string, T][] = [];
  for (const [k, v] of mem) if (k.startsWith(prefix)) out.push([k, v]);
  return out;
}
export const hasInk = (k: string) => inks.has(k);

let queue: Row[] = [];
let flushing = false;
async function flush() {
  if (flushing) return;
  flushing = true;
  while (queue.length) {
    const batch = queue;
    queue = [];
    try {
      await writeRows(batch);
    } catch (e) {
      console.error('Falha ao gravar no aparelho', e);
      window.dispatchEvent(new CustomEvent('tf-toast', { detail: 'Sem espaço no aparelho: a última mudança não foi gravada.' }));
    }
  }
  flushing = false;
}

let onDirty: (() => void) | null = null;
export const setOnDirty = (f: () => void) => {
  onDirty = f;
};

export function put(k: string, v: any) {
  const doc = { ...v, at: Date.now() };
  if (k.startsWith('ink:')) inks.add(k);
  else mem.set(k, doc);
  dirty.add(k);
  queue.push({ k, v: doc, dirty: 1 });
  void flush();
  emit();
  onDirty?.();
  return doc;
}
export const patch = (k: string, v: any) => put(k, { ...mem.get(k), ...v });
/** Grava vários registros de uma vez, com um só redesenho. */
export function putAll(xs: [string, any][]) {
  const at = Date.now();
  for (const [k, v] of xs) {
    const doc = { ...v, at };
    mem.set(k, doc);
    dirty.add(k);
    queue.push({ k, v: doc, dirty: 1 });
  }
  if (!xs.length) return;
  void flush();
  emit();
  onDirty?.();
}

export async function readInk(k: string) {
  return inks.has(k) ? (await readRow(k))?.v : undefined;
}

// ---------- sincronização ----------
const REV = 'tf.rev';
export const getRev = () => Number(localStorage.getItem(REV)) || 0;
export const setRev = (n: number) => localStorage.setItem(REV, String(n));
export const dirtyCount = () => dirty.size;

export async function takeDirty(limit = 300): Promise<Row[]> {
  while (flushing || queue.length) await new Promise((r) => setTimeout(r, 30));
  const rows: Row[] = [];
  let size = 0;
  for (const r of await readMany([...dirty].slice(0, limit))) {
    rows.push(r);
    size += r.k.startsWith('ink:') ? JSON.stringify(r.v).length : 300;
    if (size > 8e6) break;
  }
  return rows;
}

/** O servidor confirmou estes registros; se mudaram de novo no meio do caminho, continuam pendentes. */
export async function applySync(sent: Row[], remote: { k: string; v: any }[]) {
  const write: Row[] = [];
  const cur = new Map((await readMany([...sent.map((r) => r.k), ...remote.map((r) => r.k)])).map((r) => [r.k, r]));
  for (const r of sent) {
    const c = cur.get(r.k);
    if (c && c.v.at === r.v.at) {
      c.dirty = undefined;
      dirty.delete(r.k);
      write.push(c);
    }
  }
  let changed = false;
  for (const { k, v } of remote) {
    const c = cur.get(k);
    const merged = upgrade(k, mergeDoc(k, c?.v, v));
    const row: Row = { k, v: merged };
    if (dirty.has(k)) row.dirty = 1;
    if (k.startsWith('ink:')) {
      inks.add(k);
      window.dispatchEvent(new CustomEvent('tf-ink', { detail: { k, v: merged } }));
    } else mem.set(k, merged);
    write.push(row);
    changed = true;
  }
  await writeRows(write);
  if (changed) emit();
}

// ---------- cópia de segurança ----------
export async function exportAll() {
  const rows = [...(await loadLight()), ...(await readMany([...inks]))];
  return { app: 'trilha-fiscal', v: SCHEMA, em: new Date().toISOString(), docs: rows.map((r) => ({ k: r.k, v: r.v })) };
}
export async function importAll(data: any) {
  if (data?.app !== 'trilha-fiscal' || !Array.isArray(data.docs)) throw new Error('Este arquivo não é uma cópia da Trilha Fiscal.');
  const cur = new Map((await readMany(data.docs.map((d: Row) => d.k))).map((r) => [r.k, r.v]));
  const rows: Row[] = data.docs.filter((d: any) => typeof d?.k === 'string' && d.v).map((d: Row) => ({ k: d.k, v: upgrade(d.k, mergeDoc(d.k, cur.get(d.k), d.v)), dirty: 1 as const }));
  await writeRows(rows);
  for (const r of rows) {
    if (r.k.startsWith('ink:')) inks.add(r.k);
    else mem.set(r.k, r.v);
    dirty.add(r.k);
  }
  emit();
  onDirty?.();
  return rows.length;
}
/** Quantas vezes o progresso foi zerado, como o aparelho sabe. */
const GEN = 'tf.reset';
export const getGen = () => Number(localStorage.getItem(GEN)) || 0;
/**
 * Apaga do aparelho o progresso gravado antes de `before` (aulas, respostas, dias, simulados, cadernos,
 * lei seca, discursivas, marcas do edital) e as sessões em andamento. Ajustes, notas e provas ficam.
 */
export async function dropProgress(before: number, gen: number) {
  while (flushing || queue.length) await new Promise((r) => setTimeout(r, 30));
  const rows = await readMany((await allKeys()).filter(isProgress));
  const keys = rows.filter((r) => (r.v?.at ?? 0) < before).map((r) => r.k);
  await deleteRows(keys);
  for (const k of keys) {
    mem.delete(k);
    inks.delete(k);
    dirty.delete(k);
  }
  for (const k of ['tf.ses', 'tf.lei', 'tf.cartoes']) localStorage.removeItem(k);
  localStorage.setItem(GEN, String(gen));
  emit();
  return keys.length;
}

export async function wipe() {
  await clearAll();
  mem.clear();
  inks.clear();
  dirty.clear();
  localStorage.removeItem(REV);
  emit();
}
