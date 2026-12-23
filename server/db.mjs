// Banco SQLite embutido no Node (node:sqlite): nada para instalar.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { mergeDoc } from '../shared/merge.mjs';
import { isProgress } from '../shared/progress.mjs';

export const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), 'data');
mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(join(DATA_DIR, 'trilha.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS docs (k TEXT PRIMARY KEY, v TEXT NOT NULL, rev INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS docs_rev ON docs(rev);
`);

const getKv = db.prepare('SELECT v FROM kv WHERE k = ?');
const setKv = db.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v');
export const kvGet = (k) => getKv.get(k)?.v ?? null;
export const kvSet = (k, v) => setKv.run(k, String(v));

// Antes da primeira gravação de uma versão com formato novo, guarda uma cópia do banco como estava.
const SCHEMA = 2;
if (Number(kvGet('schema') ?? 1) < SCHEMA) {
  try {
    if (db.prepare('SELECT COUNT(*) AS n FROM docs').get().n > 0) {
      const copy = join(DATA_DIR, `trilha-antes-do-formato-${SCHEMA}.db`);
      if (!existsSync(copy)) db.prepare('VACUUM INTO ?').run(copy);
      console.log(`Cópia de segurança do banco em ${copy}`);
    }
    kvSet('schema', SCHEMA);
  } catch (e) {
    // o formato novo só acrescenta campos: sem espaço para a cópia, o servidor segue e tenta de novo na próxima vez
    console.error('Não foi possível guardar a cópia do banco:', e.message);
  }
}

const getDoc = db.prepare('SELECT v FROM docs WHERE k = ?');
const putDoc = db.prepare('INSERT INTO docs (k, v, rev) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, rev = excluded.rev');
const since = db.prepare('SELECT k, v, rev FROM docs WHERE rev > ? ORDER BY rev LIMIT 400');
const maxRev = db.prepare('SELECT COALESCE(MAX(rev), 0) AS r FROM docs');
const countDocs = db.prepare('SELECT COUNT(*) AS n FROM docs');

const KEY = /^[a-z]+(:[\p{L}\p{N}._:-]{1,120})?$/u;
const MAX_REPLY = 6 * 1024 * 1024;

/**
 * Recebe os registros alterados no aparelho, mescla e devolve o que mudou desde `rev`.
 * Cada gravação ganha um número crescente, então o aparelho só baixa o que ainda não viu.
 */
export function sync(rev, docs, gen = 0) {
  const echo = new Map();
  const reset = resetInfo();
  db.exec('BEGIN IMMEDIATE');
  try {
    let next = maxRev.get().r;
    for (const d of docs) {
      if (!d || typeof d.k !== 'string' || !KEY.test(d.k) || typeof d.v !== 'object' || d.v === null) throw new Error('Registro inválido');
      // aparelho que ainda não soube do progresso zerado não devolve o que foi apagado
      if (gen < reset.gen && isProgress(d.k) && (d.v.at ?? 0) < reset.at) continue;
      const cur = getDoc.get(d.k)?.v;
      const sent = JSON.stringify(d.v);
      const merged = cur ? JSON.stringify(mergeDoc(d.k, JSON.parse(cur), d.v)) : sent;
      if (merged !== cur) putDoc.run(d.k, merged, ++next);
      // o aparelho já tem exatamente esta versão: não precisa recebê-la de volta
      if (merged === sent) echo.set(d.k, next);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  const out = [];
  let size = 0;
  let last = rev;
  let more = false;
  for (const r of since.iterate(rev)) {
    if (size > MAX_REPLY) {
      more = true;
      break;
    }
    last = r.rev;
    if (echo.get(r.k) === r.rev) continue;
    size += r.v.length;
    out.push({ k: r.k, v: JSON.parse(r.v) });
  }
  if (!more && last < maxRev.get().r) more = true;
  return { rev: last, docs: out, more, reset };
}

const getReset = () => {
  const v = kvGet('reset');
  return v ? JSON.parse(v) : { gen: 0, at: 0 };
};
/** Quantas vezes o progresso foi zerado (`gen`) e quando (`at`). */
export const resetInfo = getReset;

const allKeys = db.prepare('SELECT k FROM docs');
const delDoc = db.prepare('DELETE FROM docs WHERE k = ?');
/** Apaga o progresso no servidor; os aparelhos apagam o deles ao sincronizar. */
export function resetProgress() {
  const info = { gen: getReset().gen + 1, at: Date.now() };
  let n = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const { k } of allKeys.all()) if (isProgress(k)) n += Number(delDoc.run(k).changes);
    kvSet('reset', JSON.stringify(info));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return { ...info, n };
}

export const docCount = () => countDocs.get().n;
