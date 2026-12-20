// Provas importadas pelo usuário (registros bank:ID). O texto fica cru e é escapado ao exibir.
import { esc } from '../content/parse';
import type { Origin, Question } from '../content/types';
import { norm } from './examparse';
import { get, getVersion, list, put } from './store';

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
  /** 1 = conferida por você */
  v?: 0 | 1;
  /** 1 = retirada do banco */
  off?: 0 | 1;
}
export interface BankDoc {
  t: string;
  b: string;
  year?: number;
  /** tipo de prova; as importações antigas não têm */
  o?: Origin;
  /** textos de apoio, cada um usado por uma ou mais questões */
  xs?: string[];
  qs: BankQuestion[];
  /** endereço do PDF no site da banca, quando veio da lista de provas oficiais */
  src?: string;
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

const PICTURE = /\b(figura|gr[áa]fico|diagrama|imagem|charge|tirinha|quadrinhos?|mapa|fluxograma|organograma)\b/i;
/** Sinais de que a leitura do PDF falhou nesta questão. Lista vazia = nada suspeito. */
export function issues(q: Pick<BankQuestion, 'q' | 'a' | 'c'>): string[] {
  const out: string[] = [];
  const a = q.a.map((x) => norm(x).replace(/\s+/g, ' ').trim());
  if (a.some((x) => !x)) out.push('alternativa vazia, provavelmente figura ou fórmula');
  if (new Set(a.filter(Boolean)).size < a.filter(Boolean).length) out.push('alternativas repetidas');
  if (q.a.length < 4) out.push(`só ${q.a.length} alternativas`);
  if (q.q.trim().length < 25) out.push('enunciado curto demais');
  if (PICTURE.test(q.q)) out.push('cita figura, que não vem no texto');
  if (q.a.some((x) => x.length > 700)) out.push('alternativa longa demais, pode ter engolido a questão seguinte');
  return out;
}

/** Impressão digital de uma questão (enunciado e alternativas, em qualquer ordem), para reconhecer repetidas. */
export const print = (q: string, a: string[]) => {
  const f = (x: string) => norm(gist(x, 1e6)).replace(/[^a-z0-9]+/g, '');
  return [f(q), ...a.map(f).sort()].join('|');
};

/** Alternativas que falam de outras alternativas perdem o sentido se a ordem mudar. */
const ORDERED = /\b(alternativas?|op[cç][õo]es|letras? [a-e])\b|\b(itens |as )?anteriores\b|\bacima\b|\bnenhuma d(as|elas)\b|\([A-E]\)/i;

export const bankDocs = () => list<BankDoc>('bank:').filter(([, d]) => !d.del);
/** Grava só os campos informados de uma questão importada. */
export function editBank(key: string, n: number, p: Partial<BankQuestion>) {
  const d = get<BankDoc>(key);
  if (d) put(key, { ...d, qs: d.qs.map((q) => (q.n === n ? { ...q, ...p } : q)) });
}

let memo: { key: string; qs: Question[] } = { key: '', qs: [] };
let seen = -1;
export function bankQuestions(): Question[] {
  if (seen === getVersion()) return memo.qs;
  seen = getVersion();
  const docs = bankDocs();
  const key = docs.map(([k, d]) => k + d.at).join('|');
  if (key !== memo.key)
    memo = {
      key,
      qs: docs.flatMap(([k, d]) =>
        d.qs
          .filter((q) => q.c >= 0 && q.a[q.c] && !q.off)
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
            o: d.o ?? 'importada',
            v: q.v ? ('conferida' as const) : ('pendente' as const),
          })),
      ),
    };
  return memo.qs;
}
