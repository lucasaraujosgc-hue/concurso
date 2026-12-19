// Gera content/leis/*.md a partir do texto oficial já baixado (fora do repositório):
//   npx tsx scripts/leis.ts PASTA [norma…]
// PASTA tem um arquivo por norma, em Markdown (um parágrafo por dispositivo) ou JSON ({dispositivos: [{texto}]}).
// As páginas de um arquivo que já existe são mantidas, para a caneta continuar presa ao lugar certo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cursor, artNum, artOf, gone, inside, labelOf, parseLei, roman, type LeiMeta } from '../src/content/leis';
import { LEIS, type Fonte } from './leis.config';
import { PAGINAS } from './leis.paginas';

interface Item {
  p: string;
  t: string;
  raw: string;
  last?: string;
  obs?: string;
  off?: boolean;
  h: string[];
}

const NOTE =
  /\s*\*?\(\s*((?:“?["”]?Caput["”]?|Artigos?|Parágrafos?|Incisos?|Alíneas?|Al[ií]nea|Itens|Item|Redação|Inclu[ií]d|Acresc|Acrésc|Revogad|VETAD|Vide|Vigência|Produção|Regulament|Renumer|Denominação|Título|Capítulo|Seção|Subseção|Primitiv|Valores|Expressão|Expressões|Dispositivo|Execução|Declarad|Suspens|Eficácia|Numera|Transformad|Promulgad|Retificad|Parte|Penalidade|Pena com|Ementa|Vigente|Efeitos|Prorrog)[^()]*(?:\([^()]*\)[^()]*)*)\)\*?\.?/gi;
/** palavras de links da página oficial que sobram no fim do texto */
const LOOSE = /([.;:,]|\be|\bou)\s*(?:\(?(?:Regulamento|Vigência|Produção de efeitos?|Vide [^.;:]*|Parágrafo único renumerado[^.;:]*|\(?Incluído pela [^.;:]*)\)?\s*)+$/i;
const ACT = /(Lei Complementar|Emenda Constitucional de Revisão|Emenda Constitucional|Medida Provisória|Decreto-Lei|Decreto-lei|Decreto|Ato Complementar|Lei)\s+(?:n[º°o.]*\s*)?([\d.]+(?:-\d+)?)\s*,?\s+de\s+(?:\d{1,2}[º°]?\s*(?:\/\d{1,2}\/|\.\d{1,2}\.|\s*de\s+\w+\s+de\s+))?(\d{4})/gi;
const SHORT: Record<string, string> = { 'lei complementar': 'LC', 'emenda constitucional': 'EC', 'emenda constitucional de revisão': 'ECR', 'medida provisória': 'MP', 'decreto-lei': 'DL', decreto: 'Decreto', 'ato complementar': 'AC', lei: 'Lei' };
const LEVEL: Record<string, number> = { PARTE: 1, LIVRO: 1, TÍTULO: 2, TITULO: 2, CAPÍTULO: 3, CAPITULO: 3, SEÇÃO: 4, SECAO: 4, SUBSEÇÃO: 5 };
const HEAD = /^(PARTE|LIVRO|T[ÍI]TULO|CAP[ÍI]TULO|SEÇÃO|SUBSEÇÃO)\s+(?:[IVXLC]+(?:-[A-Z])?\b|PRIMEIR|SEGUND|TERCEIR|QUART|QUINT|[ÚU]NIC|GERAL|ESPECIAL)/i;

const NOUN: [RegExp, string][] = [
  ['união', 'União'], ['estados', 'Estados'], ['distrito federal', 'Distrito Federal'], ['municípios', 'Municípios'], ['congresso nacional', 'Congresso Nacional'],
  ['câmara dos deputados', 'Câmara dos Deputados'], ['senado federal', 'Senado Federal'], ['presidente', 'Presidente'], ['vice-presidente', 'Vice-Presidente'], ['república', 'República'],
  ['ministros de estado', 'Ministros de Estado'], ['conselho', 'Conselho'], ['poder legislativo', 'Poder Legislativo'], ['poder executivo', 'Poder Executivo'], ['poder judiciário', 'Poder Judiciário'],
  ['supremo tribunal federal', 'Supremo Tribunal Federal'], ['superior tribunal de justiça', 'Superior Tribunal de Justiça'], ['ministério público', 'Ministério Público'], ['tribunal de contas', 'Tribunal de Contas'],
  ['ibs', 'IBS'], ['cbs', 'CBS'], ['zona franca', 'Zona Franca'], ['manaus', 'Manaus'], ['simples nacional', 'Simples Nacional'], ['mei', 'MEI'], ['fazenda pública', 'Fazenda Pública'], ['previdência social', 'Previdência Social'],
  ['administração pública', 'Administração Pública'], ['constituição', 'Constituição'], ['comitê gestor', 'Comitê Gestor'], ['imposto seletivo', 'Imposto Seletivo'], ['amazônia ocidental', 'Amazônia Ocidental'], ['advocacia', 'Advocacia'], ['defensoria', 'Defensoria'],
  ['icms', 'ICMS'], ['iss', 'ISS'], ['ipi', 'IPI'], ['zpe', 'ZPE'], ['pis', 'PIS'], ['cofins', 'Cofins'], ['csll', 'CSLL'], ['forças armadas', 'Forças Armadas'], ['estado da bahia', 'Estado da Bahia'], ['receita federal', 'Receita Federal'], ['brasil', 'Brasil'], ['mercosul', 'Mercosul'],
].map(([a, b]) => [new RegExp(`(?<!\\p{L})${a}(?!\\p{L})`, 'gu'), b] as [RegExp, string]);
function sentence(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim().replace(/[.:]$/, '');
  if (!t) return t;
  const low = t === t.toUpperCase() || /^(D[AEO]S? )?[A-ZÀ-Ú][\p{Ll}]+ ([A-ZÀ-Ú]|d[aeo]s? [A-ZÀ-Ú])/u.test(t) ? t.toLowerCase() : t;
  let out = low;
  for (const [re, b] of NOUN) out = out.replace(re, b);
  out = out.replace(/^(d[aeo]s?) (?=\p{L})/u, '').replace(/\b(i{1,3}|iv|vi{0,3}|ix|x)\b(?=\)|$)/g, (x) => x.toUpperCase());
  return out[0].toUpperCase() + out.slice(1);
}

const tidy = (s: string) =>
  s
    .replace(/\\([.\-_*[\]()])/g, '$1')
    .replace(/[\u00a0\u2002-\u200a\u202f]/g, ' ')
    .replace(/[\u200b\u00ad\ufeff]/g, '')
    .replace(/\*+/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/(\d)\s?°/g, '$1º')
    .replace(/(§{1,2} ?\d{1,2}) o (?=[\p{Lu}])/gu, '$1º ')
    .replace(/(§{1,2} ?\d)o\b/g, '$1º')
    .replace(/(^|[\s,(])(\d)o(?=[\s,.;):]|$)/g, '$1$2º')
    .replace(/(\d)º-([A-Z])\b/g, '$1º-$2')
    .replace(/\b([Ll]ei|[Ll]eis|Complementar|Decreto|Decreto-[Ll]ei|Constitucional|Provisória|Resolução|Portaria|Súmula) n[o°]\.? ?(?=\d)/g, '$1 nº ')
    .replace(/\bn[°.º]? ?º? (?=\d)/g, 'nº ')
    .replace(/\s+([,;:.)])(?!\d|\.\.)/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/([qgQG])ü(?=[eiéêí])/g, '$1u')
    .replace(/º\(/g, 'º (')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();

function paragraphs(src: string, kind: Fonte['kind']): { h?: number; t: string }[] {
  if (kind === 'json') return (JSON.parse(src).dispositivos as { texto: string }[]).flatMap((d) => d.texto.split(/\n\s*\n/).map((t) => ({ t: tidy(t) })));
  return src
    .replace(/^---[\s\S]*?\n---\n/, '')
    .split(/\n\s*\n/)
    .map((x) => {
      const m = /^(#+)\s+([\s\S]*)$/.exec(x.trim());
      return m ? { h: m[1].length, t: tidy(m[2]) } : { t: tidy(x) };
    });
}

function acts(note: string): { s: string; y: number }[] {
  return [...note.matchAll(ACT)].map((m) => ({ s: `${SHORT[m[1].toLowerCase()]} ${m[2].replace(/^(\d+)\.(\d{3})/, '$1.$2')}/${m[3]}`, y: Number(m[3]) }));
}
const firstAct = (note: string) => acts(note)[0]?.s;
const thousands = (s: string) => s.replace(/(LC|EC|Lei|DL|MP|Decreto|AC|ECR) (\d{4,6})(?=\/|-)/, (_, k, n) => `${k} ${n.replace(/(\d)(?=(\d{3})+$)/g, '$1.')}`);

function extract(f: Fonte, src: string, log: (m: string) => void): Item[] {
  const items: Item[] = [];
  const cur = new Cursor();
  const heads: [number, string][] = [];
  let quote = false;
  let open = -1;
  let started = !f.from;
  const push = (lv: number, name: string) => {
    while (heads.length && heads.at(-1)![0] >= lv) heads.pop();
    heads.push([lv, name]);
    open = heads.length - 1;
  };
  for (const { h, t: full } of paragraphs(src, f.kind)) {
    let t = full
      .replace(/^([IVXLC]+)\s+(?=[a-zà-ú])/u, '$1 - ')
      // "§ 1ºA. Texto": falta o hífen, e o parágrafo tomaria o lugar do § 1º
      .replace(/^(§\s*\d+º)([A-Z])\.?\s+(?=[A-ZÁÉÍÓÚ])/u, '$1-$2 ')
      // "XII-A *(Vide…)*": inciso que só tem a nota; sem o travessão, o "-A" viraria o texto do inciso XII
      .replace(/^([IVXLC]+-[A-Z]{1,2})(?=\s+\*?\()/u, '$1 - ')
      .replace(/^Par[áa]gra[fg]o [úu]nico/, 'Parágrafo único')
      .replace(/^([a-z])(\d)\)\s*/, '$2. ');
    if (!t || /^[).;,-]$/.test(t)) continue;
    if (!started) {
      if (!t.startsWith(f.from!)) continue;
      started = true;
    }
    if (f.until && t.startsWith(f.until)) break;
    // texto de outra lei, entre aspas
    if (quote || /^"(Art|§|Parágrafo|[IVX]+ ?-|[a-z]\)|\.\.)/.test(t)) {
      quote = !/"(\s*\(NR\))?[.;]?$/.test(t.replace(NOTE, '').trim()) || t === '"';
      continue;
    }
    if (/^\.{5,}/.test(t) || /^\|/.test(t)) continue;
    const lab = h ? null : labelOf(t);
    if (!lab) {
      const bare = t.replace(NOTE, '').trim();
      if (!bare) {
        // "(Revogado…)" sozinho: na página compilada, é o lugar de um dispositivo que saiu; na original, é do anterior
        if (f.riscado || !/^\W*revogad/i.test(full)) note(items.at(-1), full);
        continue;
      }
      if (/^Arts?\. ?\d/.test(bare) && /revogad/i.test(full)) continue;
      if (/^(Brasília|Rio de Janeiro|Senado Federal|Salvador|PALÁCIO|Congresso Nacional),? (em )?\d/i.test(bare)) break;
      const m = HEAD.exec(bare);
      if (m) {
        const lv = LEVEL[m[1].toUpperCase()] ?? 3;
        const rest = bare.split(/\s+[–—-]+\s+(?:[–—-]+\s+)?/);
        push(lv, rest.length > 1 ? sentence(rest.slice(1).join(' ')) : '');
        const same = /^(?:T[ÍI]TULO|CAP[ÍI]TULO|SEÇÃO|SUBSEÇÃO|LIVRO)\s+[IVXLC]+(?:-[A-Z])?\s+(\p{L}.*)$/iu.exec(bare);
        if (rest.length === 1 && same) heads[open][1] = sentence(same[1]);
        continue;
      }
      if (h && h > 1) {
        push(h, sentence(bare));
        continue;
      }
      if (open >= 0 && !heads[open][1]) {
        heads[open][1] = sentence(bare);
        continue;
      }
      if (open >= 0 && items.at(-1)?.h !== undefined && /^[\p{Lu}]/u.test(bare) && bare.length < 110 && !/[.;:]$/.test(bare)) {
        // título solto ("Período de Apuração Trimestral") ou continuação de um título quebrado
        if (heads[open][1].endsWith(' a') || heads[open][1].endsWith(',')) heads[open][1] += ' ' + bare;
        else if (f.loose) push(6, sentence(bare));
        continue;
      }
      if (f.loose && /^[\p{Lu}]/u.test(bare) && bare.length < 110 && !/[.;:]$/.test(bare)) {
        push(6, sentence(bare));
        continue;
      }
      const prev = items.at(-1);
      if (prev && !/[.;]$/.test(prev.t) && !/:$/.test(prev.t)) prev.t += ' ' + bare;
      else if (items.length) log(`ignorado: ${bare.slice(0, 110)}`);
      continue;
    }
    if (lab.kind !== 'art' && !cur.art) continue;
    // depois de um título só pode vir artigo: rótulo solto aqui é resto da página
    if (lab.kind !== 'art' && open >= 0) {
      if (lab.rest) log(`depois de título: ${t.slice(0, 80)}`);
      continue;
    }
    const p = cur.at(lab);
    if (lab.kind === 'art') open = -1;
    t = lab.rest.replace(/^Art\.? ?\d+(?:-[A-Z])?\.? /, '');
    const dup = items.findIndex((x) => x.p === p);
    if (dup >= 0) {
      // a página oficial traz a redação antiga antes da nova: fica a última
      for (let i = items.length - 1; i >= dup; i--) if (inside(items[i].p, p)) items.splice(i, 1);
    }
    const it: Item = { p, t: t.replace(NOTE, '').replace(LOOSE, '$1').trim(), raw: t, h: heads.map((x) => x[1]) };
    items.push(it);
    note(it, t);
  }
  for (const it of items) if (/^\(?(vetad|revogad)[oa]s?\)?[.;]?$/i.test(it.t) || !it.t || /^[.;]$/.test(it.t)) it.off = true;

  /** Aplica a nota ao alcance dela: artigo, caput, parágrafo, inciso ou só a linha. */
  function note(it: Item | undefined, s: string) {
    if (!it) return;
    for (const m of s.matchAll(NOTE)) {
      const n = m[1];
      const a = artOf(it.p);
      const par = /^[^§.]+(§[^.]+)?/.exec(it.p)![0];
      const inc = /^[^§.]+(?:§[^.]+)?(?:\.[IVXLCDM]+(?:-[A-Z]+)?)?/.exec(it.p)![0];
      if (/^(seção|subseção|capítulo|título|denominação|livro|parte|ementa)/i.test(n)) continue;
      const cap = /^["“”]?caput["“”]?(?: d[eo] (\w+))?/i.exec(n);
      const of = cap ? (cap[1] ?? 'artigo').toLowerCase() : '';
      const scope = /^artigo/i.test(n) ? a : of.startsWith('par') ? par + '|' : of.startsWith('inc') ? inc : cap ? a + '|' : /^parágrafo/i.test(n) ? par : /^inciso/i.test(n) ? inc : it.p;
      const hit = items.filter((x) => (scope === a + '|' ? artOf(x.p) === a && !x.p.includes('§') : scope.endsWith('|') ? x.p === scope.slice(0, -1) : inside(x.p, scope)));
      if (/inconstitucional|não recepcionad|suspens[ao]|ADPF|\bADIN?\b|Supremo/i.test(n) && !/^Vide ADC/i.test(n)) it.obs = n.trim();
      if (/^vide/i.test(n)) continue;
      const xs = acts(n);
      const last = xs.reduce<{ s: string; y: number } | null>((x, y) => (!x || y.y >= x.y ? y : x), null);
      // revogado por último: o texto que vem antes da nota é antigo
      const off = /revogad[oa]s?[^()]*$/i.test(n) && !/redação dada[^()]*$/i.test(n.slice(n.search(/revogad/i)));
      for (const x of hit) {
        if (last) x.last = thousands(last.s);
        if (off || /^vetad/i.test(n)) x.off = true;
      }
    }
  }
  return items;
}

/** Parágrafos na ordem do número: a página oficial às vezes traz o § 4º antes do § 3º. */
function ordered(items: Item[]): Item[] {
  const num = (p: string) => {
    const m = /§(\d+|u)(?:-([A-Z]+))?/.exec(p);
    return m ? (m[1] === 'u' ? 0.5 : Number(m[1])) + (m[2] ? [...m[2]].reduce((a, c) => a * 27 + c.charCodeAt(0) - 64, 0) / 1000 : 0) : 0;
  };
  const out: Item[] = [];
  for (let i = 0; i < items.length; ) {
    let j = i;
    while (j < items.length && artOf(items[j].p) === artOf(items[i].p)) j++;
    out.push(...items.slice(i, j).map((x, k) => ({ x, k })).sort((a, b) => num(a.x.p) - num(b.x.p) || a.k - b.k).map((y) => y.x));
    i = j;
  }
  return out;
}

interface Pg {
  k: string;
  t: string;
  h: string[];
  arts: { a: string; items: Item[]; h: string[] }[];
}
const size = (p: Pg) => p.arts.reduce((n, a) => n + a.items.reduce((m, x) => m + (x.off ? 0 : x.t.length), 0), 0);
const common = (a: string[], b: string[]) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(0, i);
};
const GENERIC = /^(disposiç(ão|ões) (geral|gerais|preliminar|preliminares|especial|especiais|comuns|finais)|normas gerais|conceitos?|regras gerais|modalidades|requisitos|introdução)/i;
function titleOf(h: string[]): string {
  const xs = h.filter(Boolean);
  const last = xs.at(-1) ?? 'Texto';
  const up = xs.at(-2);
  return GENERIC.test(last) && up ? `${up}: ${last[0].toLowerCase()}${last.slice(1)}` : last;
}

/** Páginas de leitura: seguem as seções da lei, juntando as curtas e partindo as muito longas. */
function paginate(items: Item[], max = 13000): Pg[] {
  const arts: Pg['arts'] = [];
  for (const it of items) {
    const a = artOf(it.p);
    if (arts.at(-1)?.a !== a) arts.push({ a, items: [], h: it.h });
    arts.at(-1)!.items.push(it);
  }
  let pages: Pg[] = [];
  for (const a of arts) {
    const p = pages.at(-1);
    if (p && p.h.join('|') === a.h.join('|')) p.arts.push(a);
    else pages.push({ k: a.a, t: '', h: a.h, arts: [a] });
  }
  // junta vizinhas pequenas que têm o mesmo capítulo (depois, o mesmo título)
  const titles = new Map(pages.map((p) => [p, [titleOf(p.h)]]));
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < pages.length - 1; i++) {
      const [a, b] = [pages[i], pages[i + 1]];
      const c = common(a.h, b.h);
      const small = Math.min(size(a), size(b)) < 3200 || Math.min(a.arts.length, b.arts.length) < 3;
      // irmãs se juntam; primas, só quando as duas são curtas
      const far = Math.max(a.h.length, b.h.length) - c.length;
      if (!small || size(a) + size(b) > max * 0.75 || far > (pass > 2 ? 2 : 1) || (!c.length && far > 1)) continue;
      const m: Pg = { k: a.k, t: '', h: c, arts: [...a.arts, ...b.arts] };
      titles.set(m, [...titles.get(a)!, ...titles.get(b)!]);
      pages.splice(i, 2, m);
      i--;
    }
  }
  pages = pages.flatMap((p) => {
    if (size(p) <= max * 1.25 || p.arts.length === 1) return [p];
    const n = Math.ceil(size(p) / max);
    const out: Pg[] = [];
    let acc = 0;
    const lim = size(p) / n;
    for (const a of p.arts) {
      const s = a.items.reduce((m, x) => m + x.t.length, 0);
      if (!out.length || (acc + s / 2 > lim && out.length < n)) {
        out.push({ k: a.a, t: '', h: p.h, arts: [] });
        titles.set(out.at(-1)!, titles.get(p)!);
        acc = 0;
      }
      out.at(-1)!.arts.push(a);
      acc += s;
    }
    return out;
  });
  for (const p of pages) {
    const ts = [...new Set(titles.get(p)!)];
    const joined = ts.length > 1 ? `${ts.slice(0, -1).join(', ')} e ${ts.at(-1)![0].toLowerCase()}${ts.at(-1)!.slice(1)}` : ts[0];
    p.t = ts.length <= 3 && joined.length < 90 ? joined : titleOf(p.h.length ? p.h : [ts[0]]);
  }
  return pages;
}

function spec(s: string): { k: string; t: string; h: string }[] {
  let h = '';
  const out: { k: string; t: string; h: string }[] = [];
  for (const l of s.trim().split('\n')) {
    if (l.startsWith('# ')) h = l.slice(2);
    else out.push({ k: l.slice(0, l.indexOf(' ')), t: l.slice(l.indexOf(' ') + 1), h });
  }
  return out;
}

/** Saltos na numeração: um parágrafo, inciso ou alínea que a cópia pode ter perdido. */
function holes(ps: string[]): string[] {
  const out: string[] = [];
  const last = new Map<string, number>();
  for (const p of ps) {
    const m = /^(.*?)(§[^.§]+|\.[^.§]+)$/.exec(p);
    if (!m || m[2] === '§u' || m[2] === '.pena') continue;
    const t = m[2].slice(1).replace(/-[A-Z]+$/, '');
    const kind = m[2][0] === '§' ? '§' : /^[a-z]/.test(t) ? 'a' : /^\d/.test(t) ? '1' : 'I';
    const n = kind === 'a' ? (t.length > 1 ? 26 : 0) + t.charCodeAt(t.length - 1) - 96 : kind === 'I' ? roman(t) : Number(t);
    const key = m[1] + kind;
    const prev = last.get(key) ?? 0;
    if (n > prev + 1 || n < prev) out.push(`${m[1]} ${kind}: de ${prev} para ${n} (${p})`);
    last.set(key, n);
  }
  return out;
}

const dir = process.argv[2];
const only = process.argv.slice(3);
if (!dir) throw new Error('Informe a pasta com os textos oficiais.');
const out = join(process.cwd(), 'content/leis');
mkdirSync(out, { recursive: true });
for (const f of LEIS) {
  if (only.length && !only.includes(f.id)) continue;
  const logs: string[] = [];
  let items = extract(f, readFileSync(join(dir, f.src), 'utf8'), (m) => logs.push(m));
  if (f.extra) {
    // dispositivo que a primeira cópia perdeu entra pela segunda, depois do que o antecede
    const other = extract({ ...f, ...f.extra }, readFileSync(join(dir, f.extra.src), 'utf8'), () => {});
    const have = new Set(items.map((x) => x.p));
    other.forEach((x, i) => {
      if (x.off || have.has(x.p)) return;
      const at = items.findIndex((y) => y.p === other[i - 1]?.p);
      if (at < 0) return void logs.push(`não encaixado: ${x.p}`);
      items.splice(at + 1, 0, { ...x, h: items[at].h });
      have.add(x.p);
      logs.push(`completado pela segunda cópia: ${x.p} ${x.t.slice(0, 60)}`);
    });
  }
  for (const [p, t] of Object.entries(f.fix ?? {})) {
    const it = items.find((x) => x.p === p);
    if (!it || !it.t.includes(t[0])) logs.push(`correção sem efeito: ${p}`);
    else it.t = it.t.replace(t[0], t[1]);
  }
  for (const [p, t, last] of f.novo ?? []) {
    const it = items.find((x) => x.p === p);
    if (it) {
      Object.assign(it, { t, off: false, last });
      continue;
    }
    // depois do pai e do que já entrou dentro dele
    const parent = p.replace(/\.[^.§]+$/, '');
    let at = -1;
    items.forEach((x, i) => {
      if (x.p === parent || x.p.startsWith(`${parent}.`)) at = i;
    });
    if (at < 0) logs.push(`redação nova sem lugar: ${p}`);
    else items.splice(at + 1, 0, { p, t, raw: t, last, h: items[at].h });
  }
  if (f.arts) items = items.filter((x) => f.arts!.some(([a, b]) => artNum(artOf(x.p)) >= artNum(a) && artNum(artOf(x.p)) <= artNum(b)));
  if (process.env.REVER) for (const x of items) if (x.off && x.t.length > 25) console.log(`   fora: ${f.id} ${x.p} [${/\([^)]*(?:revogad|vetad)[^)]*\)/i.exec(x.raw)?.[0] ?? 'nota solta'}] ${x.t.slice(0, 90)}`);
  items = ordered(items);
  // artigo inteiro revogado não ocupa espaço
  const live = new Set(items.filter((x) => !x.off).map((x) => artOf(x.p)));
  items = items.filter((x) => live.has(artOf(x.p)));
  const file = join(out, `${f.id}.md`);
  let pages = paginate(items, f.max);
  if (PAGINAS[f.id] || existsSync(file)) {
    const old = PAGINAS[f.id] ? spec(PAGINAS[f.id]) : parseLei(readFileSync(file, 'utf8'), () => {}).pages;
    for (const o of old) if (!pages.some((p) => p.arts.some((a) => a.a === o.k))) logs.push(`página sem artigo: ${o.k} ${o.t}`);
    const all = pages.flatMap((p) => p.arts);
    pages = [];
    for (const a of all) {
      const o = old.find((x) => x.k === a.a);
      if (o || !pages.length) pages.push({ k: a.a, t: o?.t ?? titleOf(a.h), h: o ? [o.h] : a.h, arts: [a] });
      else pages.at(-1)!.arts.push(a);
    }
  }
  const acts = items.filter((x) => x.last && !x.off).map((x) => x.last!);
  const year = (s: string) => Number(s.slice(-4)) * 1e6 + Number(s.replace(/\D/g, '').slice(0, -4));
  const last = f.ultima ?? acts.sort((a, b) => year(b) - year(a))[0] ?? 'texto original';
  const meta: LeiMeta = { id: f.id, curto: f.curto, nome: f.nome, norma: f.norma, de: f.de, s: f.s, fonte: f.fonte, texto: f.texto, ultima: last, ...(f.aviso ? { aviso: f.aviso } : {}) };
  let text = Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n') + '\n---\n';
  const label = (x: Item) => {
    const p = x.p;
    const m = p.slice(artOf(p).length).match(/[§.][^.§]+/g)?.at(-1);
    const o = (n: string) => (/^\d(-|$)/.test(n) ? n.replace(/^\d/, '$&º') : n);
    if (!m) return `Art. ${o(artOf(p))}${/^\d{2}/.test(p) || p.includes('-') ? '.' : ''} `;
    if (m === '§u') return 'Parágrafo único. ';
    if (m[0] === '§') return `§ ${o(m.slice(1))} `;
    if (m === '.pena') return 'Pena - ';
    return /^\.[a-z]/.test(m) ? `${m.slice(1)}) ` : /^\.\d/.test(m) ? `${m.slice(1)}. ` : `${m.slice(1)} - `;
  };
  for (const p of pages) {
    text += `\n=== ${p.k} | ${p.t} | ${p.h.filter(Boolean).join(' > ')}\n`;
    for (const a of p.arts)
      for (const x of a.items) {
        // "(Vide LC 214/2025)": dispositivo cuja redação a cópia ainda não traz
        const vide = !/revogad/i.test(x.raw) && /\bVide\b/i.test(x.raw) ? firstAct(x.raw) : undefined;
        const body = x.off ? (/vetad/i.test(x.raw) ? '(Vetado)' : vide ? `(Vide ${vide})` : '(Revogado)') : x.t;
        text += `${label(x)}${body}${x.last && !x.off ? ` {${x.last}}` : ''}\n`;
        const obs = f.obs?.[x.p] ?? (x.off ? undefined : x.obs);
        if (obs) text += `~ ${obs}\n`;
      }
  }
  const errs: string[] = [];
  const l = parseLei(text, (m) => errs.push(m));
  writeFileSync(file, text);
  const n = l.pages.flatMap((p) => p.arts);
  const ds = n.flatMap((a) => a.d);
  console.log(`${f.id.padEnd(8)} ${String(n.length).padStart(4)} artigos ${String(ds.length).padStart(5)} dispositivos ${String(ds.filter((d) => gone(d[1])).length).padStart(4)} fora ${String(l.pages.length).padStart(3)} páginas ${String(Math.round(text.length / 1024)).padStart(4)} KB  última: ${last}`);
  for (const e of errs.slice(0, 12)) console.log('   erro:', e);
  for (const e of holes(ds.map((d) => d[0]))) console.log('   falta:', e);
  for (const e of logs.slice(0, f.quiet ? 0 : 14)) console.log('   aviso:', e);
}
