// Transforma o texto de uma prova (PDF ou colado) em questões, casa com o gabarito
// e liga cada questão à aula mais parecida pelas palavras-chave.
import type { Lesson } from '../content/types';

export interface Parsed {
  n: number;
  q: string;
  a: string[];
  /** correta; -1 anulada; null sem gabarito */
  c: number | null;
  s?: string;
  l?: string;
}

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const HEADS: [RegExp, string][] = [
  [/portugues/, 'por'],
  [/ingles/, 'ing'],
  [/aduaneir/, 'adu'],
  [/comercio internacional|comercio exterior/, 'cin'],
  [/previdenciari/, 'prev'],
  [/igualdade racial|relacoes raciais/, 'igr'],
  [/direito tributario/, 'tri'],
  [/legislacao tributaria/, 'fed'],
  [/constitucional/, 'con'],
  [/direito administrativo/, 'adm'],
  [/contabilidade/, 'cont'],
  [/auditoria/, 'aud'],
  [/estatistica/, 'est'],
  [/raciocinio|matematica/, 'rlm'],
  [/informatica|tecnologia da informacao|fluencia em dados|ciencia de dados/, 'dad'],
  [/economia|financas publicas/, 'eco'],
  [/administracao (geral|publica)/, 'agp'],
];
/** Título de disciplina: linha curta, em maiúsculas ou sozinha, com o nome da matéria. */
export function headOf(line: string): string | null {
  const t = line.replace(/[^\p{L} ]/gu, ' ').trim();
  if (t.length < 5 || t.length > 90 || /[.;:?,]$/.test(line.trim())) return null;
  const up = t.replace(/[^\p{Lu}]/gu, '').length / t.replace(/ /g, '').length;
  if (up < 0.7 && t.split(/\s+/).length > 6) return null;
  if (up < 0.15) return null;
  const n = norm(t);
  return HEADS.find(([r]) => r.test(n))?.[1] ?? null;
}

const ALT = /^\(?([A-Ea-e])\)\s*(.*)$/;
const CONTEXT = /^(texto|leia|atencao|instruc|considere o (texto|seguinte texto)|as questoes|para responder|o texto|read the|text )/;

function clean(text: string): string[] {
  const raw = text
    .replace(/\r/g, '')
    .replace(/\f/g, '\n')
    .replace(/­/g, '')
    .split('\n')
    // várias alternativas na mesma linha: "(A) 10 (B) 20"
    .flatMap((l) => (/\([A-E]\).*\([B-E]\)/.test(l) ? l.split(/(?=\([A-E]\)\s*\S)/) : [l]))
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const freq = new Map<string, number>();
  const sig = (l: string) => l.replace(/\d+/g, '#');
  for (const l of raw) freq.set(sig(l), (freq.get(sig(l)) ?? 0) + 1);
  // cabeçalhos e rodapés se repetem em todas as páginas
  return raw.filter((l) => !(freq.get(sig(l))! >= 4 && l.length > 8 && !ALT.test(l) && !headOf(l)) && !/^(p[áa]gina|pag\.?)\s*\d+/i.test(l) && !/^(RASCUNHO|PCI Concursos|www\.)/i.test(l));
}

export function parseExam(text: string): Parsed[] {
  const lines = clean(text);
  const out: Parsed[] = [];
  let subj: string | undefined;
  let cur: { n: number; q: string[]; a: string[][]; s?: string } | null = null;
  let ctx: { t: string[]; from: number; to: number } | null = null;
  let pending: string[] = [];

  const isStart = (i: number): { n: number; rest: string } | null => {
    const m = lines[i].match(/^(?:quest[ãa]o\s*)?0*(\d{1,3})\s*[.)\-–]?\s*(.*)$/i);
    if (!m) return null;
    const n = Number(m[1]);
    if (cur ? n !== cur.n + 1 : n > 200 || n < 1) return null;
    if (cur && cur.a.length < 4) return null;
    if (m[2] && /^[a-z%,;]/.test(m[2])) return null;
    // precisa haver alternativas A e B logo adiante
    let k = 0;
    for (let j = i + 1; j < Math.min(lines.length, i + 90); j++) {
      const a = lines[j].match(ALT);
      if (a && a[1].toUpperCase() === 'AB'[k] && ++k === 2) return { n, rest: m[2] };
    }
    return null;
  };
  const push = () => {
    if (!cur) return;
    const a = cur.a.map((x) => x.join(' ').replace(/(\p{L})- (\p{Ll})/gu, '$1$2').trim());
    if (cur.q.length && a.length >= 2) {
      const c = ctx && cur.n >= ctx.from && cur.n <= ctx.to ? ctx.t.join('\n') + '\n' : '';
      out.push({ n: cur.n, q: c + join(cur.q), a, c: null, s: cur.s });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const st = isStart(i);
    if (st) {
      push();
      if (pending.length) {
        const all = norm(pending.join(' '));
        const r = all.match(/questoes(?: de)?(?: numeros)? (?:numeros? )?(\d+)\D{1,12}(\d+)/);
        ctx = { t: pending, from: r ? Number(r[1]) : st.n, to: r ? Number(r[2]) : st.n };
        pending = [];
      }
      cur = { n: st.n, q: st.rest ? [st.rest] : [], a: [], s: subj };
      continue;
    }
    const h = headOf(l);
    if (h && (!cur || cur.a.length >= 4)) {
      subj = h;
      continue;
    }
    if (!cur) {
      if (CONTEXT.test(norm(l)) || pending.length) pending.push(l);
      continue;
    }
    const a = l.match(ALT);
    if (a && a[1].toUpperCase().charCodeAt(0) - 65 === cur.a.length && !pending.length) {
      cur.a.push(a[2] ? [a[2]] : []);
      continue;
    }
    if (pending.length || (cur.a.length >= 4 && CONTEXT.test(norm(l)))) pending.push(l);
    else if (cur.a.length) cur.a.at(-1)!.push(l);
    else cur.q.push(l);
  }
  push();
  return out;
}

/** Junta as linhas quebradas do PDF, preservando itens (I, II…), comandos e parágrafos. */
function join(ls: string[]): string {
  const out: string[] = [];
  for (const l of ls) {
    const prev = out.at(-1);
    const item = /^(?:[IVX]{1,4}\s*[.\-–)]|[•▪\-–]\s|\(\s*\)|\d\.\s)/.test(l);
    if (!prev || item || (/[.:;!?]$/.test(prev) && /^[\p{Lu}"“(]/u.test(l) && prev.length < 75)) out.push(l);
    else out[out.length - 1] = /\p{L}-$/u.test(prev) && /^\p{Ll}/u.test(l) ? prev.slice(0, -1) + l : prev + ' ' + l;
  }
  return out.join('\n');
}

/** Aceita "1-A 2-B", "01 C", tabelas (linha de números e linha de letras) ou só "ABCDE…". */
export function parseKey(text: string, total: number): Map<number, number> {
  const val = (s: string) => (/^[A-E]$/i.test(s) ? s.toUpperCase().charCodeAt(0) - 65 : -1);
  const out = new Map<number, number>();
  const t = text.replace(/anulad[ao]s?/gi, '*').replace(/\r/g, '');
  const pairs = [...t.matchAll(/(?<!\d)0*(\d{1,3})\s*[-–.:)=]?\s*([A-E]|\*|X|#)(?![\p{L}\d])/giu)];
  const uniq = new Map(pairs.map((m) => [Number(m[1]), val(m[2])]));
  if (uniq.size >= Math.max(3, total * 0.6)) return uniq;
  // linhas alternadas: números em cima, letras embaixo
  let nums: number[] = [];
  for (const l of t.split('\n')) {
    const n = l.match(/\b\d{1,3}\b/g);
    const a = l.match(/(?<![\p{L}\d])([A-E]|\*|X)(?![\p{L}\d])/gu);
    if (n && n.length > 1 && !a) nums = n.map(Number);
    else if (a && nums.length && a.length === nums.length) {
      nums.forEach((x, i) => out.set(x, val(a[i])));
      nums = [];
    }
  }
  if (out.size >= Math.max(3, total * 0.6)) return out;
  const seq = t.replace(/[^A-EX*]/g, '');
  if (seq.length === total || (seq.length >= 3 && /^[A-EX*\s,;]+$/.test(t.trim()))) [...seq].forEach((c, i) => out.set(i + 1, val(c)));
  return out;
}

const STOP = new Set('que com para por uma dos das nao sua seu suas seus pela pelo mais como aos ser foi sao tem sobre entre apenas qual quando pode deve essa esse esta este isso caso cada ainda nos nas sem seja art lei inciso paragrafo correto afirma afirmativa afirmar alternativa considere seguinte seguintes acordo conforme nessa nesse hipotese situacao questao'.split(' ').map((w) => w.slice(0, 7)));
const tokens = (t: string) => (norm(t).match(/[a-z0-9]{3,}/g) ?? []).map((w) => w.slice(0, 7)).filter((w) => !STOP.has(w) && !/^\d+$/.test(w));
const tf = (ts: string[]) => {
  const m = new Map<string, number>();
  for (const t of ts) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
};

/** Compara o texto da questão com o de cada aula (TF-IDF), com bônus para as palavras-chave. */
export function classifier(lessons: Lesson[]) {
  const docs = lessons.map((l) => ({
    id: l.id,
    s: l.s,
    v: tf(tokens([l.t, l.t, ...l.k, ...l.k, ...l.k, ...l.blocks.map((b) => b.html.replace(/<[^>]+>/g, ' ')), ...l.qs.map((q) => q.q.replace(/<[^>]+>/g, ' '))].join(' '))),
    words: [...new Set(l.k.map((k) => norm(k).trim()).filter((k) => k.length > 3))],
    len: 0,
  }));
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.v.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: string) => Math.log((docs.length + 1) / ((df.get(t) ?? 0) + 0.5));
  const w = (n: number, t: string) => (1 + Math.log(n)) * idf(t);
  for (const d of docs) d.len = Math.sqrt([...d.v].reduce((a, [t, n]) => a + w(n, t) ** 2, 0)) || 1;
  const family: Record<string, string[]> = { tri: ['tri', 'ref', 'fed', 'mun', 'ba'], fed: ['fed', 'ref', 'ba', 'mun', 'tri'], rlm: ['rlm', 'est'], est: ['est', 'rlm'], eco: ['eco', 'con'] };
  return (text: string, s?: string): { l?: string; s?: string; score: number } => {
    const q = tf(tokens(text));
    const t = ` ${norm(text).replace(/[^a-z0-9%]+/g, ' ')} `;
    const len = Math.sqrt([...q].reduce((a, [x, n]) => a + (df.has(x) ? w(n, x) ** 2 : 0), 0)) || 1;
    const allow = s && docs.some((d) => d.s === s) ? (family[s] ?? [s]) : null;
    let best = { l: undefined as string | undefined, s, score: 0 };
    for (const d of docs) {
      if (allow && !allow.includes(d.s)) continue;
      let dot = 0;
      for (const [x, n] of q) {
        const m = d.v.get(x);
        if (m) dot += w(n, x) * w(m, x);
      }
      let sc = dot / (len * d.len);
      for (const k of d.words) if (t.includes(` ${k.replace(/[^a-z0-9%]+/g, ' ')} `)) sc += 0.025 * k.split(' ').length;
      if (d.s === s) sc *= 1.1;
      if (sc > best.score) best = { l: d.id, s: d.s, score: sc };
    }
    return best.score >= 0.1 ? best : { s, score: best.score };
  };
}
