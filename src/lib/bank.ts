// Provas importadas pelo usuário (registros bank:ID). O texto fica cru e é escapado ao exibir.
import { esc } from '../content/parse';
import type { Question } from '../content/types';
import { getVersion, list } from './store';

export interface BankQuestion {
  n: number;
  q: string;
  a: string[];
  /** índice da correta; -1 = anulada */
  c: number;
  l?: string;
  s?: string;
}
export interface BankDoc {
  t: string;
  b: string;
  year?: number;
  qs: BankQuestion[];
  del?: 1;
  at: number;
}

export const plain = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `<p>${esc(l)}</p>`)
    .join('');

let memo: { key: string; qs: Question[] } = { key: '', qs: [] };
let seen = -1;
export function bankQuestions(): Question[] {
  if (seen === getVersion()) return memo.qs;
  seen = getVersion();
  const docs = list<BankDoc>('bank:').filter(([, d]) => !d.del);
  const key = docs.map(([k, d]) => k + d.at).join('|');
  if (key !== memo.key)
    memo = {
      key,
      qs: docs.flatMap(([k, d]) =>
        d.qs
          .filter((q) => q.c >= 0 && q.a[q.c])
          .map((q) => ({
            id: `${k.slice(5)}.${q.n}`,
            b: d.b,
            n: 2,
            q: plain(q.q),
            a: [q.a[q.c], ...q.a.filter((_, i) => i !== q.c)].map(esc),
            l: q.l,
            s: q.s,
            src: `${d.t}, questão ${q.n}`,
            year: d.year,
          })),
      ),
    };
  return memo.qs;
}
