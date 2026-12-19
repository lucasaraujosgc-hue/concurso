import { loadContent } from './load';
import { SUBJECTS } from '../src/content/subjects';

const { content, errors } = loadContent();
const warn: string[] = [];
// \b não enxerga letra acentuada ("última"), daí o limite por \p{L}
const POS = /(?<!\p{L})(letra|alternativa|opção) [A-E](?!\p{L})|(?<!\p{L})(primeira|segunda|terceira|quarta|quinta|penúltima|última) (opção|alternativa)(?!\p{L})/iu;
const ids = new Set<string>();
for (const l of content.lessons) {
  if (ids.has(l.id)) errors.push(`aula repetida: ${l.id}`);
  ids.add(l.id);
  if (!SUBJECTS[l.s]) errors.push(`${l.id}: disciplina desconhecida (${l.s})`);
  if (!l.k.length) errors.push(`${l.id}: sem palavras-chave`);
  if (!l.f) errors.push(`${l.id}: sem fontes`);
  if (l.cards.length < 4) errors.push(`${l.id}: só ${l.cards.length} flashcards`);
  if (l.qs.length < 3) errors.push(`${l.id}: só ${l.qs.length} questões`);
  if (l.blocks.length < 6) errors.push(`${l.id}: aula curta demais`);
  for (const q of l.qs) {
    if (!['fgv', 'ces'].includes(q.b)) errors.push(`${q.id}: banca ${q.b}`);
    if (POS.test(q.x ?? '')) errors.push(`${q.id}: a explicação cita a posição, mas as alternativas são embaralhadas`);
  }
}
// A certa bem mais comprida que as outras entrega a resposta a quem não estudou
const size = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '.').length;
for (const q of content.lessons.flatMap((l) => l.qs)) {
  const [right, ...wrong] = q.a.map(size);
  if (right > 40 && right > 1.3 * Math.max(...wrong)) errors.push(`${q.id}: a alternativa certa se destaca pelo tamanho (${right} letras; a maior das outras tem ${Math.max(...wrong)})`);
}
const qids = new Set<string>(content.lessons.flatMap((l) => l.qs.map((q) => q.id)));
for (const q of content.banco) {
  if (POS.test(q.x ?? '')) errors.push(`${q.id}: a explicação cita a posição da alternativa`);
  if (qids.has(q.id)) errors.push(`questão repetida no banco: ${q.id}`);
  qids.add(q.id);
  if (q.a.length < 2) errors.push(`${q.id}: poucas alternativas`);
  if (q.l && !ids.has(q.l)) errors.push(`${q.id}: aula inexistente ${q.l}`);
}
const used = new Set<string>();
for (const e of content.editais) {
  for (const s of e.subjects) {
    if (!s.topics.length) errors.push(`${e.id}: ${s.t} sem tópicos`);
    for (const t of s.topics) {
      if (!t.l.length) warn.push(`${e.id}: tópico sem aula: ${s.t} / ${t.t}`);
      for (const l of t.l) {
        used.add(l);
        if (!ids.has(l)) warn.push(`${e.id}: aula ainda não escrita: ${l} (${t.t})`);
      }
    }
  }
}
if (content.editais.length) for (const id of ids) if (!used.has(id) && !id.startsWith('met-')) warn.push(`aula fora de todos os editais: ${id}`);

const strict = process.argv.includes('--strict');
if (strict) errors.push(...warn);
const by = new Map<string, [number, number, number, number]>();
for (const l of content.lessons) {
  const r = by.get(l.s) ?? [0, 0, 0, 0];
  r[0]++;
  r[1] += l.m;
  r[2] += l.cards.length;
  r[3] += l.qs.length;
  by.set(l.s, r);
}
console.log('disciplina            aulas  horas  cards  questões');
for (const [s, r] of by) console.log(`${(SUBJECTS[s]?.t ?? s).slice(0, 21).padEnd(22)}${String(r[0]).padStart(4)}${(r[1] / 60).toFixed(1).padStart(8)}${String(r[2]).padStart(7)}${String(r[3]).padStart(8)}`);
const sum = [...by.values()].reduce<number[]>((a, r) => a.map((x, i) => x + r[i]), [0, 0, 0, 0]);
console.log(`total: ${sum[0]} aulas, ${(sum[1] / 60).toFixed(0)} h, ${sum[2]} flashcards, ${sum[3]} questões próprias, ${content.banco.length} no banco, ${content.editais.length} editais, ${content.discursivas.length} discursivas`);
if (!strict && warn.length) console.log(`\n${warn.length} avisos:\n- ${[...new Set(warn)].slice(0, 60).join('\n- ')}`);
if (errors.length) {
  console.error(`\n${errors.length} erros:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('\nConteúdo válido.');
