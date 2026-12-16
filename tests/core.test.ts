import test from 'node:test';
import assert from 'node:assert/strict';
import { inline, parseBody, parseLessons } from '../src/content/parse';
import { decode, encode, simplify } from '../src/lib/ink';
import { classifier, parseExam, parseKey } from '../src/lib/examparse';
import { mergeDoc } from '../shared/merge.mjs';
import { loadContent } from '../scripts/load';

test('marcação: negrito, itálico, aninhados e escape', () => {
  const errs: string[] = [];
  const e = (m: string) => errs.push(m);
  assert.equal(inline('a **b** *c*', e), 'a <strong>b</strong> <em>c</em>');
  assert.equal(inline('***x* y**', e), '<strong><em>x</em> y</strong>');
  assert.equal(inline('***x***', e), '<strong><em>x</em></strong>');
  assert.equal(inline('<b> & `a*b`', e), '&lt;b&gt; &amp; <code>a*b</code>');
  assert.equal(errs.length, 0);
  inline('**aberto', e);
  assert.equal(errs.length, 1);
});

test('blocos: id estável e listas aninhadas', () => {
  const a = parseBody(['## T', '', 'Um parágrafo.', '- x', '  - y', '- z'], assert.fail);
  const b = parseBody(['Novo.', '', '## T', '', 'Um parágrafo.'], assert.fail);
  assert.deepEqual(a.map((x) => x.t), ['h2', 'p', 'ul']);
  assert.equal(a[1].id, b[2].id);
  assert.match(a[2].html, /<li>x<ul><li>y<\/li><\/ul><\/li><li>z<\/li>/);
});

test('validador acusa questão com alternativa faltando', () => {
  const errs: string[] = [];
  parseLessons('=== a-b\nt: T\nm: 10\nk: k\nf: f\n---\ntexto\n+++\np :: r\n??? fgv 2\nE?\n= certa\n- x\n- y\n- z\n> porque', (m) => errs.push(m));
  assert.match(errs.join(), /3 alternativas erradas/);
});

test('tinta: ida e volta e simplificação', () => {
  const pts = [10.04, 20.5, 0.5, 300.1, -4.2, 1];
  const r = decode(encode(pts));
  pts.forEach((v, i) => assert.ok(Math.abs(v - r[i]) < 0.06));
  const line = Array.from({ length: 50 }, (_, i) => [i, i * 2, 0.5]).flat();
  assert.equal(simplify(line, 0.3).length, 6);
});

test('mesclagem: tinta une traços e respeita apagados; respostas unem histórico', () => {
  const s = (i: string) => ({ i });
  const m = mergeDoc<any>('ink:a', { at: 1, s: [s('1'), s('2')], d: [] }, { at: 2, s: [s('1'), s('3')], d: ['2'] });
  assert.deepEqual(m.s.map((x: any) => x.i).sort(), ['1', '3']);
  const q = mergeDoc<any>('q:a', { at: 1, h: [[1, 1, 0, 5]] }, { at: 2, h: [[2, 0, 1, 5]], due: 'x' });
  assert.equal(q.h.length, 2);
  assert.equal(q.due, 'x');
  assert.equal(mergeDoc<any>('note:a', { at: 5, t: 'n' }, { at: 2, t: 'v' }).t, 'n');
});

const PROVA = `CONCURSO PÚBLICO 2026
Auditor Fiscal - Prova A
LÍNGUA PORTUGUESA
Atenção: para responder às questões de números 1 e 2, baseie-se no texto abaixo.
O texto fala de impostos e de
cidades antigas.
1. De acordo com o texto, as cidades
são
(A) antigas.
(B) novas.
(C) ricas.
(D) pobres.
(E) pequenas e muito
distantes.
2. O termo sublinhado exerce função de
(A) sujeito. (B) objeto direto. (C) predicativo.
(D) aposto. (E) vocativo.
Auditor Fiscal - Prova A
DIREITO TRIBUTÁRIO
3
Sobre a decadência do crédito tributário e o lançamento por homologação, conside-
re as afirmativas.
I. O prazo é de 5 anos.
II. A prescrição começa com a constituição definitiva.
Está correto o que se afirma em
(A) I, apenas.
(B) II, apenas.
(C) I e II.
(D) nenhuma.
(E) 100% dos casos.
4 A imunidade recíproca alcança
(A) taxas.
(B) impostos sobre patrimônio, renda e serviços.
(C) contribuições.
(D) empréstimos.
(E) tarifas.
Auditor Fiscal - Prova A
Auditor Fiscal - Prova A`;

test('importador: lê questões, texto de apoio, disciplina e gabarito', () => {
  const q = parseExam(PROVA);
  assert.deepEqual(q.map((x) => x.n), [1, 2, 3, 4]);
  assert.ok(q.every((x) => x.a.length === 5));
  assert.match(q[0].q, /cidades antigas[\s\S]*as cidades são/);
  assert.match(q[1].q, /impostos/);
  assert.equal(q[0].a[4], 'pequenas e muito distantes.');
  assert.equal(q[1].a[2], 'predicativo.');
  assert.equal(q[2].s, 'tri');
  assert.match(q[2].q, /considere as afirmativas\.\nI\. O prazo/);
  assert.equal(q[0].s, 'por');
  assert.deepEqual([...parseKey('1-A 2-C 3-* 4-B', 4)], [[1, 0], [2, 2], [3, -1], [4, 1]]);
  assert.deepEqual([...parseKey('001 - D 002 - E\n003 - A', 3)], [[1, 3], [2, 4], [3, 0]]);
  assert.deepEqual([...parseKey('1 2 3 4\nD A * B', 4)], [[1, 3], [2, 0], [3, -1], [4, 1]]);
  assert.deepEqual([...parseKey('ABCDE', 5)], [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]]);
});

test('classificador liga a questão à aula certa', () => {
  const { content } = loadContent();
  const c = classifier(content.lessons);
  const q = parseExam(PROVA);
  assert.equal(c(q[2].q, 'tri').l, 'tri-decadencia');
  assert.equal(c(q[3].q + q[3].a.join(' '), 'tri').l, 'tri-imunidades');
  assert.match(c('O split payment do IBS e da CBS segrega o imposto na liquidação financeira').l ?? '', /ref-split/);
});

test('todo o material está válido', () => {
  const { errors } = loadContent();
  assert.deepEqual(errors, []);
});
