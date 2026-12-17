// As contas da Lei Seca, sem tela e sem banco: o que cada resposta prova sobre a letra da lei,
// qual exercício vem a seguir e se a palavra escrita é a da lei.
import type { Trecho } from '../content/leis';
import { iso } from './dates';
import { DAY, START, fade, nextReview, type Conf, type Level, type Sched } from './learn';

/** 0 = escolher a palavra; 1 = achar a palavra trocada; 2 = escrever de memória; 3 = questão de cinco alternativas */
export type Form = 0 | 1 | 2 | 3;
export const FORMS: Record<Form, string> = { 0: 'Complete', 1: 'Ache a troca', 2: 'Escreva de memória', 3: 'Estilo prova' };
/** [hora, acertou, exercício, segundos, confiança] */
export type Try = [number, 0 | 1, Form, number, Conf?];
export interface TrechoDoc {
  h?: Try[];
  /** total de respostas e de erros: `h` guarda só as últimas */
  n?: number;
  e?: number;
  iv?: number;
  ef?: number;
  due?: string;
  at?: number;
}

/** dias diferentes de acerto para um trecho ficar firme */
export const FIRM_DAYS = 3;
/** Acertos desde o último erro, sem contar os de sorte. */
const run = (h: Try[]) => h.slice(h.findLastIndex((a) => !a[1]) + 1).filter((a) => a[4] !== 0);
export const runDays = (h: Try[]) => new Set(run(h).map((a) => iso(new Date(a[0])))).size;

/**
 * Em que pé está um trecho. Ler não conta: firme exige acerto em três dias diferentes, desde o último erro,
 * com pelo menos um deles sem opções na tela (escrito ou em questão), e revisão em dia.
 */
export function levelTrecho(t: Trecho, d: TrechoDoc | undefined, now: number): Level {
  const h = d?.h;
  if (!h?.length) return 'novo';
  const last = h.at(-1)!;
  if (!last[1]) return 'reforcar';
  const ok = run(h);
  const deep = canWrite(t) ? ok.some((a) => a[2] >= 2) : ok.some((a) => a[2] === 1 || a[2] === 3);
  return runDays(h) >= FIRM_DAYS && deep && fade((now - last[0]) / DAY, d!.iv ?? 1) >= 0.8 ? 'dominado' : 'consolidar';
}

/** Próximo exercício: começa com opções e termina de memória. Depois de um erro, volta um degrau. */
export function formFor(t: Trecho, d: TrechoDoc | undefined, r = Math.random()): Form {
  const h = d?.h;
  const pick: Form = t.x.length >= 2 ? 0 : 1;
  if (!h?.length) return pick;
  const n = runDays(h);
  if (n === 0) return h.at(-1)![2] === 0 ? 1 : pick;
  if (n === 1) return 1;
  if (!canWrite(t)) return 1;
  const typed = run(h).some((a) => a[2] === 2);
  return !typed ? 2 : r < 0.55 ? 1 : 2;
}

/** Quando o trecho volta. Acertar escolhendo entre opções prova menos e espaça menos. */
export function schedule(d: TrechoDoc | undefined, ok: boolean, f: Form, c: Conf | undefined, now: number): Sched {
  const last = d?.h?.at(-1)?.[0];
  if (!ok) return { iv: 1, ef: Math.max(1.4, Math.round(((d?.ef ?? START.ef) - 0.2) * 100) / 100) };
  if (!d?.iv || !last) return { iv: c === 0 ? 1 : 2, ef: d?.ef ?? START.ef };
  const g = c === 0 ? 0.55 : f === 0 ? 0.82 : f === 1 ? 0.92 : 1;
  const { iv, ef } = nextReview({ iv: d.iv, ef: d.ef ?? START.ef }, g, Math.round((now - last) / DAY));
  return { iv, ef };
}

// ---------- a palavra escrita ----------
const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const UNIT: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19 };
const TENS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
const HUND: Record<string, number> = { cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
const val = (w: string) => UNIT[w] ?? TENS[w] ?? HUND[w];
/** "cento e vinte" → 120. Sequências de numerais viram um número só. */
function digits(ws: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < ws.length; ) {
    let n = val(ws[i]);
    if (n === undefined) {
      out.push(ws[i++]);
      continue;
    }
    let last = n;
    i++;
    while (ws[i] === 'e' && val(ws[i + 1]) !== undefined && val(ws[i + 1])! < last && (last >= 100 || (last >= 20 && last % 10 === 0))) {
      last = val(ws[i + 1])!;
      n += last;
      i += 2;
    }
    if (ws[i] === 'mil') {
      n *= 1000;
      i++;
    }
    out.push(String(n));
  }
  return out;
}
const GLUE = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'por', 'pelo', 'pela', 'pelos', 'pelas', 'ao', 'aos', 'um', 'uma']);
/** Reduz ao que importa: sem acento, pontuação, artigo do começo e com número por extenso em algarismo. */
export function plainText(s: string): string {
  const base = strip(s)
    .replace(/(\d+(?:[.,]\d+)?)(\s?%)?\s*\([^)]*\)/g, '$1$2')
    .replace(/\s?%/g, ' por cento')
    .replace(/(\d)\.(\d{3})/g, '$1$2')
    .replace(/[^a-z0-9, ]+/g, ' ')
    .replace(/,(?!\d)/g, ' ');
  const ws = digits(base.split(/\s+/).filter(Boolean));
  // "um" e "uma" já viraram 1 quando eram número; o que sobra aqui é artigo e preposição
  while (ws.length > 1 && GLUE.has(ws[0])) ws.shift();
  return ws.join(' ');
}
/** Distância de edição, com teto. */
function gap(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...cur) > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
/** Confere o que foi escrito: 2 = igual à lei, 1 = igual com erro de digitação, 0 = diferente. */
export function sameWords(typed: string, t: Trecho): 0 | 1 | 2 {
  const a = plainText(typed);
  const b = plainText(t.w);
  if (!a) return 0;
  if (a === b) return 2;
  // número errado nunca é erro de digitação, e uma das trocas também não
  if (/\d/.test(a + b) || t.x.some((x) => plainText(x) === a)) return 0;
  const lim = b.length >= 12 ? 2 : b.length >= 6 ? 1 : 0;
  return gap(a, b, lim) <= lim ? 1 : 0;
}
/** Dá para pedir por escrito: poucas palavras, sem depender de ordem de frase longa. */
export function canWrite(t: Trecho): boolean {
  const w = plainText(t.w);
  return w.length <= 38 && w.split(' ').length <= 5 && !/["]/.test(t.w);
}

// ---------- sorteio que se repete ----------
/** Gerador com semente: a mesma sessão retomada mostra o mesmo exercício. */
export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function mixUp<T>(xs: T[], r: () => number): T[] {
  const o = [...xs];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}
