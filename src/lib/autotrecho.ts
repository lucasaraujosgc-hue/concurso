// Acha sozinho, no texto da lei, as expressões que a banca costuma trocar: prazos, percentuais, "poderá", "salvo",
// "lei complementar". Serve para destacar e treinar os artigos que ainda não têm trechos escolhidos à mão.
import { gone, trechoId, type Art, type Cat, type Trecho } from '../content/leis';

const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
/** 120 → "cento e vinte" */
export function spell(n: number): string {
  if (n === 100) return 'cem';
  if (n >= 100) return C[Math.floor(n / 100)] + (n % 100 ? ` e ${spell(n % 100)}` : '');
  if (n >= 20) return D[Math.floor(n / 10)] + (n % 10 ? ` e ${U[n % 10]}` : '');
  return U[n];
}
const fem = (s: string) => s.replace(/\bum$/, 'uma').replace(/\bdois$/, 'duas').replace(/entos$/, 'entas');
/** Números vizinhos que a banca usaria no lugar, por unidade. */
const LADDER: [RegExp, number[]][] = [
  [/^dia/, [5, 8, 10, 15, 20, 30, 45, 60, 90, 120, 180]],
  [/^m[eê]s/, [3, 6, 12, 18, 24, 36, 60]],
  [/^ano/, [1, 2, 3, 4, 5, 8, 10, 15]],
  [/^hora/, [12, 24, 36, 48, 72]],
  [/^%/, [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100, 150]],
];
function near(n: number, unit: string): number[] {
  const xs = LADDER.find(([re]) => re.test(unit))?.[1];
  if (!xs) return [];
  return xs
    .filter((x) => x !== n && (n > 1 || x > 1) && (x > 1 || unit === '%'))
    .sort((a, b) => Math.abs(Math.log(a / n)) - Math.abs(Math.log(b / n)))
    .slice(0, 3);
}
const VAL = new Map(Array.from({ length: 365 }, (_, i) => [spell(i + 1), i + 1]));
VAL.set('cinqüenta', 50).set('catorze', 14);

/** expressão → trocas; só o que muda o sentido e mantém a concordância */
const SWAP: [RegExp, Cat, (m: string) => string[]][] = [
  [/(?<!não )poderá(?= )/g, 'v', () => ['deverá', 'não poderá']],
  [/(?<!não )poderão(?= )/g, 'v', () => ['deverão', 'não poderão']],
  [/não poderá(?= )/g, 'v', () => ['poderá', 'deverá']],
  [/não poderão(?= )/g, 'v', () => ['poderão', 'deverão']],
  [/(?<!não )deverá(?= )/g, 'v', () => ['poderá', 'não deverá']],
  [/(?<!não )deverão(?= )/g, 'v', () => ['poderão', 'não deverão']],
  [/\bé vedad([oa])\b/gi, 'v', (m) => [m.replace(/vedad/i, 'permitid'), m.replace(/vedad/i, 'facultad')]],
  [/(?<!é )\bvedad([oa]s?)\b/g, 'v', (m) => [m.replace('vedad', 'permitid'), m.replace('vedad', 'admitid')]],
  [/\bfacultad([oa]s?)\b/g, 'v', (m) => [m.replace('facultad', 'vedad'), m.replace(/facultad([oa]s?)/, 'obrigatóri$1')]],
  [/\bexceto\b/g, 'e', () => ['inclusive']],
  [/\bsalvo\b(?! se\b| quando\b| melhor)/g, 'e', () => ['inclusive']],
  [/\binclusive\b/g, 'e', () => ['exceto', 'salvo']],
  [/\bindependentemente d/g, 'e', () => []],
  [/\bexclusivamente\b/g, 'e', () => ['preferencialmente', 'principalmente']],
  [/\bprivativamente\b/g, 'c', () => ['concorrentemente', 'preferencialmente']],
  [/\blei complementar\b(?! n)/g, 'c', () => ['lei ordinária', 'decreto']],
  [/\blei específica\b/g, 'c', () => ['lei complementar', 'decreto']],
  [/\bmaioria absoluta\b/g, 'p', () => ['maioria simples']],
  [/\bdois terços\b/g, 'p', () => ['três quintos', 'um terço']],
  [/\btrês quintos\b/g, 'p', () => ['dois terços']],
  [/\bnão superior\b/g, 'p', () => ['não inferior']],
  [/\bnão inferior\b/g, 'p', () => ['não superior']],
  [/\bno mínimo\b/g, 'p', () => ['no máximo']],
  [/\bno máximo\b/g, 'p', () => ['no mínimo']],
  [/\bdias úteis\b/g, 'p', () => ['dias corridos']],
  [/\bdias corridos\b/g, 'p', () => ['dias úteis']],
  [/\bsolidariamente\b/g, 'd', () => ['subsidiariamente', 'exclusivamente']],
  [/\bsubsidiariamente\b/g, 'd', () => ['solidariamente', 'exclusivamente']],
];
const NUM = /(\d{1,3})(%)? \(([^)]+)\)(?: (dias?(?: úteis| corridos)?|m[eê]s(?:es)?|anos?|horas?)(?![\p{L}]))?/gu;
const WORDS = [...VAL.keys()].sort((a, b) => b.length - a.length).join('|');
const EXT = new RegExp(`(?<![\\p{L}\\d(])(${WORDS}) (dias?|meses|anos?|horas?)(?: (úteis|corridos))?(?![\\p{L}])`, 'gu');

/** Trechos achados no artigo, menos os que já estão cobertos por um escolhido à mão. */
export function autoTrechos(lei: string, art: Art, own: Trecho[] = []): Trecho[] {
  const out: Trecho[] = [];
  for (const [p, text] of art.d) {
    if (gone(text)) continue;
    const taken: [number, number][] = own
      .filter((t) => t.p === p)
      .map((t) => {
        let at = -1;
        for (let i = 0; i <= (t.k ?? 0); i++) at = text.indexOf(t.w, at + 1);
        return [at, at + t.w.length];
      });
    const add = (at: number, w: string, c: Cat, x: string[]) => {
      const end = at + w.length;
      if (!x.length || taken.some(([a, b]) => at < b && end > a)) return;
      taken.push([at, end]);
      let k = 0;
      for (let i = text.indexOf(w); i >= 0 && i < at; i = text.indexOf(w, i + 1)) k++;
      const t: Trecho = { id: trechoId(lei, p, w, k), lei, p, c, w, x, auto: 1 };
      if (text.indexOf(w, text.indexOf(w) + 1) >= 0) t.k = k;
      out.push(t);
    };
    for (const m of text.matchAll(NUM)) {
      const n = Number(m[1]);
      const unit = m[2] ?? m[4] ?? '';
      const un = (k: number) => (!m[4] ? '' : ' ' + (k === 1 ? m[4].replace(/^dias/, 'dia').replace(/^meses/, 'mês').replace(/^anos/, 'ano').replace(/^horas/, 'hora') : m[4].replace(/^dia(?!s)/, 'dias').replace(/^m[eê]s(?!es)/, 'meses').replace(/^ano(?!s)/, 'anos').replace(/^hora(?!s)/, 'horas')));
      add(m.index, m[0], 'p', near(n, unit).map((k) => `${k}${m[2] ?? ''} (${/^hora/.test(unit) ? fem(spell(k)) : spell(k)}${m[2] ? ' por cento' : ''})${un(k)}`));
    }
    for (const m of text.matchAll(EXT)) {
      const n = VAL.get(m[1])!;
      if (n === 1) continue;
      add(m.index, m[0], 'p', near(n, m[2]).filter((k) => k > 1).map((k) => `${/^hora/.test(m[2]) ? fem(spell(k)) : spell(k)} ${m[2]}${m[3] ? ' ' + m[3] : ''}`));
    }
    for (const [re, c, f] of SWAP) for (const m of text.matchAll(re)) add(m.index, m[0], c, f(m[0]));
  }
  return out;
}
