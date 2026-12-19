// Lê a pasta content/ inteira. Usado pelo Vite (build), pelo validador e pelos testes.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseEdital, parseExtras, parseLessons } from '../src/content/parse';
import { parseDiscursivas } from '../src/content/discursiva';
import { SUBJECTS } from '../src/content/subjects';
import { find, gone, indexOf, parseFaixas, parseLei, parseTrechos, type Lei, type Trecho } from '../src/content/leis';
import type { Content, Question } from '../src/content/types';

/** Ordem das normas na tela. */
const ORDEM = ['cf', 'ctn', 'paf', 'lc225', 'l8137', 'l4729', 'lc105', 'l8397', 'l6830', 'lc214', 'l9430', 'l9249', 'l7689', 'l9718', 'l10637', 'l10833', 'l9393', 'l10336', 'lc123', 'l8112', 'l9784', 'l14133', 'l8429', 'l11107', 'lindb', 'lai', 'lgpd', 'l8987', 'l11079', 'l12846', 'l8212', 'l8213', 'cp', 'dl37', 'dl1455', 'ra', 'l6404'];

export function loadContent(root = process.cwd()): { content: Content; errors: string[]; files: string[]; leis: Lei[] } {
  const errors: string[] = [];
  const files: string[] = [];
  const dir = join(root, 'content');
  const read = (p: string) => {
    files.push(p);
    return readFileSync(p, 'utf8');
  };
  const lessons = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .flatMap((f) => parseLessons(read(join(dir, f)), (m) => errors.push(`${f}: ${m}`)));
  const exDir = join(dir, 'questoes');
  for (const f of (existsSync(exDir) ? readdirSync(exDir) : []).filter((x) => x.endsWith('.md')).sort())
    for (const q of parseExtras(read(join(exDir, f)), (m) => errors.push(`questoes/${f}: ${m}`))) {
      const l = lessons.find((x) => x.id === q.l);
      if (!l) errors.push(`questoes/${f}: aula inexistente ${q.l}`);
      else if (l.qs.some((x) => x.id === q.id)) errors.push(`questoes/${f}: questão repetida em ${q.l}`);
      else l.qs.push(q);
    }
  const edDir = join(dir, 'editais');
  const editais = (existsSync(edDir) ? readdirSync(edDir) : [])
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parseEdital(read(join(edDir, f)), (m) => errors.push(`editais/${f}: ${m}`)));
  const bankDir = join(dir, 'banco');
  const banco = (existsSync(bankDir) ? readdirSync(bankDir) : [])
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((f) => JSON.parse(read(join(bankDir, f))) as Question[]);

  // Lei Seca
  const leiDir = join(dir, 'leis');
  const rank = (id: string) => (ORDEM.indexOf(id) < 0 ? 99 : ORDEM.indexOf(id));
  const leis = (existsSync(leiDir) ? readdirSync(leiDir) : [])
    .filter((f) => f.endsWith('.md'))
    .map((f) => parseLei(read(join(leiDir, f)), (m) => errors.push(`leis/${f}: ${m}`)))
    .sort((a, b) => rank(a.id) - rank(b.id));
  const letra = join(dir, 'letra');
  const trechos: Trecho[] = [];
  for (const l of leis) {
    const f = join(letra, `${l.id}.md`);
    if (!existsSync(f)) continue;
    const text = new Map(l.pages.flatMap((p) => p.arts.flatMap((a) => a.d.map((d) => [d[0], d[1]] as const))));
    for (const t of parseTrechos(l.id, read(f), (m) => errors.push(`letra/${l.id}.md: ${m}`))) {
      const e = check(t, text.get(t.p));
      if (e) errors.push(`letra/${l.id}.md: ${t.p}: ${e}`);
      else if (trechos.some((x) => x.id === t.id)) errors.push(`letra/${l.id}.md: ${t.p}: trecho repetido (${t.w})`);
      else trechos.push(t);
    }
  }
  const order = new Map(leis.map((l) => [l.id, l.pages.flatMap((p) => p.arts.map((a) => a.a))]));
  const aulas = join(letra, 'aulas.md');
  const faixas = existsSync(aulas) ? parseFaixas(read(aulas), order, (m) => errors.push(`letra/aulas.md: ${m}`)) : new Map();
  for (const id of faixas.keys()) if (!lessons.some((l) => l.id === id)) errors.push(`letra/aulas.md: aula inexistente: ${id}`);
  // Discursivas
  const dDir = join(dir, 'discursivas');
  const discursivas = (existsSync(dDir) ? readdirSync(dDir) : [])
    .filter((f) => f.endsWith('.md'))
    .sort()
    .flatMap((f) => {
      const ds = parseDiscursivas(read(join(dDir, f)), (m) => errors.push(`discursivas/${f}: ${m}`));
      for (const d of ds) {
        if (!SUBJECTS[d.s]) errors.push(`discursivas/${f}: ${d.id}: disciplina desconhecida (${d.s})`);
        if (!d.aulas.length) errors.push(`discursivas/${f}: ${d.id}: sem aulas`);
        for (const a of d.aulas) if (!lessons.some((l) => l.id === a)) errors.push(`discursivas/${f}: ${d.id}: aula inexistente ${a}`);
      }
      return ds;
    });
  const dIds = new Set<string>();
  for (const d of discursivas) {
    if (dIds.has(d.id)) errors.push(`discursivas: proposta repetida: ${d.id}`);
    dIds.add(d.id);
  }
  return { content: { lessons, editais, banco, discursivas, leis: leis.map(indexOf), trechos, faixas: [...faixas] }, errors, files, leis };
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
/** O trecho tem de existir no texto, uma vez só, e as trocas têm de mudar a frase. */
export function check(t: Trecho, text: string | undefined): string {
  if (text === undefined) return 'dispositivo inexistente';
  if (gone(text)) return 'dispositivo revogado ou vetado';
  const at = find(text, t.w, t.k);
  if (at < 0) return `não está no texto: "${t.w}"`;
  if (t.k === undefined && find(text, t.w, 1) >= 0) return `aparece mais de uma vez: "${t.w}" (use #1 ou #2)`;
  if (/[\p{L}\d]/u.test(text[at - 1] ?? '') || /[\p{L}\d]/u.test(text[at + t.w.length] ?? '')) return `corta uma palavra: "${t.w}"`;
  const xs = t.x.map(plain);
  if (new Set(xs).size < xs.length) return `trocas repetidas para "${t.w}"`;
  if (xs.includes(plain(t.w))) return `uma das trocas é igual à lei: "${t.w}"`;
  return '';
}
