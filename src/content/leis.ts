// Texto de lei: dispositivos, endereços ("113§1.I.a") e trechos cobrados. Usado no build, no app e nos testes.
// Os arquivos ficam em content/leis (texto) e content/letra (trechos e ligação com as aulas); o formato está no README.

/** Endereço de um dispositivo: artigo, parágrafo, inciso, alínea, item. Ex.: 113, 113§1, 150.VI.a, 1§u.pena */
export type Path = string;

/** [endereço, texto, última norma que mexeu nele, observação] */
export type Disp = [Path, string, string?, string?];
export interface Art {
  /** número do artigo: "113", "113-A" */
  a: string;
  d: Disp[];
}
export interface Page {
  /** primeiro artigo da página: é o nome dela, e a caneta fica presa a ele */
  k: string;
  t: string;
  /** título, capítulo e seção, do maior para o menor */
  h: string;
  arts: Art[];
}
export interface LeiMeta {
  id: string;
  /** "CTN" */
  curto: string;
  /** "Código Tributário Nacional" */
  nome: string;
  /** "Lei 5.172/1966" */
  norma: string;
  /** "do CTN", "da Lei 8.112/1990" */
  de: string;
  /** disciplina que dá a cor */
  s: string;
  fonte: string;
  /** data do texto (AAAA-MM-DD) e última norma que o alterou */
  texto: string;
  ultima: string;
  /** aviso de vigência, quando há */
  aviso?: string;
}
export interface Lei extends LeiMeta {
  pages: Page[];
}
/** O que o app carrega logo ao abrir: sem o texto. */
export interface LeiIndex extends LeiMeta {
  /** [primeiro artigo, título, seção da lei, artigos, palavras de cada artigo] */
  pages: [string, string, string, string[], number[]][];
}

/** p = prazo, número ou marco; e = exceção ou alcance; v = pode, deve ou é vedado; c = quem; d = conceito */
export type Cat = 'p' | 'e' | 'v' | 'c' | 'd';
export const CATS: Record<Cat, string> = { p: 'Prazos e números', e: 'Exceções e alcance', v: 'Pode, deve, vedado', c: 'Quem faz', d: 'Conceitos' };
export interface Trecho {
  /** norma:endereço:resumo do alvo */
  id: string;
  lei: string;
  p: Path;
  c: Cat;
  /** cai muito */
  top?: 1;
  /** as palavras da lei e em que ocorrência elas estão (0 = primeira) */
  w: string;
  k?: number;
  /** trocas plausíveis, todas erradas */
  x: string[];
  /** por que a banca troca isto */
  n?: string;
  /** achado pelo programa, não escolhido à mão */
  auto?: 1;
}
/** Faixa de dispositivos ligada a uma aula. */
export interface Faixa {
  lei: string;
  /** artigos inteiros */
  arts: string[];
  /** só estes dispositivos e o que estiver dentro deles ("37!" = só o caput); vazio = os artigos inteiros */
  only?: Path[];
}

// ---------- rótulos ----------
const ORD = '[ºo°ª]?';
const ROMAN = /^[IVXLCDM]+$/;
export interface Label {
  kind: 'art' | 'par' | 'inc' | 'ali' | 'item' | 'pena';
  n: string;
  rest: string;
}
/** Reconhece o começo de um dispositivo: "Art. 113.", "§ 1º", "IV -", "a)", "1.", "Pena -". */
export function labelOf(line: string): Label | null {
  let m = /^Art(?:igo)?\.?\s*(\d+(?:\.\d{3})?)\s*[ºo°]?\s*((?:-[A-Z]{1,2}))?(?![a-zà-ú])[\s.–—-]*(.*)$/su.exec(line);
  if (m) return { kind: 'art', n: m[1].replace('.', '') + (m[2] ?? ''), rest: m[3] };
  m = /^Par[áa]grafo\s+[úu]nico\s*[ºo°]?\s*[.:–—-]*\s*(.*)$/su.exec(line);
  if (m) return { kind: 'par', n: 'u', rest: m[1] };
  m = new RegExp(`^§\\s*(\\d+)\\s*${ORD}\\s*(-[A-Z])?(?![a-zà-ú])[\\s.–—-]*(.*)$`, 'su').exec(line);
  if (m) return { kind: 'par', n: m[1] + (m[2] ?? ''), rest: m[3] };
  m = /^([IVXLCDM]+)(-[A-Z]{1,2})?\s*[–—-]\s*(.*)$/su.exec(line);
  if (m) return { kind: 'inc', n: m[1] + (m[2] ?? ''), rest: m[3] };
  m = /^([a-z]{1,2})(-[A-Z])?\)\s*(.*)$/su.exec(line);
  if (m) return { kind: 'ali', n: m[1] + (m[2] ?? ''), rest: m[3] };
  m = /^(\d{1,2})\s*(?:\.|\)|\s-)\s+(.*)$/su.exec(line);
  if (m) return { kind: 'item', n: m[1], rest: m[2] };
  m = /^Penas?\s*[:–—-]+\s*(.*)$/su.exec(line);
  if (m) return { kind: 'pena', n: 'pena', rest: m[1] };
  return null;
}

/** Guarda onde se está na lei e dá o endereço de cada rótulo novo. */
export class Cursor {
  art = '';
  private par = '';
  private inc = '';
  private ali = '';
  at(l: Label): Path {
    switch (l.kind) {
      case 'art':
        [this.art, this.par, this.inc, this.ali] = [l.n, '', '', ''];
        break;
      case 'par':
        [this.par, this.inc, this.ali] = ['§' + l.n, '', ''];
        break;
      case 'inc':
        [this.inc, this.ali] = ['.' + l.n, ''];
        break;
      case 'ali':
        this.ali = '.' + l.n;
        break;
      case 'pena':
        return `${this.art}${this.par}${this.inc}.pena`;
      case 'item':
        return `${this.art}${this.par}${this.inc}${this.ali}.${l.n}`;
    }
    return `${this.art}${this.par}${this.inc}${this.ali}`;
  }
}

const PART = /[§.][^.§]+/g;
export const artOf = (p: Path) => /^[^§.]+/.exec(p)![0];
const parts = (p: Path): string[] => [...(p.slice(artOf(p).length).match(PART) ?? [])];
/** Dispositivos de que este depende para fazer sentido: o inciso precisa do caput ou do parágrafo. */
export function parents(p: Path): Path[] {
  const a = artOf(p);
  const xs = parts(p);
  const out: Path[] = [];
  if (xs.length && !xs[0].startsWith('§')) out.push(a);
  for (let i = 1; i < xs.length; i++) out.push(a + xs.slice(0, i).join(''));
  return out;
}
/** "x" está dentro de "p" (ou é o próprio). */
export const inside = (x: Path, p: Path) => x === p || (x.startsWith(p) && (x[p.length] === '.' || x[p.length] === '§'));

const ordinal = (n: string) => (/^\d$/.test(n) ? n + 'º' : /^\d-/.test(n) ? n.replace('-', 'º-') : n);
/** Rótulo como aparece na margem do texto. */
export function margin(p: Path): string {
  const xs = parts(p);
  const last = xs.at(-1);
  if (!last) return `Art. ${ordinal(artOf(p))}${/^\d{2,}/.test(p) ? '.' : ''}`;
  if (last === '§u') return 'Parágrafo único.';
  if (last.startsWith('§')) return `§ ${ordinal(last.slice(1))}`;
  if (last === '.pena') return 'Pena:';
  const n = last.slice(1);
  if (/^[a-z]/.test(n)) return `${n})`;
  return ROMAN.test(n.replace(/-[A-Z]+$/, '')) ? `${n} -` : `${n}.`;
}
/** Endereço por extenso: "art. 150, § 1º, VI, a". */
export function cite(p: Path): string {
  const out = [`art. ${ordinal(artOf(p))}`];
  for (const x of parts(p)) {
    if (x === '§u') out.push('p. único');
    else if (x.startsWith('§')) out.push(`§ ${ordinal(x.slice(1))}`);
    else if (x === '.pena') out.push('pena');
    else out.push(/^\.[a-z]/.test(x) ? `"${x.slice(1)}"` : x.slice(1));
  }
  return out.join(', ');
}

/** Como se escreve nos arquivos de content/letra: "113 §1 I a", "113 pu", "1 pena". */
export function toPath(src: string): Path {
  const [a, ...rest] = src.trim().split(/\s+/);
  let p = a.replace(/[º.]/g, '');
  for (const t of rest) {
    if (t === 'pu') p += '§u';
    else if (t.startsWith('§')) p += t.replace('º', '');
    else p += '.' + t;
  }
  return p;
}

const VAL: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export const roman = (s: string) => [...s].reduce((a, c, i) => a + (VAL[c] < (VAL[s[i + 1]] ?? 0) ? -VAL[c] : VAL[c]), 0);
/** Ordem dos artigos: 113, 113-A, 114. */
export const artNum = (a: string) => {
  const [n, l = ''] = a.split('-');
  return Number(n) * 1000 + [...l].reduce((x, c) => x * 27 + c.charCodeAt(0) - 64, 0);
};

/** Resume uma lista de artigos: ["113","114","115","118"] → "113 a 115 e 118". */
export function span(arts: string[], order: string[]): string {
  const pos = arts.map((a) => order.indexOf(a)).sort((x, y) => x - y);
  const runs: [number, number][] = [];
  for (const n of pos) {
    const r = runs.at(-1);
    if (r && n === r[1] + 1) r[1] = n;
    else if (!r || n !== r[1]) runs.push([n, n]);
  }
  const t = runs.flatMap(([x, y]) => (x === y ? [ordinal(order[x])] : y === x + 1 ? [ordinal(order[x]), ordinal(order[y])] : [`${ordinal(order[x])} a ${ordinal(order[y])}`]));
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} e ${t.at(-1)}` : (t[0] ?? '');
}

// ---------- arquivo do texto ----------
/**
 * content/leis/*.md: cabeçalho "campo: valor", "---" e, por página, "=== artigo | título | seção da lei",
 * seguido de um dispositivo por linha. No fim da linha, {LC 236/2026} é a última alteração; "~ " abre observação.
 */
export function parseLei(text: string, err: (m: string) => void): Lei {
  const [head, ...body] = text.replace(/\r/g, '').split(/^---$/m);
  const meta: Record<string, string> = {};
  for (const l of head.split('\n')) {
    const at = l.indexOf(': ');
    if (at > 0) meta[l.slice(0, at)] = l.slice(at + 2).trim();
  }
  for (const k of ['id', 'curto', 'nome', 'norma', 'de', 's', 'fonte', 'texto', 'ultima']) if (!meta[k]) err(`norma sem o campo ${k}`);
  const pages: Page[] = [];
  const seen = new Set<Path>();
  let cur = new Cursor();
  for (const raw of body.join('---').split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('=== ')) {
      const [k, t, h = ''] = l.slice(4).split(' | ');
      pages.push({ k, t, h, arts: [] });
      cur = new Cursor();
      continue;
    }
    const page = pages.at(-1);
    if (!page) {
      err(`${meta.id}: texto antes da primeira página: ${l.slice(0, 60)}`);
      continue;
    }
    if (l.startsWith('~ ')) {
      const d = page.arts.at(-1)?.d.at(-1);
      if (d) d[3] = l.slice(2);
      continue;
    }
    const lab = labelOf(l);
    if (!lab) {
      err(`${meta.id}: linha sem rótulo: ${l.slice(0, 80)}`);
      continue;
    }
    const p = cur.at(lab);
    if (lab.kind === 'art') page.arts.push({ a: lab.n, d: [] });
    if (!page.arts.length) {
      err(`${meta.id}: dispositivo fora de artigo: ${l.slice(0, 60)}`);
      continue;
    }
    if (seen.has(p)) err(`${meta.id}: dispositivo repetido: ${cite(p)}`);
    seen.add(p);
    const m = /^(.*?)\s*\{([^{}]+)\}$/s.exec(lab.rest);
    const d: Disp = [p, (m ? m[1] : lab.rest).trim()];
    if (m) d[2] = m[2];
    page.arts.at(-1)!.d.push(d);
  }
  // a pena vem depois do último inciso, mas vale para o artigo (ou parágrafo) inteiro quando é uma só
  for (const a of pages.flatMap((p) => p.arts)) {
    const base = (p: Path) => p.slice(0, -'.pena'.length).replace(/\..*$/, '');
    const ps = a.d.filter((d) => d[0].endsWith('.pena'));
    for (const d of ps) if (ps.filter((x) => base(x[0]) === base(d[0])).length === 1) d[0] = `${base(d[0])}.pena`;
  }
  for (const p of pages) if (p.arts[0]?.a !== p.k) err(`${meta.id}: a página "${p.t}" devia se chamar ${p.arts[0]?.a}`);
  return { ...(meta as unknown as LeiMeta), pages };
}
export const gone = (text: string) => /^\((revogad|vetad)/i.test(text);
const words = (s: string) => s.split(/\s+/).length;
export function indexOf(l: Lei): LeiIndex {
  const { pages, ...meta } = l;
  return { ...meta, pages: pages.map((p) => [p.k, p.t, p.h, p.arts.map((a) => a.a), p.arts.map((a) => a.d.reduce((m, d) => m + (gone(d[1]) ? 0 : words(d[1])), 0))]) };
}

// ---------- trechos e aulas ----------
const squash = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36).slice(0, 5);
};
/** O endereço dentro de uma chave de registro: o servidor não aceita "§". */
export const keyOf = (p: Path) => p.replace('§', '-p');
export const fromKey = (k: string): Path => k.replace(/-p(?=\d|u$|u\.)/, '§');
export const trechoId = (lei: string, p: Path, w: string, k = 0) => `${lei}:${keyOf(p)}:${squash(w + (k ? '#' + k : ''))}`;

/** content/letra/NORMA.md: "ENDEREÇO categoria[!]: palavras da lei > troca | troca ~ nota". */
export function parseTrechos(lei: string, text: string, err: (m: string) => void): Trecho[] {
  const out: Trecho[] = [];
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    const m = /^(.+?) ([pevcd])(!?): (.+?) > (.+?)(?: ~ (.+))?$/.exec(l);
    if (!m) {
      err(`${lei}: linha fora do formato: ${l.slice(0, 90)}`);
      continue;
    }
    const p = toPath(m[1]);
    const occ = /^(.*?)#(\d)$/.exec(m[4]);
    const w = (occ ? occ[1] : m[4]).trim();
    const k = occ ? Number(occ[2]) - 1 : 0;
    const t: Trecho = { id: trechoId(lei, p, w, k), lei, p, c: m[2] as Cat, w, x: m[5].split(' | ').map((x) => x.trim()) };
    if (m[3]) t.top = 1;
    if (occ) t.k = k;
    if (m[6]) t.n = m[6].trim();
    out.push(t);
  }
  return out;
}

/** content/letra/aulas.md: "tri-obrigacao: ctn 113 a 118, 120; cf 146 III, 5 XXI a XXV, 37 caput". */
export function parseFaixas(text: string, orders: Map<string, string[]>, err: (m: string) => void): Map<string, Faixa[]> {
  const out = new Map<string, Faixa[]>();
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    const at = l.indexOf(': ');
    const id = l.slice(0, at);
    const xs: Faixa[] = [];
    for (const g of l.slice(at + 2).split(';').map((x) => x.trim()).filter(Boolean)) {
      const sp = g.indexOf(' ');
      const lei = g.slice(0, sp);
      const order = orders.get(lei);
      if (!order) {
        err(`aulas, ${id}: norma inexistente (${lei})`);
        continue;
      }
      const f: Faixa = { lei, arts: [] };
      const only: Path[] = [];
      for (const item of g.slice(sp + 1).split(',').map((x) => x.trim())) {
        const r = /^(\S+) a (\S+)$/.exec(item);
        if (r && order.includes(r[2])) {
          const [i, j] = [order.indexOf(r[1]), order.indexOf(r[2])];
          if (i < 0 || j < i) err(`aulas, ${id}: faixa inválida em ${lei}: ${item}`);
          else for (let n = i; n <= j; n++) (f.arts.push(order[n]), only.push(order[n]));
          continue;
        }
        const i = /^(\S+) ([IVXLC]+) a ([IVXLC]+)$/.exec(item);
        const bare = / caput$/.test(item);
        const p = toPath(i ? i[1] : item.replace(/ caput$/, ''));
        const a = artOf(p);
        if (!order.includes(a)) {
          err(`aulas, ${id}: artigo inexistente em ${lei}: ${item}`);
          continue;
        }
        if (!f.arts.includes(a)) f.arts.push(a);
        if (i) for (let n = roman(i[2]); n <= roman(i[3]); n++) only.push(`${a}.${toRoman(n)}`);
        else only.push(bare ? p + '!' : p);
      }
      if (only.some((p) => p !== artOf(p))) f.only = only;
      xs.push(f);
    }
    if (out.has(id)) err(`aulas: ${id} repetida`);
    out.set(id, xs);
  }
  return out;
}
const toRoman = (n: number) => {
  const t: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of t) while (n >= v) ((s += r), (n -= v));
  return s;
};
export const covers = (f: Faixa, lei: string, p: Path) => f.lei === lei && (f.only ? f.only.some((x) => (x.endsWith('!') ? p === x.slice(0, -1) : inside(p, x))) : f.arts.includes(artOf(p)));

/** Onde o alvo está no texto; -1 se não estiver. */
export function find(text: string, w: string, k = 0): number {
  let at = -1;
  for (let i = 0; i <= k; i++) {
    at = text.indexOf(w, at + 1);
    if (at < 0) return -1;
  }
  return at;
}
/** Troca sem a vírgula que ela leva dentro da frase. */
export const bare = (s: string) => s.replace(/^[,;:\s]+|[,;:\s]+$/g, '');
