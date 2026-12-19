// Monta os exercícios da Lei Seca a partir do texto do dispositivo e de um trecho cobrado.
import { find, margin, parents, type Disp, type Path, type Trecho } from '../content/leis';
import { dice, mixUp, type Form } from './letra';

/** letras mostradas de cada lado do trecho quando o dispositivo é muito longo */
const SIDE = 330;
export interface Exercise {
  t: Trecho;
  f: Form;
  /** pedaço do dispositivo que aparece, já sem o excesso */
  text: string;
  cutL: boolean;
  cutR: boolean;
  /** onde as palavras da lei estão em `text` */
  at: number;
  /** texto com a troca (ou igual à lei) e onde ela está */
  shown: string;
  swap: [number, number] | null;
  wrong?: string;
  opts: string[];
  /** caput ou parágrafo de que o dispositivo depende */
  lead: { p: Path; m: string; t: string }[];
}

/** Recorta um dispositivo comprido em volta do trecho, em fim de oração. */
export function windowOf(text: string, at: number, len: number): { text: string; at: number; cutL: boolean; cutR: boolean } {
  if (text.length <= SIDE * 2 + 120) return { text, at, cutL: false, cutR: false };
  let a = 0;
  let b = text.length;
  if (at > SIDE) {
    const x = text.slice(0, at - SIDE * 0.45).search(/[;,.:] [^;,.:]*$/);
    const y = text.indexOf(' ', at - SIDE);
    a = x > at - SIDE * 1.6 && x > 0 ? x + 2 : y + 1;
  }
  const end = at + len;
  if (text.length - end > SIDE) {
    const m = /[;,.:](?= )/g;
    m.lastIndex = end + Math.round(SIDE * 0.45);
    const x = m.exec(text);
    b = x && x.index < end + SIDE * 1.6 ? x.index + 1 : text.indexOf(' ', end + SIDE);
    if (b < 0) b = text.length;
  }
  return { text: text.slice(a, b), at: at - a, cutL: a > 0, cutR: b < text.length };
}

const short = (s: string) => (s.length <= 300 ? s : `${s.slice(0, s.lastIndexOf(' ', 120))} […] ${s.slice(s.indexOf(' ', s.length - 150) + 1)}`);
export function exercise(t: Trecho, disp: Map<Path, Disp>, f: Form, seed: number): Exercise | null {
  const d = disp.get(t.p);
  const full = d ? find(d[1], t.w, t.k ?? 0) : -1;
  if (!d || full < 0) return null;
  const r = dice(seed);
  const w = windowOf(d[1], full, t.w.length);
  const ex: Exercise = {
    t,
    f,
    text: w.text,
    cutL: w.cutL,
    cutR: w.cutR,
    at: w.at,
    shown: w.text,
    swap: null,
    opts: [],
    lead: parents(t.p)
      .map((p) => disp.get(p))
      .filter((x): x is Disp => !!x && !!x[1])
      .map((x) => ({ p: x[0], m: margin(x[0]), t: short(x[1]) })),
  };
  if (f === 0) ex.opts = mixUp([t.w, ...t.x.slice(0, 3)], r);
  // um texto a cada quatro vem igual à lei: senão bastaria procurar a troca
  if (f === 1 && r() >= 0.26) {
    ex.wrong = t.x[Math.floor(r() * t.x.length)];
    ex.shown = join(w.text.slice(0, w.at), ex.wrong, w.text.slice(w.at + t.w.length));
    ex.swap = [w.at, w.at + ex.wrong.length];
  }
  return ex;
}

/** Palavras do texto, com a posição de cada uma, para o toque. */
export function wordsOf(s: string): [string, number, number][] {
  return [...s.matchAll(/\S+/g)].map((m) => [m[0], m.index, m.index + m[0].length]);
}
/** O toque acertou a troca? Vale qualquer palavra dela. */
export const hitSwap = (ex: Exercise, from: number, to: number) => !!ex.swap && from < ex.swap[1] && to > ex.swap[0];

/** O que mudou dentro de uma troca: só as palavras diferentes, para o realce não cobrir a frase toda. */
export interface Alternative {
  id: string;
  /** texto mostrado e, quando trocado, as palavras erradas e as da lei */
  s: string;
  wrong?: string;
  right?: string;
  at?: number;
}
export interface ExamItem {
  alts: Alternative[];
  right: number;
  /** pede a alternativa incorreta */
  neg: boolean;
}
// a troca não deixa pontuação dobrada na emenda ("feriado,, no horário")
const join = (a: string, x: string, b: string) => a + (/^\s*[,.;:]/.test(b) ? x.replace(/[,;]\s*$/, '') : x) + b;

export function examItem(ts: Trecho[], text: (t: Trecho) => Map<Path, Disp> | undefined, seed: number): ExamItem | null {
  const r = dice(seed);
  const neg = r() < 0.35;
  const right = Math.floor(r() * ts.length);
  const alts = ts.map((t, i): Alternative | null => {
    const d = text(t)?.get(t.p);
    const at = d ? find(d[1], t.w, t.k ?? 0) : -1;
    if (!d || at < 0) return null;
    const lead = parents(t.p)
      .map((p) => text(t)!.get(p)?.[1])
      .filter(Boolean)
      .at(-1);
    // inciso entra na frase do caput: "Suspendem a exigibilidade: moratória."
    const pre = lead ? `${short(lead)} ` : '';
    const change = neg ? i === right : i !== right;
    const x = t.x[Math.floor(r() * t.x.length)];
    const tail = d[1].slice(at + t.w.length).replace(/\s*[;:,](\s+(e|ou))?$/, '.');
    const body = join(d[1].slice(0, at), change ? x : t.w, tail);
    return { id: t.id, s: pre + body, ...(change ? { wrong: x, right: t.w, at: pre.length + at } : {}) };
  });
  return alts.some((a) => !a) ? null : { alts: alts as Alternative[], right, neg };
}
