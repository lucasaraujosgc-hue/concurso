// Discursiva: formato das propostas, conta das linhas e da nota, o que o plano sugere e os artigos do espelho.
import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { loadContent } from '../scripts/load';
import { CONTEUDO, MAX_LINHAS, MIN_LINHAS, linhasDe, parseDiscursivas } from '../src/content/discursiva';
import { makePlan, type Cand, type PlanIn } from '../src/lib/plan';
import { boot } from './app';

const DAY = 864e5;
const { content } = loadContent(process.cwd());

/** uma proposta mínima válida, para estragar de um jeito por teste */
const base = (o: { cab?: string; enun?: string; esp?: string; mod?: string; err?: string } = {}) => `=== teste | Teste
${o.cab ?? 's: tri\naulas: tri-responsabilidade\nmin: 40'}
---
${o.enun ?? 'Um caso qualquer.\n\na) Primeiro quesito?\nb) Segundo quesito?'}
--- espelho
${o.esp ?? 'a 13: Item do primeiro.\nb 13,5: Item do segundo.\nb 0,5: Detalhe do segundo.'}
--- modelo
${o.mod ?? Array.from({ length: 4 }, (_, i) => `Parágrafo ${i + 1}. ` + 'palavra '.repeat(50)).join('\n\n')}
--- erros
${o.err ?? '- Um erro.\n- Outro erro.'}
`;
const errsOf = (src: string) => {
  const errs: string[] = [];
  const ds = parseDiscursivas(src, (m) => errs.push(m));
  return { ds, errs };
};

test('formato: a proposta mínima é lida inteira', () => {
  const { ds, errs } = errsOf(base());
  assert.deepEqual(errs, []);
  const d = ds[0];
  assert.equal(d.id, 'teste');
  assert.equal(d.s, 'tri');
  assert.deepEqual(d.aulas, ['tri-responsabilidade']);
  assert.deepEqual(d.q.map((q) => q[0]), ['a', 'b']);
  // pontos com meio ponto, escritos com vírgula
  assert.deepEqual(d.e.map((e) => e[1]), [13, 13.5, 0.5]);
  assert.equal(d.m.length, 4);
  assert.equal(d.x.length, 2);
});

test('formato: os erros de quem escreve propostas aparecem na validação', () => {
  const casos: [string, Parameters<typeof base>[0], RegExp][] = [
    ['sem enunciado', { enun: 'a) Só o quesito?\nb) Outro?' }, /enunciado/],
    ['quesitos fora de ordem', { enun: 'Caso.\n\nb) Segundo?\na) Primeiro?' }, /ordem|quesito/],
    ['espelho que não soma 27', { esp: 'a 13: Um.\nb 13: Outro.' }, new RegExp(String(CONTEUDO))],
    ['item de quesito que não existe', { esp: 'a 13: Um.\nb 13: Outro.\nc 1: Sobra.' }, /quesito/],
    ['quesito sem item no espelho', { esp: 'a 27: Tudo no primeiro.' }, /espelho|quesito/],
    ['modelo curto', { mod: 'Curto demais.' }, /linhas/],
    ['modelo longo', { mod: Array.from({ length: 12 }, () => 'palavra '.repeat(60)).join('\n\n') }, /linhas/],
    ['um erro comum só', { err: '- Só um.' }, /erro/],
    ['campo desconhecido', { cab: 's: tri\naulas: tri-responsabilidade\nnivel: 3' }, /campo/],
  ];
  for (const [nome, o, re] of casos) {
    const { errs } = errsOf(base(o));
    assert.ok(errs.some((e) => re.test(e)), `${nome}: ${errs.join('; ') || 'nenhum erro'}`);
  }
});

test('propostas: as do app são válidas, cobrem as duas disciplinas e cabem na folha', () => {
  const ds = content.discursivas;
  const por = (s: string) => ds.filter((d) => d.s === s);
  assert.ok(por('tri').length >= 10, `${por('tri').length} de Direito Tributário`);
  assert.ok(por('adu').length >= 8, `${por('adu').length} de Legislação Aduaneira`);
  assert.equal(new Set(ds.map((d) => d.id)).size, ds.length, 'ids repetidos');
  for (const d of ds) {
    const n = linhasDe(d.m);
    assert.ok(n >= MIN_LINHAS && n <= MAX_LINHAS, `${d.id}: modelo com ${n} linhas`);
    assert.equal(d.e.reduce((a, e) => a + e[1], 0), CONTEUDO, d.id);
    assert.ok(d.q.length >= 2 && d.q.length <= 4, `${d.id}: ${d.q.length} quesitos`);
    assert.ok(d.x.length >= 2, d.id);
    assert.ok(d.min >= 30 && d.min <= 60, `${d.id}: ${d.min} min`);
    // cada quesito tem ao menos um item de espelho, e cada item vale pelo menos 2 pontos
    for (const [l] of d.q) assert.ok(d.e.some((e) => e[0] === l), `${d.id}: quesito ${l} sem espelho`);
    for (const e of d.e) assert.ok(e[1] >= 2, `${d.id}: item de ${e[1]} ponto`);
    // o modelo não copia o enunciado: nenhum parágrafo do caso aparece inteiro na resposta
    const modelo = d.m.join(' ');
    for (const h of d.h) assert.ok(!modelo.includes(h), `${d.id}: o modelo repete o enunciado`);
  }
});

test('plano: a discursiva entra uma vez por semana, fora do dia do simulado, e a começada volta logo', () => {
  const cand: Cand = { kind: 'discursiva', id: 'dt-sucessao', t: 'Discursiva: Sucessão', s: 'tri', min: 40, why: 'teste' };
  const x = (o: Partial<PlanIn> = {}): PlanIn => ({
    goal: 180, done: 0, weekend: false, daysLeft: 120, cover: 0.4, studied: 20, pace: 0.3, recent: {},
    reinf: [], reviews: [], errors: 0, lessons: [], etapa: null, sim: 3, ...o,
  });
  const has = (p: ReturnType<typeof makePlan>) => p.items.some((i) => i.kind === 'discursiva');
  assert.ok(has(makePlan(x({ disc: { wait: null, next: cand } }))), 'nunca fez: entra');
  assert.ok(has(makePlan(x({ disc: { wait: 8, next: cand } }))), 'há mais de uma semana: entra');
  assert.ok(!has(makePlan(x({ disc: { wait: 3, next: cand } }))), 'fez há 3 dias: espera');
  assert.ok(has(makePlan(x({ daysLeft: 20, disc: { wait: 4, next: cand } }))), 'reta final: a cada 4 dias');
  assert.ok(!has(makePlan(x({ goal: 40, disc: { wait: null, next: cand } }))), 'sem tempo para escrever: fica para outro dia');
  // dia de simulado: a discursiva espera
  assert.ok(!has(makePlan(x({ sim: 10, weekend: true, disc: { wait: null, next: cand } }))), 'não no dia do simulado');
  // a começada volta mesmo no dia do simulado e com pouco tempo
  const aberta = { ...cand, id: 'dt-sucessao/dt-sucessao-x', min: 20 };
  assert.ok(has(makePlan(x({ goal: 60, sim: 10, weekend: true, disc: { wait: 2, next: aberta, open: true } }))));
});

let A: Awaited<ReturnType<typeof boot>>;
let now = new Date(2027, 0, 4, 19).getTime();
before(async () => {
  A = await boot();
  mock.timers.enable({ apis: ['Date'], now });
});
after(async () => {
  mock.timers.reset();
  await A.close();
});

test('nota: itens do espelho em três níveis, exposição à parte, de meio em meio ponto', () => {
  const d = A.content.discById.get('dt-sucessao')!;
  const D = A.disc;
  assert.equal(D.score(d, d.e.map(() => 2), 2), 30);
  assert.equal(D.score(d, d.e.map(() => 0), 0), 0);
  // sem marca conta como faltou
  assert.equal(D.score(d, [], null), 0);
  const metade = D.score(d, d.e.map(() => 1), 1);
  assert.equal(metade, 15);
  // pontos ímpares pela metade dão meio ponto, nunca quebrado
  for (let i = 0; i < 50; i++) {
    const n = D.score(d, d.e.map(() => Math.floor(Math.random() * 3)), Math.floor(Math.random() * 3));
    assert.equal(n * 2, Math.round(n * 2));
    assert.ok(n >= 0 && n <= 30);
  }
});

test('linhas: à mão conta as linhas da folha com tinta; digitado estima 72 letras por linha', () => {
  const D = A.disc;
  const s = (b: string, t = 0) => ({ i: 1, t, c: '#000', w: 2, b, lw: 900, p: [0, 0, 1, 1] });
  assert.equal(D.inkLines(null), 0);
  assert.equal(D.inkLines({ s: [s('l1'), s('l1'), s('l2'), s('l7')], d: [] } as never), 3);
  // o marca-texto e o cabeçalho da folha não contam
  assert.equal(D.inkLines({ s: [s('l1', 1), s('cab'), s('l3')], d: [] } as never), 1);
  assert.equal(D.textLines(''), 0);
  assert.equal(D.textLines('curto'), 1);
  assert.equal(D.textLines('x'.repeat(72)), 1);
  assert.equal(D.textLines('x'.repeat(73)), 2);
  // cada parágrafo começa numa linha nova
  assert.equal(D.textLines('um\n\ndois\ntrês'), 3);
  assert.deepEqual([0, 12, 20, 30, 31].map(D.lineState), ['vazia', 'curta', 'ok', 'ok', 'longa']);
});

test('próxima proposta: só com a matéria estudada, alternando a disciplina, e a nota baixa volta depois', async () => {
  await A.store.wipe();
  const D = A.disc;
  const estudar = (...ids: string[]) => {
    for (const id of ids) A.store.put(`les:${id}`, { st: 'feita', at: Date.now() });
  };
  assert.equal(D.nextDisc(), null, 'sem nada estudado, nada a escrever');
  // a aula principal é a primeira da lista: estudar só uma complementar não basta
  estudar('tri-lancamento');
  assert.ok(!D.nextDisc() || D.nextDisc()!.d.aulas[0] === 'tri-lancamento');
  estudar('tri-responsabilidade');
  const n1 = D.nextDisc()!;
  assert.equal(n1.d.s, 'tri');
  assert.ok(['dt-sucessao', 'dt-administradores', 'dt-denuncia'].includes(n1.d.id), n1.d.id);
  // começou e não entregou: volta a mesma, para continuar
  const id = D.startAttempt(n1.d.id, 'texto');
  assert.equal(D.nextDisc()!.resume, id);
  assert.equal(D.unfinished(n1.d.id), id);
  // entregou e corrigiu com nota baixa
  D.saveDisc(id, { st: 'feita', t1: Date.now(), lin: 22, m: n1.d.e.map(() => 1), ex: 1, nota: 15 });
  assert.equal(D.lastDays(), 0);
  // com aduaneira estudada, a próxima é de aduaneira (alterna a disciplina)
  estudar('adu-tributos', 'adu-despacho');
  assert.equal(D.nextDisc()!.d.s, 'adu');
  // descartar tira do plano e das listas
  const outra = D.startAttempt('adu-conta-ordem', 'tinta');
  assert.equal(D.nextDisc()!.resume, outra);
  D.discard(outra);
  assert.equal(D.unfinished('adu-conta-ordem'), undefined);
  assert.ok(!D.attempts().some(([k]) => k === outra));
  // resumo por disciplina: média das três últimas
  const tri = D.summary().find((x) => x.s === 'tri')!;
  assert.equal(tri.media, 15);
  assert.equal(tri.feitas, 1);
  // feitas todas as inéditas disponíveis, a de nota baixa volta depois de dez dias
  for (const d of A.content.DISCURSIVAS.filter((x) => D.isReady(x) && !D.done(x.id).length)) {
    const k = D.startAttempt(d.id, 'texto');
    D.saveDisc(k, { st: 'feita', t1: Date.now(), lin: 24, m: d.e.map(() => 2), ex: 2, nota: 30 });
  }
  assert.equal(D.nextDisc(), null, 'nota baixa recente: ainda não');
  mock.timers.setTime((now += 11 * DAY));
  const volta = D.nextDisc()!;
  assert.equal(volta.d.id, n1.d.id);
  assert.match(volta.why, /15 de 30/);
});

test('espelho: os artigos citados abrem no leitor da lei seca', () => {
  for (const d of A.content.DISCURSIVAS) {
    const refs = A.leiui.refsIn([...d.e.map((e) => e[2]), ...d.m].join(' '), 20);
    assert.ok(refs.length >= 1, `${d.id}: nenhum artigo reconhecido`);
  }
  // no parêntese, a norma citada primeiro vale para os artigos seguintes
  const r = A.leiui.refsIn('(RA, art. 660, § 1º, I, e art. 661; CTN, art. 133)', 10).map((x) => x.lei + ' ' + x.a);
  assert.deepEqual(r, ['ra 660', 'ctn 133', 'ra 661']);
});

test('espelho: todo artigo citado diz de que norma é', () => {
  const LAW = String.raw`(?:CF|CTN|RA|PAF|LEF|LINDB|AVA|Código Penal|CP|LC \d+(?:\/\d{4})?|Lei [\d.]+(?:\/\d{4})?|DL [\d.]+(?:\/\d{4})?|Decreto(?:-Lei)? [\d.]+(?:\/\d{4})?)`;
  const before = new RegExp(LAW + String.raw`,? $`);
  const after = new RegExp(String.raw`^arts?\. \d[\d.]*º?(?:-[A-Z])?[^.;()]{0,70}? d[ao] ` + LAW);
  for (const d of A.content.DISCURSIVAS)
    for (const [l, , h] of d.e) {
      const t = h.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"');
      for (const m of t.matchAll(/arts?\. \d/g)) {
        const pre = t.slice(0, m.index);
        const open = pre.lastIndexOf('(');
        const named = before.test(pre) || after.test(t.slice(m.index)) || (open > pre.lastIndexOf(')') && new RegExp(LAW).test(pre.slice(open)));
        assert.ok(named, `${d.id} ${l}: "…${t.slice(Math.max(0, m.index! - 40), m.index! + 20)}"`);
      }
    }
});
