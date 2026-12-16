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
  /** posição do texto de apoio em `xs` */
  x?: number;
}
export interface BankDoc {
  t: string;
  b: string;
  year?: number;
  /** textos de apoio, cada um usado por uma ou mais questões */
  xs?: string[];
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

/** Começo do enunciado em texto simples, para listas: sem tabela nem texto de apoio. */
export const gist = (h: string, n = 160) => {
  const t = h
    .replace(/<(table|details)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > n ? t.slice(0, n).trimEnd() + '…' : t;
};

/** Alternativas que falam de outras alternativas perdem o sentido se a ordem mudar. */
const ORDERED = /\b(alternativas?|op[cç][õo]es|letras? [a-e])\b|\b(itens |as )?anteriores\b|\bacima\b|\bnenhuma d(as|elas)\b|\([A-E]\)/i;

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
            q: (q.x !== undefined && d.xs?.[q.x] ? `<details class="apoio" open><summary>Texto de apoio</summary>${plain(d.xs[q.x])}</details>` : '') + plain(q.q),
            a: [q.a[q.c], ...q.a.filter((_, i) => i !== q.c)].map(esc),
            l: q.l,
            s: q.s,
            src: `${d.t}, questão ${q.n}`,
            fix: q.a.some((x) => ORDERED.test(x)) ? q.c : undefined,
            year: d.year,
          })),
      ),
    };
  return memo.qs;
}
