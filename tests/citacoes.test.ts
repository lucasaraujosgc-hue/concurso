// Artigos citados: todo "CTN, art. 150" ou "art. 22 da Lei 8.212" das aulas, flashcards, questões e espelhos
// precisa existir no texto da norma que o app tem em content/leis. Assim, artigo trocado ou inventado não passa.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadContent } from '../scripts/load';
import { citacoes } from '../src/content/citacao';

const { content, leis } = loadContent(process.cwd());
const arts = new Map(leis.map((l) => [l.id, new Set(l.pages.flatMap((p) => p.arts.map((a) => a.a)))]));

/**
 * Artigos que existem na norma, mas ficam fora do recorte que o app traz (ou foram revogados e o texto não os mostra).
 * Cada um foi conferido no Planalto; a razão diz por que a citação está certa.
 */
const FORA: Record<string, string> = {
  'l8212 45': 'revogado pela LC 128/2008; citado ao lado da SV 8, que o declarou inconstitucional',
  'cp 121-A': 'feminicídio, incluído pela Lei 14.994/2024 (aula do edital da Bahia, oculto)',
  'cp 140': 'injúria; o § 3º manteve religião, idade e deficiência depois da Lei 14.532/2023 (aula do edital da Bahia, oculto)',
};

/** Todo texto que o aluno lê, com o lugar de onde veio. */
function* textos(): Generator<[string, string]> {
  for (const l of content.lessons) {
    for (const b of l.blocks) yield [l.id, b.html];
    for (const c of l.cards) yield [`${l.id} (flashcard)`, `${c.q} ${c.a}`];
    for (const q of l.qs) yield [`${l.id} (questão ${q.id})`, [q.q, ...q.a, q.x ?? ''].join(' ')];
  }
  for (const d of content.discursivas) yield [`discursiva ${d.id}`, [...d.h, ...d.e.map((e) => e[2]), ...d.m, ...d.x].join(' ')];
}

test('citações: o extrator acha os formatos usados nas aulas', () => {
  const r = (s: string) => citacoes(s).map((c) => `${c.lei} ${c.a}`);
  assert.deepEqual(r('CTN, art. 150, § 4º'), ['ctn 150']);
  assert.deepEqual(r('o art. 22, I, da Lei 8.212/1991'), ['l8212 22']);
  assert.deepEqual(r('Lei nº 8.213/1991, art. 15'), ['l8213 15']);
  assert.deepEqual(r('LC 105/2001, arts. 5º e 6º'), ['lc105 5']);
  assert.deepEqual(r('(RA, art. 660, § 1º, e art. 661)'), ['ra 660', 'ra 660', 'ra 661']);
  assert.deepEqual(r('art. 45-A da Lei 8.212'), ['l8212 45-A']);
  // o ADCT tem numeração própria, e a Constituição de um Estado não é a CF
  assert.deepEqual(r('CF, ADCT, art. 92-A'), []);
  assert.deepEqual(r('art. 289 da Constituição da Bahia'), []);
  assert.deepEqual(r('CPC, art. 892, § 3º'), []);
  // norma que o app não tem: a citação é achada, mas sem id
  assert.deepEqual(r('Lei 8.080/1990, art. 2º'), ['undefined 2']);
});

test('citações: todo artigo citado existe no texto da norma no app', () => {
  const faltam = new Map<string, Set<string>>();
  const usados = new Set<string>();
  let n = 0;
  for (const [onde, html] of textos())
    for (const c of citacoes(html)) {
      if (!c.lei || !arts.has(c.lei)) continue;
      n++;
      const k = `${c.lei} ${c.a}`;
      if (arts.get(c.lei)!.has(c.a)) continue;
      if (FORA[k]) {
        usados.add(k);
        continue;
      }
      faltam.set(k, (faltam.get(k) ?? new Set()).add(`${onde}: "…${c.em.trim()}…"`));
    }
  assert.ok(n > 300, `só ${n} citações achadas: o extrator parou de reconhecer o formato das aulas?`);
  const msg = [...faltam].map(([k, w]) => `${k} não está no texto da norma\n    ${[...w].slice(0, 3).join('\n    ')}`).join('\n');
  assert.equal(faltam.size, 0, '\n' + msg);
  // a lista de exceções não pode guardar artigo que o app já tem nem citação que sumiu
  for (const k of Object.keys(FORA)) {
    const [lei, a] = k.split(' ');
    assert.ok(!arts.get(lei)?.has(a), `${k} já está no texto do app: tire de FORA`);
    assert.ok(usados.has(k), `${k} não é mais citado: tire de FORA`);
  }
});
