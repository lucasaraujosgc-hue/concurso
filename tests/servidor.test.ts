import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'trilha-'));
const db = await import('../server/db.mjs');

test('zerar o progresso no servidor: apaga só o progresso e barra o aparelho que ainda não soube', () => {
  const doc = (k: string, at: number) => ({ k, v: { at, x: 1 } });
  const t0 = Date.now() - 1000;
  db.sync(0, [doc('les:a', t0), doc('q:b', t0), doc('day:2026-12-22:x', t0), doc('settings', t0), doc('note:a', t0), doc('bank:p', t0), doc('ink:dc:d', t0), doc('ink:aula', t0)]);
  const r = db.resetProgress();
  assert.equal(r.gen, 1);
  assert.equal(r.n, 4);
  const keys = () => db.sync(0, []).docs.map((d) => String(d.k)).sort();
  assert.deepEqual(keys(), ['bank:p', 'ink:aula', 'note:a', 'settings']);
  // aparelho atrasado manda o que tinha: o progresso velho é ignorado, o resto entra
  const out = db.sync(0, [doc('les:a', t0 + 1), doc('note:b', t0)], 0);
  assert.deepEqual(out.reset.gen, 1);
  assert.deepEqual(keys(), ['bank:p', 'ink:aula', 'note:a', 'note:b', 'settings']);
  // o que foi estudado depois de zerar vale, mesmo vindo de aparelho atrasado
  db.sync(0, [doc('les:c', Date.now() + 10)], 0);
  db.sync(0, [doc('q:d', t0)], 1);
  assert.deepEqual(keys(), ['bank:p', 'ink:aula', 'les:c', 'note:a', 'note:b', 'q:d', 'settings']);
});
