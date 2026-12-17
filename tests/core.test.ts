import test from 'node:test';
import assert from 'node:assert/strict';
import { inline, parseBody, parseExtras, parseLessons } from '../src/content/parse';
import { decode, encode, simplify } from '../src/lib/ink';
import { classifier, guessKey, parseExam, parseKeys } from '../src/lib/examparse';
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

test('texto corrigido mantém o id do bloco quando pedido', () => {
  const err = (m: string) => assert.fail(m);
  const [a] = parseBody(['Texto com erro.'], err);
  const [b, c] = parseBody([`[id: ${a.id}]`, 'Texto corrigido.', '', 'Outro parágrafo.'], err);
  assert.equal(b.id, a.id);
  assert.ok(b.html.includes('corrigido') && !c.html.includes('id:') && c.id !== a.id);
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
  assert.match(q[0].x!, /impostos e de cidades antigas/);
  assert.equal(q[0].q, 'De acordo com o texto, as cidades são');
  assert.match(q[1].x!, /impostos/);
  assert.equal(q[2].x, undefined);
  assert.equal(q[0].a[4], 'pequenas e muito distantes.');
  assert.equal(q[1].a[2], 'predicativo.');
  assert.equal(q[2].s, 'tri');
  assert.match(q[2].q, /considere as afirmativas\.\nI\. O prazo/);
  assert.equal(q[0].s, 'por');
});

// Texto inventado, com a diagramação da Cesgranrio: instruções com a), b), c), d) na capa, colunas fora de
// ordem, numeração de linhas do texto, cabeçalho em toda página e RASCUNHO na vertical.
const folha = (n: number, t: string) => `${n}\nÓRGÃO\nAUDITOR FISCAL - TECNOLOGIA DA INFORMAÇÃO PROVA 2\n${t}`;
const alts = (t: string) => 'ABCDE'.split('').map((l) => `(${l}) ${t} ${l.toLowerCase()}`).join('\n');
const CES = [
  `LEIA ATENTAMENTE AS INSTRUÇÕES ABAIXO.
01 - O candidato recebeu o seguinte material:
a) este caderno, com a distribuição:
1 a 10 1,0 cada 11 a 15 1,0 cada
b) cartão-resposta.
02 - Verifique se o material está em ordem.
08 - Será eliminado o candidato que:
a) usar telefone;
b) sair com o caderno;
c) não entregar o cartão;
d) não assinar a lista.
09 - Reserve os 30 minutos finais.`,
  folha(2, `LÍNGUA PORTUGUESA\nTexto I\nAs estradas do sal\nO sal já foi moeda, e as rotas por onde ele pas-\nsava viraram estradas, feiras e cidades inteiras,\ncujos nomes ainda guardam a lembrança do comércio.\nQuem cobrava pelo caminho enriquecia.\n1\nSegundo o texto, o sal (l. 2-3)\n${alts('foi')}\n5\n10\n15\n2\nA expressão destacada indica\n${alts('ideia')}`),
  folha(3, `4\nNo Texto II, o autor defende\n${alts('tese')}\n5\nA concordância está correta em\n${alts('frase')}\n3\nEm "viraram estradas", o verbo é\n${alts('verbo')}\nR\nA\nSC\nU\nN\nH\nO\nTexto II\nO imposto do sal pesava mais sobre quem tinha menos, e por isso virou assunto de revolta em mais de um país, em épocas bem diferentes.`),
  folha(4, `LEGISLAÇÃO\n6\nEstá correto o que se afirma em\n${alts('item')}\nDIREITO TRIBUTÁRIO\n7\nO valor do imposto, em reais, é\n(A) 10\n(B) 20\n(C) 30\n(D) 40\n(E) 50`),
].join('\f');

test('importador: prova em colunas no padrão da Cesgranrio', () => {
  const q = parseExam(CES);
  assert.deepEqual(q.map((x) => x.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(q[0].q, 'Segundo o texto, o sal (l. 2-3)');
  assert.match(q[0].x!, /passava\nviraram/);
  assert.equal(q[1].q, 'A expressão destacada indica');
  assert.equal(q[0].a[4], 'foi e');
  assert.match(q[3].x!, /imposto do sal/);
  assert.equal(q[2].a[4], 'verbo e');
  assert.deepEqual(q.map((x) => x.s), ['por', 'por', 'por', 'por', 'por', undefined, 'tri']);
  assert.deepEqual(q[6].a, ['10', '20', '30', '40', '50']);
});

test('importador: prova no padrão da FGV, com títulos em caixa baixa e texto para várias questões', () => {
  const pg = (n: number, t: string) => `SECRETARIA DA FAZENDA FGV CONHECIMENTO\n${t}\nAUDITOR FISCAL TIPO 1 – BRANCA – PÁGINA ${n}`;
  const q = parseExam(
    [
      pg(2, `Língua Portuguesa\nAtenção! Leia o texto a seguir e responda às duas próximas questões.\nHá quem veja no imposto apenas a perda. Esquece que a rua iluminada, a escola e a vacina saem do mesmo cofre, e que o preço de não pagá-las é maior.\n1\nO autor defende que o imposto\n${alts('custeia')}\n2\nNo trecho, "Esquece" tem sujeito\n${alts('oculto')}\n3\nAssinale a frase correta.\n(A) Um.\n(B) Dois.\n(C) Três.\n(D) Quatro.\n(E) O relatório foi entregue ao Ministério da\nEconomia`),
      pg(3, `Direito Tributário\n4\nJoão deixou de pagar o IPVA. A dívida\n${alts('prescreve.')}\n5\nA lei Alfa criou taxa. Sobre a hipótese, analise os itens a seguir.\nI. É inconstitucional.\nII. Exige poder de polícia.\nEstá correto o que se afirma em\n(A) I, apenas.\n(B) II, apenas.\n(C) I e II.\n(D) nenhum.\n(E) depende de lei complementar.\nFluência em Dados`),
      pg(4, `6\nEm SQL, o filtro de grupos é\n(A) WHERE\n(B) HAVING\n(C) ORDER BY\n(D) GROUP BY\n(E) LIMIT`),
    ].join('\f'),
  );
  assert.deepEqual(q.map((x) => `${x.n}${x.s}`), ['1por', '2por', '3por', '4tri', '5tri', '6dad']);
  assert.ok(q[0].x && q[1].x === q[0].x && !q[2].x);
  assert.equal(q[2].a[4], 'O relatório foi entregue ao Ministério da Economia');
  assert.equal(q[4].a[4], 'depende de lei complementar.');
  assert.match(q[4].q, /\nI\. É inconstitucional\.\nII\. Exige/);
  assert.deepEqual(q[5].a, ['WHERE', 'HAVING', 'ORDER BY', 'GROUP BY', 'LIMIT']);
});

const only = (t: string, n: number) => {
  const k = parseKeys(t, n);
  assert.equal(k.length, 1);
  return [...k[0].m];
};
test('gabarito: formatos simples', () => {
  assert.deepEqual(only('1-A 2-C 3-* 4-B', 4), [[1, 0], [2, 2], [3, -1], [4, 1]]);
  assert.deepEqual(only('1-a 2-c 3-b', 3), [[1, 0], [2, 2], [3, 1]]);
  assert.deepEqual(only('001 - D 002 - E\n003 - A', 3), [[1, 3], [2, 4], [3, 0]]);
  assert.deepEqual(only('1 2 3 4\nD A Anulada B', 4), [[1, 3], [2, 0], [3, -1], [4, 1]]);
  assert.deepEqual(only('ABCDE', 5), [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]]);
  assert.deepEqual(only('Questão\nGabarito\n1\nA\n2\nC\n3\nwww.site.com.br\nE\n4\nB', 4), [[1, 0], [2, 2], [3, 4], [4, 1]]);
  assert.deepEqual(only('B\n01\nC\n02\nA\n03', 3), [[1, 1], [2, 2], [3, 0]]);
});
test('gabarito com vários cargos: separa as versões e junta a parte comum', () => {
  const k = parseKeys('CONHECIMENTOS BÁSICOS\n1 - A 2 - B 3 - Anulada\nCONHECIMENTOS ESPECÍFICOS\nPROVA 1 PROVA 2 PROVA 3\nAUDITOR\nANALISTA\nTÉCNICO\n4 - C 4 - D 4 - E\n5 - A 5 - B 5 - C', 5);
  assert.deepEqual(k.map((x) => x.t), ['PROVA 1', 'PROVA 2', 'PROVA 3']);
  assert.deepEqual([...k[1].m], [[1, 0], [2, 1], [3, -1], [4, 3], [5, 1]]);
  assert.equal(guessKey(k, CES, [1, 2, 3, 4, 5]), 1);
  const c = parseKeys('CARGO: AUDITOR FISCAL\n1 2 3\nA B C\nCARGO: ANALISTA\n1 2 3\nC B A', 3);
  assert.deepEqual(c.map((x) => [...x.m.values()].join('')), ['012', '210']);
  assert.equal(guessKey(c, 'prova qualquer', [1, 2, 3]), -1);
});

test('questões extras entram na aula indicada', () => {
  const errs: string[] = [];
  const q = parseExtras('=== tri-conceito\n??? fgv 2\nE?\n= certa\n- w\n- x\n- y\n- z\n> porque', (m) => errs.push(m));
  assert.deepEqual(errs, []);
  assert.equal(q[0].l, 'tri-conceito');
  assert.match(q[0].id, /^tri-conceito\.x/);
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
