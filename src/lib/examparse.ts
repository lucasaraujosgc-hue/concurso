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
  /** texto de apoio */
  x?: string;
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
/** Títulos que encerram a disciplina anterior, mas não têm correspondente nas aulas. */
const OTHER = /^(prova de )?(conhecimentos? (especificos?|basicos?|gerais|complementares)|legislacao( [ivx]+| especifica| institucional| aplicada)?|atualidades|etica( .*)?|direito (civil|penal|empresarial|comercial|processual|financeiro|do trabalho)( .*)?|governanca( .*)?|lingua espanhola|espanhol|arquivologia)$/;
const isUpper = (t: string) => t.replace(/[^\p{Lu}]/gu, '').length >= 0.7 * t.replace(/[^\p{L}]/gu, '').length;
/** Título de disciplina: linha curta, em maiúsculas ou com iniciais maiúsculas, com o nome da matéria. Devolve '' se a matéria não existe aqui. */
export function headOf(line: string): string | null {
  const t = line.replace(/[^\p{L} ]/gu, ' ').trim();
  if (t.length < 5 || t.length > 90 || /[.;:?,]$/.test(line.trim())) return null;
  if (!isUpper(t)) {
    // "Direito Tributário", "Língua Portuguesa": poucas palavras, as principais com inicial maiúscula
    const w = t.split(/\s+/);
    if (w.length > 7 || !w.filter((x) => x.length > 3).every((x) => /^\p{Lu}/u.test(x))) return null;
  }
  const n = norm(t);
  return HEADS.find(([r]) => r.test(n))?.[1] ?? (OTHER.test(n.trim()) ? '' : null);
}

const BOARDS: [RegExp, string][] = [
  [/cesgranrio/, 'ces'],
  [/carlos chagas|concursosfcc|\bfcc\b/, 'fcc'],
  [/cebraspe|cespe/, 'cebraspe'],
  [/vunesp/, 'vunesp'],
  [/getulio vargas|\bfgv\b/, 'fgv'],
];
/** Banca, ano e tipo de concurso, pelo nome do arquivo e pela capa da prova. */
export function guessInfo(text: string): { b?: string; year?: number; fiscal: boolean } {
  const t = norm(text);
  const cover = t.slice(0, 6000);
  const b = BOARDS.find(([r]) => r.test(cover))?.[1] ?? BOARDS.find(([r]) => r.test(t))?.[1];
  const years = new Map<string, number>();
  for (const [y] of cover.matchAll(/\b20[0-3]\d\b/g)) years.set(y, (years.get(y) ?? 0) + 1);
  const year = Number([...years].sort((a, z) => z[1] - a[1] || Number(z[0]) - Number(a[0]))[0]?.[0]) || undefined;
  return { b, year, fiscal: /auditor[ -]?(fiscal|do tesouro)|fiscal de (tributos|rendas)|agente fiscal|analista tributario|\bsefaz\b|receita (federal|estadual|municipal)|secretaria (da|de|municipal da|de estado da) fazenda/.test(cover) };
}

/** Estilos de alternativa, do mais comum nas bancas ao menos comum. */
const STYLES: RegExp[] = [/^\(\s*([A-E])\s*\)\s*(.*)$/, /^([A-E])\s?\)\s*(.*)$/, /^\(?\s*([a-e])\s?\)\s*(.*)$/, /^([A-E])\s?[.\-–]\s+(.*)$/, /^([A-E])\s+(\S.*)$/];
const CONTEXT = /^(textos?\b|leia|atencao|instruc|considere o (texto|seguinte texto)|as questoes|para responder|responda as questoes|o texto|read the|text\b)/;
const TEXTUAL = /\b(textos?|linhas?|paragrafos?|trecho|cronica|autora?|narrador|text|lines?|paragraphs?|author|passage|according to)\b/;
const NUMBERS = ['', 'uma', 'duas', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const ALONE = /^0*(\d{1,3})$/;

/** Frases de comando que se repetem de propósito e nunca são cabeçalho. */
const COMMAND = /corret|errad|afirma|assinale|considere|analise|assertiva|\bitens\b|\btexto|abaixo|a seguir|seguinte|verdadeir|[:,;]$/i;

/** Fontes de símbolos (Symbol) que o PDF entrega em código privado: U+F0xx → sinal de verdade. */
const SYMBOL: Record<number, string> = Object.fromEntries(
  '22∀ 24∃ 2b+ 2d− 3c< 3d= 3e> 44Δ 53Σ 57Ω 61α 62β 64δ 65ε 6cλ 6dμ 70π 72ρ 73σ 71θ a3≤ a5∞ ab↔ ac← ae→ b0° b1± b3≥ b4× b7• b8÷ b9≠ bb≈ c6∅ c7∩ c8∪ c9⊃ cc⊂ cd⊆ ce∈ cf∉ d6√ d8¬ d9∧ da∨ db⇔ de⇒ e5∑ f2∫'.split(' ').map((x) => [0xf000 + parseInt(x.slice(0, 2), 16), x.slice(2)]),
);
const symbols = (t: string) =>
  t
    // o "ℓ" de "linha", nas referências ao texto: (ℓ. 21-22)
    .replace(/[\ue000-\uf8ff](?=\.\s*\d)/g, 'l')
    .replace(/(^|\n)(\s*)[\uf0a7\uf0b7\uf0d8\uf0fc\uf076](?=\s)/g, '$1$2•')
    .replace(/[\uf000-\uf0ff]/g, (c) => SYMBOL[c.charCodeAt(0)] ?? ' ');

function clean(text: string): string[] {
  const sig = (l: string) => l.replace(/\d+/g, '#');
  const pages = symbols(text)
    .replace(/\r/g, '')
    .replace(/\u00ad/g, '')
    .split('\f')
    .map((p) =>
      // "RASCUNHO" na vertical, uma letra por linha
      `\n${p}\n`
        .replace(/\n\s*R\s*A\s*S\s*C\s*U\s*N\s*H\s*O\s*(?=\n)/g, '\n')
        .split('\n')
        .map((l) => l.replace(/[\s\u00a0\ufffd]+/g, ' ').trim())
        .filter((l) => l && !WEB.test(l) && !/^RASCUNHO/i.test(l)),
    )
    .filter((p) => p.length);
  // cabeçalhos e rodapés: linhas que se repetem no começo ou no fim de várias páginas
  const E = 7;
  const edge = (i: number, n: number) => i < E || i >= n - E;
  const freq = new Map<string, number>();
  for (const p of pages) for (const s of new Set(p.filter((_, i) => pages.length < 3 || edge(i, p.length)).map(sig))) freq.set(s, (freq.get(s) ?? 0) + 1);
  // texto colado, sem quebras de página: só a repetição denuncia o cabeçalho
  const loose = new Map<string, number>();
  if (pages.length < 3) for (const l of pages.flat()) loose.set(sig(l), (loose.get(sig(l)) ?? 0) + 1);
  const min = Math.max(3, Math.ceil(pages.length * 0.3));
  const isAlt = (l: string) => STYLES.slice(0, 3).some((r) => r.test(l));
  const furniture = (l: string, i: number, n: number) => {
    if (l.length < 4 || isAlt(l) || COMMAND.test(l) || /^quest[ãa]o\s*\d/i.test(l)) return false;
    return pages.length < 3 ? loose.get(sig(l))! >= 4 && l.length > 8 : edge(i, n) && freq.get(sig(l))! >= min;
  };
  return pages.flatMap((p) => p.filter((l, i) => !furniture(l, i, p.length))).flatMap(splitAlts);
}
/** Separa as alternativas que vieram na mesma linha: "(A) 10 (B) 20". */
function splitAlts(l: string): string[] {
  const m = l.match(/^(\(?)([A-D])\)/);
  if (!m) return [l];
  const next = `${m[1]}${String.fromCharCode(m[2].charCodeAt(0) + 1)})`;
  const i = l.indexOf(' ' + next);
  return i < 0 ? [l] : [l.slice(0, i).trim(), ...splitAlts(l.slice(i + 1))];
}

type Cand = { i: number; n: number; rest: string; w: number };

/** Grupos de alternativas em sequência (A, B, C, D e, se houver, E): é o sinal mais firme de uma questão. */
function groups(lines: string[], re: RegExp): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  const flush = () => cur.length >= 4 && out.push(cur);
  lines.forEach((l, i) => {
    const m = l.match(re);
    if (!m) return;
    const k = m[1].toUpperCase().charCodeAt(0) - 65;
    if (k === cur.length) cur.push(i);
    else if (k === 0) {
      flush();
      cur = [i];
    }
  });
  flush();
  return out;
}

/** Linhas que são só a numeração lateral do texto (5, 10, 15…). */
function rulers(lines: string[]): Set<number> {
  const out = new Set<number>();
  const val = (i: number) => Number(lines[i]?.match(ALONE)?.[1] ?? NaN);
  for (let i = 0; i < lines.length; i++)
    if (val(i) % 5 === 0 && val(i + 1) === val(i) + 5) {
      out.add(i);
      out.add(i + 1);
    }
  return out;
}

/** Escolhe o número de cada questão pela coerência da sequência inteira: a ordem pode saltar quando a página tem colunas. */
function numbering(opts: Cand[][]): (Cand | null)[] {
  type S = { c: Cand | null; n: number; sc: number; p: S | null };
  const step = (p: number, n: number) => (n === p + 1 ? 6 : n === p ? -9 : n < p ? -2 : n <= p + 8 ? -1 : -4);
  let layer: S[] = [{ c: null, n: 0, sc: 0, p: null }];
  for (const o of opts) {
    const next: S[] = o.map((c) => {
      let best: S | null = null;
      for (const s of layer) {
        const sc = s.sc + c.w + c.i * 1e-5 + (s.p ? step(s.n, c.n) : c.n === 1 ? 3 : 0);
        if (!best || sc > best.sc) best = { c, n: c.n, sc, p: s };
      }
      return best!;
    });
    // sem número legível: segue a contagem
    const b = layer.reduce((a, s) => (s.sc > a.sc ? s : a));
    next.push({ c: null, n: b.n + 1, sc: b.sc - 2, p: b });
    layer = next;
  }
  const out: (Cand | null)[] = [];
  for (let s: S | null = layer.reduce((a, x) => (x.sc > a.sc ? x : a)); s?.p; s = s.p) out.unshift(s.c ?? { i: -1, n: s.n, rest: '', w: 0 });
  return out;
}

/** Há PDFs em que as letras (A) a (E) saem todas antes dos textos: reparte as linhas seguintes entre elas. */
function spread(a: string[], tail: string[], re: RegExp) {
  const ls = [tail[0]?.match(re)?.[2] ?? '', ...tail.slice(1)].filter(Boolean);
  const items: string[] = [];
  for (const l of ls) {
    const prev = items.at(-1);
    if (prev !== undefined && ls.length > a.length && !/[.;!?]$/.test(prev)) items[items.length - 1] = prev + ' ' + l;
    else items.push(l);
  }
  if (items.length >= a.length && items.length <= a.length + 1) a.forEach((_, i) => (a[i] = items[i]));
}

/** Lê o texto nas duas ordens do PDF (por coluna e corrida) e fica com a que rende mais questões completas. */
export function bestText(texts: string[]): { text: string; qs: Parsed[] } {
  const score = (qs: Parsed[]) => qs.reduce((n, q) => n + (q.a.every(Boolean) ? 1 : 0.4) * (q.a.at(-1)!.length > 600 ? 0.6 : 1), 0);
  return texts.map((text) => ({ text, qs: parseExam(text) })).reduce((x, y) => (score(y.qs) > score(x.qs) + 0.01 ? y : x));
}

export function parseExam(text: string): Parsed[] {
  const lines = clean(text);
  const found = STYLES.map((re) => ({ re, g: groups(lines, re) }));
  // o formato que mais aparece é o da prova; os outros são instruções de capa e citações
  const { re, g } = found.reduce((a, b) => (b.g.length > a.g.length * 1.2 ? b : a));
  if (!g.length) return [];
  const ruler = rulers(lines);
  const size = Math.max(...g.map((x) => x.length)) > 4 && g.filter((x) => x.length > 4).length > g.length / 3 ? 5 : 4;
  const wide = [...lines].map((l) => l.length).sort((a, b) => a - b)[Math.floor(lines.length * 0.8)] ?? 60;
  const junk = (i: number) => ruler.has(i) || ALONE.test(lines[i]) || /^\p{Lu}{1,2}$/u.test(lines[i]);

  // fim da última alternativa: para na linha que já não é continuação
  const endOf = (b: number[], lim: number) => {
    let i = b.at(-1)! + 1;
    for (; i < lim; i++) {
      const prev = lines[i - 1];
      const l = lines[i];
      if (junk(i) || CONTEXT.test(norm(l))) break;
      // "Economia" pode ser título ou o fim de "Ministério da / Economia"
      if (headOf(l) !== null && (isUpper(l) || /[.;:!?)”"]$/.test(prev) || ALONE.test(lines[i + 1] ?? ''))) break;
      if (/^\p{Ll}/u.test(l) || /[-,]$/.test(prev)) continue;
      if (/[.;:!?)\]”"]$/.test(prev) || prev.length < wide * 0.6) break;
    }
    return i;
  };
  const start = (k: number) => (k ? g[k - 1].at(-1)! + 1 : 0);
  const opts = g.map((b, k) => {
    const out: Cand[] = [];
    for (let i = start(k); i < b[0]; i++) {
      const l = lines[i];
      const q = l.match(/^quest[ãa]o\s*(?:n[ºo°.]*\s*)?0*(\d{1,3})\b\s*[.:)\-–]*\s*(.*)$/i);
      const s = !q && l.match(/^0*(\d{1,3})\s*[.)\-–:]?$/);
      const p = !q && !s && l.match(/^0*(\d{1,3})\s*[.)\-–]\s*([\p{Lu}\d"“‘'(].*)$/u);
      const t = !q && !s && !p && l.match(/^0*(\d{1,3})\s+([\p{Lu}"“(].*)$/u);
      const m = q || s || p || t;
      if (!m) continue;
      const n = Number(m[1]);
      const rest = s ? '' : m[2];
      if (n < 1 || n > 250) continue;
      // precisa sobrar enunciado entre o número e a alternativa A
      let len = rest.length;
      for (let j = i + 1; j < b[0] && len < 12; j++) if (!junk(j)) len += lines[j].length;
      if (len < 6) continue;
      out.push({ i, n, rest, w: (q ? 5 : s ? (ruler.has(i) ? 0.5 : 3) : p ? 2 : 1) - (b[0] - i > 70 ? 2 : 0) });
    }
    return out.length > 60 ? out.slice(-60) : out;
  });
  const nums = numbering(opts);

  /** onde começa a questão k: na linha do número ou, sem número, na primeira linha depois da questão anterior */
  const head = (k: number) => (k >= g.length ? lines.length : nums[k]!.i >= 0 ? nums[k]!.i : k ? endOf(g[k - 1], g[k][0]) : g[k][0]);

  // 1ª passada: títulos de disciplina e textos de apoio, que ficam entre uma questão e outra
  type Ctx = { t: string[]; k: number; s?: string; label?: string; from?: number; to?: number; used: Parsed[] };
  const ctxs: Ctx[] = [];
  const subjOf: (string | undefined)[] = [];
  let subj: string | undefined;
  g.forEach((_, k) => {
    let seg: string[] = [];
    let sure = k > 0;
    const close = () => {
      const all = norm(seg.join(' '));
      if (sure && (all.length >= 160 || (seg.length && CONTEXT.test(norm(seg[0])) && all.length > 40))) {
        const r = all.match(/questoes(?: de)?(?: numeros?)? (\d+)\D{1,12}(\d+)/);
        const w = all.match(/(?:as|proximas|seguintes) (duas|tres|quatro|cinco|seis|sete|oito|nove|dez)(?: proximas| seguintes)? questoes/);
        const n = nums[k]!.n;
        ctxs.push({ t: seg, k, s: subj, label: all.match(/^textos? ([ivx]+|\d)\b/)?.[1], from: r ? Number(r[1]) : w ? n : undefined, to: r ? Number(r[2]) : w ? n + NUMBERS.indexOf(w[1]) - 1 : undefined, used: [] });
      }
      seg = [];
    };
    for (let i = k ? endOf(g[k - 1], head(k)) : 0; i < head(k); i++) {
      if (junk(i)) continue;
      const l = lines[i];
      const h = headOf(l);
      if (h !== null) {
        if (k) close();
        seg = [];
        subj = h || undefined;
        sure = true;
        continue;
      }
      const nl = norm(l);
      if (!sure && CONTEXT.test(nl) && !/instruc|abaixo\.?$/.test(nl)) {
        sure = true;
        seg = [];
      } else if (seg.length && /^textos? ([ivx]+|\d)\b.{0,24}$/.test(nl)) close();
      seg.push(l);
    }
    close();
    subjOf.push(subj);
  });

  // 2ª passada: enunciado, alternativas e o texto de apoio de cada questão
  const out = new Map<number, Parsed>();
  const ctxOf = new Map<Parsed, Ctx>();
  g.forEach((b, k) => {
    const c = nums[k]!;
    const s = subjOf[k];
    const body: string[] = c.rest ? [c.rest] : [];
    for (let i = c.i >= 0 ? c.i + 1 : head(k); i < b[0]; i++) if (!junk(i)) body.push(lines[i]);
    const last = endOf(b, head(k + 1));
    const a = b.slice(0, size).map((i, j) => {
      const to = j + 1 < Math.min(b.length, size) ? b[j + 1] : last;
      const t = [lines[i].match(re)![2]];
      for (let x = i + 1; x < to; x++) if (!junk(x) || (ALONE.test(lines[x]) && !ruler.has(x) && !t[0])) t.push(lines[x]);
      return t.filter(Boolean).join(' ').replace(/(\p{L})- (\p{Ll})/gu, '$1$2').trim();
    });
    if (a.filter((x) => !x).length >= a.length - 1) {
      const from = b.at(-1)!;
      spread(a, lines.slice(from, head(k + 1)).filter((l, i) => !i || (!junk(from + i) && headOf(l) === null)), re);
    }
    const q = join(body);
    if (!q) return;
    const nq = norm(q);
    const named = nq.match(/\btextos? ([ivx]+|\d)\b/)?.[1];
    const x =
      ctxs.find((t) => t.from !== undefined && c.n >= t.from && c.n <= t.to!) ??
      (named ? (ctxs.findLast((t) => t.label === named && t.k <= k) ?? ctxs.find((t) => t.label === named)) : undefined) ??
      ctxs.findLast((t) => t.k === k) ??
      ctxs.findLast((t) => t.k < k && t.from === undefined && t.s === s && (s === 'por' || s === 'ing') && TEXTUAL.test(nq));
    const p: Parsed = { n: c.n, q, a, c: null, s };
    out.set(c.n, p);
    if (x) {
      x.used.push(p);
      ctxOf.set(p, x);
    }
  });
  for (const [p, x] of ctxOf) {
    // se alguma questão cita a linha do texto, as quebras originais ficam, para dar para contar
    const cites = x.used.some((u) => /\(\s*(?:\S{1,2}|linhas?|lines?)?\.?\s*\d+(?:\s*[-–e]\s*\d+)?\s*\)|\b(linhas?|lines?)\s+\d/i.test(u.q));
    p.x = cites ? x.t.join('\n').replace(/(\p{L})-\n(\p{Ll}+[.,;:!?)”"]*) ?/gu, '$1$2\n') : join(x.t);
  }
  return [...out.values()].sort((a, b) => a.n - b.n);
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

/** Marcas de sites e numeração de página que sobram no texto do PDF. */
const WEB = /^(www\.|https?:|pcimarkpci|pci concursos|p[áa]gina\b|p[áa]g\.?\s*\d|\d+\s*\/\s*\d+$)/i;

export interface KeyVersion {
  t: string;
  /** número da questão → índice da correta (−1 anulada) */
  m: Map<number, number>;
}

/**
 * Lê o gabarito e devolve uma versão para cada cargo, tipo de prova ou caderno que houver no texto.
 * Aceita "1-A 2-B", "01 C", linha de números sobre linha de letras, colunas por cargo ou só "ABCDE…".
 */
export function parseKeys(text: string, total = 0): KeyVersion[] {
  const val = (s: string) => (/^[A-E]$/.test(s) ? s.charCodeAt(0) - 65 : -1);
  let t = text
    .replace(/\r/g, '')
    .replace(/\f/g, '\n')
    .replace(/(?<!\p{L})(anulad[ao]s?|nula|an|anul\.?)(?!\p{L})/giu, '*')
    .replace(/\(\s*(?:[ivx]+|\*+|\d)\s*\)/g, ' ');
  if ((t.match(/\d\s*[-–.:)=]?\s*[A-E*](?!\p{L})/gu) ?? []).length < 3 && !/(?<!\p{L})[A-E](?!\p{L})/u.test(t)) t = t.toUpperCase();
  const lines = t.split('\n').map((l) => l.replace(/[\s\u00a0|]+/g, ' ').trim()).filter((l) => l && !WEB.test(l));
  const isL = (s: string) => /^[A-EX*#]$/.test(s);
  const isN = (s: string) => /^\d{1,3}$/.test(s);
  type Row = { k: [number, number][][] } | { h: string };
  const rows: Row[] = [];
  const single = (k: [number, number][]) => rows.push({ k: [k] });
  let order: 'n' | 'l' | null = null;
  let open: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const w = l.split(' ');
    // um item por linha: todos os números e depois todas as letras, ou número e letra alternados
    if (w.length === 1 && (isN(l) || isL(l))) {
      let j = i;
      while (j < lines.length && (isN(lines[j]) || isL(lines[j]))) j++;
      const run = lines.slice(i, j);
      const ns = run.filter(isN);
      const ls = run.filter(isL);
      i = j - 1;
      if (ns.length >= 3 && ns.length === ls.length && run.slice(0, ns.length).every(isN)) {
        single(ns.map((n, x) => [Number(n), val(ls[x])]));
        continue;
      }
      if (!order && run.length >= 4 && run.every((x, k) => isN(x) === (k % 2 === 0) || isL(x) === (k % 2 === 0))) order = isN(run[0]) ? 'n' : 'l';
      if (!order) continue;
      const k: [number, number][] = [];
      for (const x of run) {
        const opens = order === 'n' ? isN(x) : isL(x);
        if (opens) open = x;
        else if (open !== null) {
          k.push(order === 'n' ? [Number(open), val(x)] : [Number(x), val(open)]);
          open = null;
        }
      }
      if (k.length) single(k);
      continue;
    }
    // linha só de números sobre linha só de letras
    if (w.length > 1 && w.every(isN)) {
      const n2 = lines[i + 1]?.split(' ') ?? [];
      if (n2.length === w.length && n2.every(isL)) {
        single(w.map((n, x) => [Number(n), val(n2[x])]));
        i++;
      }
      continue;
    }
    // "12 A C B": uma coluna por cargo ou tipo
    if (w.length > 2 && isN(w[0]) && w.slice(1).every(isL)) {
      rows.push({ k: w.slice(1).map((x) => [[Number(w[0]), val(x)]]) });
      continue;
    }
    const pairs = [...l.matchAll(/(?<![\d/.,])0*(\d{1,3})\s*[-–.:)=]?\s*([A-E]|\*|X|#)(?![\p{L}\d])/gu)];
    const rest = pairs.reduce((s, m) => s.replace(m[0], ' '), l).replace(/[^\p{L}]/gu, '').length;
    if (pairs.length && (rest <= 3 || (pairs.length >= 3 && rest < 40))) {
      const cols: [number, number][][] = [];
      const seen = new Map<number, number>();
      for (const m of pairs) {
        const n = Number(m[1]);
        const c = seen.get(n) ?? 0;
        seen.set(n, c + 1);
        (cols[c] ??= []).push([n, val(m[2])]);
      }
      rows.push({ k: cols });
      continue;
    }
    if (!w.every((x) => isN(x) || isL(x))) rows.push({ h: l });
  }

  type Block = { head: string[]; cols: Map<number, number>[] };
  const blocks: Block[] = [];
  let head: string[] = [];
  let cur: Block | null = null;
  for (const r of rows) {
    if ('h' in r) {
      head.push(r.h);
      continue;
    }
    const again = cur && r.k[0].some(([n]) => cur!.cols[0].has(n));
    if (!cur || again || r.k.length > cur.cols.length || (r.k.length < cur.cols.length && r.k.length === 1 && r.k[0].length > 1)) {
      cur = { head, cols: r.k.map(() => new Map()) };
      blocks.push(cur);
      head = [];
    } else if (r.k.length < cur.cols.length) {
      // faltou uma coluna nesta linha e não dá para saber qual: melhor sem gabarito do que com o errado
      continue;
    }
    r.k.forEach((c, j) => c.forEach(([n, a]) => cur!.cols[j].set(n, a)));
  }

  const common = new Map<string, number>();
  for (const b of blocks) for (const h of new Set(b.head)) common.set(h, (common.get(h) ?? 0) + 1);
  const name = (b: Block) => {
    const own = b.head.filter((h) => blocks.length === 1 || common.get(h)! <= blocks.length / 2);
    const key = own.filter((h) => /cargo|prova|tipo|caderno|auditor|analista|t[ée]cnico|especialidade|^[A-Z]?-?\d{2,4}\s*[-–]/i.test(h));
    return (key.length ? key : own).slice(0, 2).join(', ').slice(0, 110);
  };
  const names = (b: Block) => {
    const c = b.cols.length;
    for (const h of [...b.head].reverse()) {
      const m = h.match(/(?:prova|tipo|caderno|vers[ãa]o|n[íi]vel|cargo)\s*:?\s*[\p{L}\d]+/giu);
      if (m?.length === c) return m;
      const w = h.split(' ');
      if ((w.length === c || w.length === c + 1) && w.slice(-c).every((x) => x.length <= 12)) return w.slice(-c);
    }
    return b.cols.map((_, j) => `Coluna ${j + 1}`);
  };
  const out: KeyVersion[] = [];
  const used = new Set<Block>();
  blocks.forEach((b, i) => {
    if (b.cols.length === 1) return;
    // a parte comum (conhecimentos básicos) vem antes das colunas por cargo
    const base = blocks.slice(0, i).findLast((x) => x.cols.length === 1 && ![...x.cols[0].keys()].some((n) => b.cols[0].has(n)));
    if (base) used.add(base);
    names(b).forEach((t, j) => out.push({ t, m: new Map([...(base?.cols[0] ?? []), ...b.cols[j]]) }));
  });
  let prev: Map<number, number> | null = null;
  for (const b of blocks) {
    if (b.cols.length > 1 || used.has(b)) continue;
    const m = new Map(b.cols[0]);
    const min = Math.min(...m.keys());
    if (min > 1 && prev) for (const [n, a] of prev) if (n < min) m.set(n, a);
    prev = m;
    out.push({ t: name(b), m });
  }
  // versões iguais viram uma só
  const uniq = new Map<string, KeyVersion>();
  for (const v of out) {
    const k = [...v.m].sort((a, b) => a[0] - b[0]).join('|');
    if (!uniq.has(k)) uniq.set(k, v);
  }
  const res = [...uniq.values()].filter((v) => v.m.size >= 3 || (total > 0 && v.m.size >= total * 0.6));
  if (res.length) return res.map((v, i) => ({ ...v, t: v.t || `Versão ${i + 1}` }));
  // só as letras, em ordem
  const seq = t.replace(/[^A-EX*]/g, '');
  if (seq.length >= 3 && (seq.length === total || /^[A-EX*\s,;]+$/.test(t.trim()))) return [{ t: 'Versão 1', m: new Map([...seq].map((c, i) => [i + 1, val(c)])) }];
  return [];
}

/** Sugere a versão do gabarito cujo nome (cargo, "Prova 6", "Tipo 2") aparece na prova. Sem indício claro, −1: a pessoa escolhe. */
export function guessKey(ks: KeyVersion[], exam: string, ns: number[]): number {
  if (ks.length < 2) return ks.length - 1;
  const tidy = (x: string) =>
    norm(x)
      .replace(/^[a-z]?-?\d{2,4}\s*[-–]/, ' ')
      .replace(/\b(cargos?|funcao|opcao de vaga|gabarito|oficial|definitivo|prova objetiva|nivel (medio|superior)|classe \w)\b( d[aeo]s?)?/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const t = ` ${norm(exam).replace(/[^a-z0-9]+/g, ' ')} `;
  const cover = t.slice(0, 600);
  const parts = ks.map((k) => [...new Set([tidy(k.t), ...k.t.split(/\s[-–—]\s|[,:;]/).map(tidy)])].filter((x) => x.length > 7 || /^(prova|tipo|caderno|versao) \w+$/.test(x)));
  const sc = ks.map((k, i) => {
    if (ns.filter((n) => k.m.has(n)).length < ns.length * 0.8) return 0;
    return Math.max(0, ...parts[i].filter((x) => parts.filter((y) => y.includes(x)).length === 1).map((x) => t.split(` ${x} `).length - 2 + (cover.includes(` ${x} `) ? 2 : 0)));
  });
  const best = Math.max(...sc);
  return best > 0 && sc.filter((x) => x > best / 2).length === 1 ? sc.indexOf(best) : -1;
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
