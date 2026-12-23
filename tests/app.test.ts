// O app inteiro sem a tela: material e editais de verdade, banco do aparelho em memória e relógio controlado.
import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import { boot, rows } from './app';
import type { Session } from '../src/lib/session';
import type { Conf } from '../src/lib/learn';

let A: Awaited<ReturnType<typeof boot>>;
const DAY = 864e5;
const START = new Date(2027, 0, 4, 19).getTime(); // segunda-feira
let now = START;
const go = (days: number) => {
  mock.timers.setTime((now += days * DAY));
  A.store.checkDay();
};
before(async () => {
  A = await boot();
  // os testes de vários editais usam SEFAZ-BA e o municipal, que o app guarda ocultos
  for (const e of A.content.EDITAIS) e.oculto = undefined;
  mock.timers.enable({ apis: ['Date'], now });
});
after(async () => {
  mock.timers.reset();
  await A.close();
});
/** começa do zero, na segunda-feira, com a agenda padrão */
async function fresh(p: object = {}) {
  await A.store.wipe();
  localStorage.clear();
  mock.timers.setTime((now = START));
  A.store.checkDay();
  A.engine.saveSettings({ ready: true, dates: { rfb: '2027-05-30' }, ...p });
}
const P = (o: Record<string, unknown> = {}) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
const made = (s: Session | string): Session => {
  assert.equal(typeof s, 'object', String(s));
  return s as Session;
};
/** responde a sessão inteira: `f` diz se acertou e com que confiança */
function play(x: Session | string, f: (i: number, id: string) => [boolean, Conf | null]) {
  const s = made(x);
  s.ids.forEach((id, i) => {
    const [ok, c] = f(i, id);
    s.ans[i] = ok ? 0 : 1;
    s.conf[i] = c;
    s.sec[i] = 60;
    if (!A.session.isExam(s.kind)) A.engine.answer(id, ok, s.ans[i]!, 60, c);
  });
  return { s, sim: A.session.finish(s) };
}
/** faz a atividade de lei do plano: lê os artigos e responde os trechos */
async function playLei(kind: 'aula' | 'revisao', arg: string, p: URLSearchParams, f: () => boolean) {
  const s = await A.treino.buildLei(kind, arg, p);
  if (typeof s === 'string') return s;
  for (const x of s.steps) {
    if (x.k === 'ler') A.lei.markRead(x.lei, [x.a]);
    else if (x.k === 'x') A.lei.answerTrecho(x.id, A.lei.trechoDoc(x.id), f(), x.f, 12);
  }
  return s;
}
const all = (ok: boolean, c: Conf | null) => (): [boolean, Conf | null] => [ok, c];
const lesson = (id: string, f: Parameters<typeof play>[1] = all(true, 2)) => play(A.session.build('aula', id, P()), f);
const state = (id: string) => A.engine.model().by.get(id)!;
/** a primeira aula da trilha com questões bastantes para provar domínio */
const pickLesson = () => A.engine.model().order.find((x) => x.w1 > 0 && x.avail >= 6)!.l.id;

test('primeiro dia: plano começa pela trilha, sem alarme e sem número inventado', async () => {
  await fresh();
  const g = A.engine.guide();
  assert.equal(g.items[0].kind, 'aula');
  assert.ok(g.items.some((i) => i.kind === 'nivel'));
  assert.deepEqual(A.coach.alerts(), []);
  assert.equal(A.coach.resume(null), null);
  const r = A.engine.ready(A.engine.model().exams[0]);
  assert.equal(r.trust, 'baixa');
  assert.ok(Math.abs(r.v - 0.2) < 0.001, 'sem estudo, só o acaso');
  const c = A.engine.examState(A.engine.model().exams[0]).all;
  assert.deepEqual([c.cover, c.dom, c.m], [0, 0, null]);
});

test('aula: estudar não é dominar; domínio exige outro dia', async () => {
  await fresh();
  const id = pickLesson();
  const e = A.engine.model().exams[0];
  lesson(id);
  assert.equal(state(id).lvl, 'consolidar');
  assert.ok(A.engine.examState(e).all.cover > 0 && A.engine.examState(e).all.dom === 0);
  go(1);
  assert.equal(A.engine.dueReviews()[0].l.id, id);
  play(A.session.build('revisao', id, P({ c: 1 })), all(true, 2));
  const x = state(id);
  assert.equal(x.lvl, 'dominado');
  assert.ok(x.d.iv! >= 4 && x.due! > A.dates.addDays(A.dates.today(), 3));
  assert.ok(A.engine.examState(e).all.dom > 0);
  go(120);
  assert.ok(state(id).m! < x.m! && state(id).lvl !== 'dominado', 'sem rever, o domínio cai');
});

test('aula fechada no chute não carimba: vai para reforço e as questões voltam', async () => {
  await fresh();
  const id = pickLesson();
  const { s } = lesson(id, all(true, 0));
  assert.equal(state(id).lvl, 'reforcar');
  assert.equal(A.engine.openErrors().length, s.ids.length);
  assert.equal(A.engine.dueErrors().length, 0);
  go(3);
  assert.equal(A.engine.dueErrors().length, s.ids.length);
  const g = A.engine.guide();
  assert.equal(g.items[0].kind, 'reforco');
  assert.ok(A.coach.recommend().some((r) => r.href.includes(id)));
});

test('caderno de erros: assunto não estudado espera a aula; duas certezas tiram a questão', async () => {
  await fresh();
  const id = pickLesson();
  const q = A.engine.model().byLesson.get(id)![0].id;
  A.engine.answer(q, false, 1, 40, 2);
  go(1);
  assert.deepEqual([A.engine.dueErrors(), A.engine.waitingErrors()], [[], [q]]);
  lesson(id, (_, k) => [k !== q, 2]);
  go(1);
  assert.deepEqual(A.engine.dueErrors(), [q]);
  A.engine.answer(q, true, 0, 40, 2);
  go(1);
  A.engine.answer(q, true, 0, 40, 2);
  assert.equal(A.engine.openErrors().length, 1, 'acertar antes da data não adianta a saída');
  go(3);
  A.engine.answer(q, true, 0, 40, 2);
  assert.equal(A.engine.openErrors().length, 0);
});

test('questão com problema sai do treino e das contas, e pode voltar', async () => {
  await fresh();
  const id = pickLesson();
  const q = A.engine.model().byLesson.get(id)![0].id;
  A.engine.answer(q, false, 1, 40, 1);
  const n = A.engine.model().questions.length;
  A.engine.report(q, 'gabarito');
  assert.equal(A.engine.model().questions.length, n - 1);
  assert.deepEqual([A.engine.hits().length, A.engine.reported().length, A.engine.waitingErrors().length], [0, 1, 0]);
  assert.ok(!made(A.session.build('treino', 'x', P({ n: 50, l: id }))).ids.includes(q));
  A.engine.report(q, '');
  assert.deepEqual([A.engine.model().questions.length, A.engine.hits().length], [n, 1]);
});

test('simulado: guarda confiança e inéditas, refaz os erros e só conta na preparação se medir a prova inteira', async () => {
  await fresh();
  const e = A.engine.model().exams[0];
  const before = A.engine.ready(e).v;
  const { s, sim } = play(A.session.build('prova', e.id, P({ n: 40 })), (i) => [i % 2 === 0, i % 4 === 0 ? 0 : 2]);
  const doc = A.store.get(`sim:${sim}`);
  assert.equal(doc.conf.length, s.ids.length);
  assert.ok(doc.rep.every((x: number) => x === 0));
  assert.ok(A.engine.ready(e).v > before && A.engine.ready(e).bySims !== null);
  const again = made(A.session.build('treino', 'x', P({ sim })));
  const base = (xs: string[]) => new Set(xs.map((id) => id.split('~')[0]));
  assert.deepEqual(base(again.ids), base(s.ids.filter((_, i) => i % 2)));
  assert.ok(again.rep.every((x) => x === 1));
  A.store.put(`sim:${sim}`, { ...doc, so: 1 });
  assert.equal(A.engine.ready(e).bySims, null);
});

test('marcar no edital conta como estudado, não como dominado', async () => {
  await fresh();
  const e = A.engine.model().exams[0];
  const d = e.subjects[0];
  A.store.put(A.engine.topicKey(e.id, d.t, d.topics[0].t), { ok: 1 });
  const c = A.engine.examState(e).all;
  assert.ok(c.cover > 0 && c.dom === 0);
});

test('seguindo o plano por dois meses, nada se acumula e o edital anda', async () => {
  await fresh();
  const E = A.engine;
  const real = Math.random;
  let seed = 11;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const who = (i: number): [boolean, Conf] => (Math.random() < 0.72 ? [true, i % 3 ? 2 : 1] : [Math.random() < 0.2, 0]);
  let late = 0;
  let errors = 0;
  let discs = 0;
  const letters: number[] = [];
  for (let d = 0; d < 60; d++) {
    const goal = E.settings().week[new Date(now).getDay()];
    if (goal) {
      const g = E.guide();
      const min = g.items.filter((i) => i.kind !== 'nivel').reduce((a, i) => a + i.min, 0);
      assert.ok(min <= goal * 1.15, `dia ${d}: plano de ${min} min para meta de ${goal}`);
      for (const i of g.items) {
        if (i.kind === 'nivel') continue;
        E.count({ sec: i.min * 60, [{ aula: 'a', reforco: 'a', revisao: 'r', erros: 't', treino: 't', simulado: 'p', etapa: 'p', lei: 'l', letra: 'l', discursiva: 'p' }[i.kind]]: i.min * 60 });
        if (i.part) A.store.patch(`les:${i.id}`, { st: 'lendo', pos: Math.min(0.95, (E.lesDoc(i.id).pos ?? 0) + 0.5) });
        else if (i.kind === 'aula' || i.kind === 'reforco') lesson(i.id, who);
        else if (i.kind === 'revisao') play(A.session.build('revisao', i.id, P({ c: 0.85 })), who);
        else if (i.kind === 'etapa') play(A.session.build('etapa', i.id, P()), who);
        else if (i.kind === 'simulado') play(A.session.build('prova', E.settings().focus[0], P({ n: 30 })), who);
        else if (i.kind === 'lei' || i.kind === 'letra') await playLei(i.kind === 'lei' ? 'aula' : 'revisao', i.id, P({ n: i.n ?? 0 }), () => Math.random() < 0.75);
        else if (i.kind === 'discursiva') {
          // escreve, entrega e corrige: notas entre metade e quase cheia
          const [p, open] = i.id.split('/');
          const at = open ?? A.disc.startAttempt(p, 'texto');
          const d = A.content.discById.get(p)!;
          const m = d.e.map(() => (Math.random() < 0.6 ? 2 : 1));
          A.disc.saveDisc(at, { st: 'feita', t1: now, lin: 24, m, ex: 2, nota: A.disc.score(d, m, 2) });
          discs++;
        }
        else play(A.session.build(i.kind, 'x', P({ n: i.n })), who);
      }
    }
    go(1);
    late = Math.max(late, E.dueReviews().filter((x) => x.late).length);
    errors = Math.max(errors, E.dueErrors().length);
    letters.push(A.lei.dueTrechos().length);
  }
  Math.random = real;
  const c = E.examState(E.model().exams[0]).all;
  assert.ok(late <= 12, `até ${late} revisões atrasadas`);
  // a fila de erros oscila com os simulados, mas não cresce sem parar
  assert.ok(errors <= 75, `até ${errors} erros vencidos`);
  // a lei seca anda junto: artigos lidos, trechos revistos e fila curta
  const tail = letters.slice(-14).reduce((a, b) => a + b, 0) / 14;
  assert.ok(Math.max(...letters) <= 100 && tail <= 45, `trechos vencidos: ${letters.join(' ')}`);
  const lm = A.lei.leiModel();
  // o que conta é a lei das aulas já estudadas: as outras ainda nem começaram
  const seen = lm.focus.filter((x) => E.lesDoc(x.id).st);
  const novo = seen.reduce((a, x) => a + x.mix.novo * x.ts.length, 0) / Math.max(1, seen.reduce((a, x) => a + x.ts.length, 0));
  assert.ok(seen.length >= 10 && novo < 0.6, `aulas estudadas: ${seen.length}, trechos novos nelas: ${novo}`);
  assert.ok(lm.mix.novo < 0.9 && lm.mix.dominado > 0, `letra: ${JSON.stringify(lm.mix)}`);
  // quem acerta 72% estudou perto de um terço do edital, mas quase nada está dominado
  // (o número oscila alguns pontos conforme o tamanho das aulas e o sorteio das questões)
  assert.ok(c.cover > 0.27 && c.dom < 0.1, `estudado ${c.cover}, dominado ${c.dom}`);
  assert.ok(E.sims().length >= 4);
  // com a matéria estudada, a discursiva entra no plano, cerca de uma por semana
  assert.ok(discs >= 1 && discs <= 10, `${discs} discursivas em 60 dias`);
  assert.equal(E.routine().kept, E.routine().planned);
  assert.ok(E.streak() >= 50, 'domingo de folga não quebra a sequência');

  // doze dias parado: o sistema avisa, traz o mais urgente e reparte o resto
  go(12);
  const due = E.dueReviews().length;
  assert.ok(due > 8);
  const al = A.coach.alerts();
  assert.ok(al.some((a) => a.id === 'revisoes') && al.some((a) => a.id === 'parado'));
  assert.ok(al.length <= 3);
  const g = E.guide();
  assert.ok(g.mix.r > 0.5 && g.later.reviews > 0 && ['reforco', 'revisao'].includes(g.items[0].kind));
  const out = E.spreadBacklog();
  assert.ok(out.moved > 0);
  const load = new Map<string, number>();
  for (const x of E.model().order) if (x.done && x.due) load.set(x.due, (load.get(x.due) ?? 0) + 1);
  for (const [day, n] of load) if (E.settings().week[A.dates.parse(day).getDay()] === 120 && day > A.dates.today()) assert.ok(n <= 8, `${n} revisões em ${day}`);
  assert.ok(E.dueReviews().length <= 6);
});

test('data da prova vencida: avisa e não encurta as revisões', async () => {
  await fresh({ dates: { rfb: '2027-01-03' } });
  const id = pickLesson();
  lesson(id);
  go(1);
  play(A.session.build('revisao', id, P({ c: 1 })), all(true, 2));
  assert.ok(A.dates.diffDays(A.dates.today(), state(id).due!) >= 3);
  assert.ok(A.coach.alerts().some((a) => a.id === 'data'));
  assert.equal(A.engine.guide().phase, 'base');
});

test('recomeçar a contagem: metas, sequência e atrasos partem do começo; o que foi estudado continua valendo', async () => {
  await fresh();
  const E = A.engine;
  // uma semana de estudo, depois dez dias parado, com as revisões vencendo
  const ids = E.model().order.filter((x) => x.w1 > 0 && x.avail >= 6).slice(0, 5).map((x) => x.l.id);
  for (const id of ids) {
    lesson(id);
    E.count({ sec: 7200 });
    go(1);
  }
  go(10);
  let r = E.routine();
  assert.ok(r.idle! >= 10 && r.planned > r.kept);
  assert.ok(E.dueReviews().some((x) => x.late > 0));
  assert.ok(A.coach.alerts().some((a) => a.id === 'parado'));

  // à noite, a contagem passa a valer a partir de amanhã: nada é falta nem atraso
  E.saveSettings({ start: A.dates.addDays(A.dates.today(), 1) });
  r = E.routine();
  assert.deepEqual([r.idle, r.planned, r.kept, r.streak, r.day.goal, r.week.due, r.week.done, r.last.goal], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.ok(!E.dueReviews().some((x) => x.late > 0));
  assert.deepEqual(A.coach.alerts().map((a) => a.id).filter((id) => id !== 'prazo'), []);
  assert.ok(ids.every((id) => state(id).studied), 'o estudo de antes continua valendo');
  assert.equal(E.guide().extra, true, 'antes do começo, o dia é livre');

  // primeiro dia: as revisões vencidas antes são do dia, não atrasadas, e podem ser repartidas
  go(1);
  r = E.routine();
  assert.deepEqual([r.idle, r.planned, r.streak, r.week.due, r.week.done], [1, 0, 0, 0, 0]);
  assert.equal(r.week.goal, 120 * 3 + 180, 'a meta da semana começa na quarta');
  const due = E.dueReviews();
  assert.ok(due.length >= 4 && due.every((x) => !x.late), 'nada atrasado no primeiro dia');
  const al = A.coach.alerts().find((a) => a.id === 'revisoes');
  assert.ok(al && !al.hard && al.t.includes('acumuladas'), JSON.stringify(al));
  assert.ok(!E.guide().extra);
  E.count({ sec: 7200 });
  r = E.routine();
  assert.deepEqual([r.streak, r.kept, r.planned, r.week.done], [1, 1, 1, 120]);

  // três dias depois, sem estudar: o atraso conta do começo, e não do vencimento antigo
  go(3);
  r = E.routine();
  assert.equal(r.idle, 3);
  assert.ok(E.dueReviews().every((x) => x.late <= 3));
  assert.ok(A.coach.alerts().some((a) => a.id === 'revisoes' && a.t.includes('atrasadas')));
});

test('abrir com dados da versão anterior: converte, regrava e não perde registro', async () => {
  await fresh();
  const id = pickLesson();
  const q = A.engine.model().byLesson.get(id)![0].id;
  const t = now - 5 * DAY;
  await A.store.wipe();
  const old: [string, any][] = [
    ['settings', { exams: ['rfb', 'sefaz-ba'], date: '2027-06-20', week: [60, 60, 60, 60, 60, 60, 60], theme: 'sepia', size: 540, penWrites: false, ready: true, at: 1 }],
    [`les:${id}`, { st: 'feita', step: 2, score: 0.83, t0: t, t1: t, due: '2027-01-05', rv: [[t, 0.9]], sec: 3000, at: t }],
    [`q:${q}`, { h: [[t, 0, 2, 50], [t + DAY, 1, 0, 30]], due: '2027-01-04', sk: 1, why: 'conta', flag: 1, at: t }],
    ['day:2027-01-02:velho', { sec: 3600, q: 12, ok: 9, les: 1, at: t }],
    ['sim:abc', { kind: 'prova', t: 'Simulado', e: 'rfb', start: t, end: t, used: 900, score: 0.6, ids: [q], ans: [0], secs: [], at: t }],
    ['ink:' + id, { w: 800, s: [] }],
    ['note:' + id, { t: 'minha nota', at: t }],
    ['bank:x1', { t: 'Prova antiga', b: 'cesgranrio', year: 2018, qs: [{ n: 1, q: 'Enunciado antigo de prova importada', a: ['a', 'b', 'c', 'd', 'e'], c: 2, l: id }], at: t }],
  ];
  for (const [k, v] of old) rows.set(k, { k, v });
  await A.store.loadStore();
  const x = state(id);
  assert.deepEqual([x.d.iv, x.d.due, x.d.score, x.d.sec, x.studied], [7, '2027-01-05', 0.83, 3000, true]);
  assert.deepEqual([A.engine.qDoc(q).f, A.engine.qDoc(q).n, A.engine.qDoc(q).flag], [[t, 0], 2, 1]);
  assert.equal(A.engine.settings().theme, 'sepia');
  assert.equal(A.engine.sims().length, 1);
  assert.equal(A.engine.timeBySubject().total, 3000, 'tempo antigo por aula continua valendo');
  const b = A.bank.bankQuestions()[0];
  assert.deepEqual([b.o, b.v, b.a[0]], ['importada', 'pendente', 'c']);
  assert.equal(rows.size, old.length);
  assert.equal(rows.get(`les:${id}`)!.v.iv, 7, 'o formato novo foi gravado no aparelho');
  for (const [k, v] of old) for (const f of Object.keys(v)) assert.deepEqual(rows.get(k)!.v[f], v[f], `${k}.${f}`);
});

test('cópia antiga e servidor antigo também são convertidos; exportar e restaurar devolve tudo', async () => {
  await fresh();
  const id = pickLesson();
  await A.store.importAll({ app: 'trilha-fiscal', v: 1, docs: [{ k: `les:${id}`, v: { st: 'feita', step: 4, t1: now, due: '2027-02-01', at: 5 } }] });
  assert.equal(state(id).d.iv, 30);
  await A.store.applySync([], [{ k: 'q:nova', v: { h: [[now, 1, 0, 9]], at: 9 } }]);
  assert.deepEqual(A.store.get('q:nova').f, [now, 1]);
  const copy = JSON.parse(JSON.stringify(await A.store.exportAll()));
  assert.equal(copy.v, 2);
  await A.store.wipe();
  assert.equal(await A.store.importAll(copy), copy.docs.length);
  assert.equal(state(id).d.iv, 30);
});

test('revisão interrompida volta de onde parou e não mexe no contador da sincronização', async () => {
  await fresh();
  A.store.setRev(378);
  const id = pickLesson();
  A.coach.saveReview({ id, i: 2, pts: 1.5, at: now });
  assert.equal(A.store.getRev(), 378);
  assert.match(A.coach.resume(null)!.sub, /flashcard 3/);
  A.coach.saveReview(null);
  assert.deepEqual([A.store.getRev(), A.coach.resume(null)], [378, null]);
});

test('edital priorizado: só ele entra no plano; o que é comum conta para todos; o resto espera', async () => {
  await fresh({ focus: ['sefaz-ba'] });
  const E = A.engine;
  const trail = () => new Set(E.model().order.map((x) => x.l.id));
  const ba = [...E.examWeights(E.model().exams[0]).keys()];
  const only = ba.find((id) => id.startsWith('ba-'))!;
  const both = ba.find((id) => E.examWeights(A.content.editalById.get('rfb')!).has(id) && E.model().by.get(id)!.avail >= 6)!;
  for (const id of [only, both]) lesson(id, (i) => [i > 0, 2]);
  go(3);
  assert.deepEqual(new Set(E.dueReviews().map((x) => x.l.id)), new Set([only, both]));
  assert.equal(E.dueErrors().length, 2);
  const before = E.examState(A.content.editalById.get('rfb')!).all.cover;
  assert.ok(before > 0, 'a aula comum já conta para a Receita, mesmo fora do foco');

  E.saveSettings({ focus: ['rfb'] });
  assert.ok(!trail().has(only) && trail().has(both));
  assert.ok([...trail()].every((id) => id.startsWith('met-') || E.model().by.get(id)!.w > 0));
  assert.deepEqual(E.dueReviews().map((x) => x.l.id), [both]);
  assert.equal(E.dueErrors().length, 1);
  assert.deepEqual(E.paused(), { reviews: 1, errors: 1 });
  assert.equal(E.examState(E.model().exams[0]).all.cover, before);
  assert.ok(E.hits().every((h) => h.l === both));
  const inside = (ids: string[]) => ids.every((q) => [undefined, ...trail()].includes(E.model().qById.get(q)!.l));
  const treino = made(A.session.build('treino', 'x', P({ n: 60 }))).ids;
  assert.ok(treino.length >= 8 && inside(treino));
  const sorteio = E.pick(60);
  assert.ok(sorteio.length === 60 && inside(sorteio));
  assert.ok(E.guide().items.every((i) => !i.s || i.kind === 'nivel' || trail().has(i.id)));
  assert.ok(made(A.session.build('prova', 'sefaz-ba', P({ n: 40 }))).ids.some((q) => E.model().qById.get(q)!.l?.startsWith('ba-')), 'simulado de outro edital continua possível');

  E.saveSettings({ focus: ['sefaz-ba'] });
  assert.deepEqual([E.dueReviews().length, E.dueErrors().length, E.paused().reviews], [2, 2, 0], 'nada se perde');
  E.saveSettings({ focus: ['rfb', 'sefaz-ba'] });
  assert.ok(trail().has(only) && E.model().by.get(both)!.w > 0);
  E.saveSettings({ focus: ['edital-que-saiu'] });
  assert.equal(E.model().exams[0].id, 'rfb', 'edital desconhecido volta ao padrão');
});

test('só a Receita aparece: edital oculto sai do foco salvo e das listas, e marcas do edital antigo continuam valendo', async () => {
  const hidden = A.content.EDITAIS.filter((e) => e.id !== 'rfb');
  for (const e of hidden) e.oculto = 'sim';
  try {
    await fresh({ focus: ['sefaz-ba', 'rfb'] });
    const E = A.engine;
    assert.deepEqual(E.settings().focus, ['rfb']);
    assert.deepEqual(E.examList().map((e) => e.id), ['rfb']);
    E.saveSettings({ focus: ['mun'] });
    assert.deepEqual(E.settings().focus, ['rfb'], 'foco só em edital oculto volta para a Receita');
    assert.equal(E.dateKind('rfb'), 'sua');
    E.saveSettings({ dates: {} });
    assert.equal(E.dateKind('rfb'), A.content.editalById.get('rfb')!.marcada === 'sim' ? 'edital' : 'estimada');
    // item do edital provisório marcado como estudado por fora: as aulas dele continuam contadas
    const [key, ids] = E.legacyTopicsForTest().find(([, l]) => l.includes('por-interpretacao'))!;
    A.store.put(key, { ok: 1 });
    assert.ok(ids.every((id) => E.model().outside.has(id)));
    const rfb = E.model().exams[0];
    const d = rfb.subjects.find((x) => x.topics.some((t) => t.l.includes('por-interpretacao')))!;
    const t = d.topics.find((x) => x.l.length === 1 && x.l[0] === 'por-interpretacao')!;
    E.markTopic('rfb', d, t, false);
    assert.ok(!E.model().outside.has('por-interpretacao'), 'desmarcar no edital novo desmarca o antigo');
  } finally {
    for (const e of hidden) e.oculto = undefined;
  }
});

test('data da prova: cada edital tem a sua, com reserva na data antiga', async () => {
  await fresh({ dates: undefined, date: '2027-06-20' });
  const E = A.engine;
  assert.equal(E.model().date, A.content.editalById.get('rfb')!.prova);
  assert.equal(E.examDate('sefaz-ba'), '2027-06-20');
  E.saveDate('rfb', '2027-03-21');
  assert.equal(E.model().date, '2027-03-21');
  E.saveSettings({ focus: ['sefaz-ba'] });
  assert.equal(E.model().date, '2027-06-20');
  assert.equal(E.examDate('rfb'), '2027-03-21');
});

test('estudado por fora vale em todos os editais que cobram as mesmas aulas', async () => {
  await fresh();
  const E = A.engine;
  const rfb = E.model().exams[0];
  const ba = A.content.editalById.get('sefaz-ba')!;
  const d = rfb.subjects.find((s) => s.topics.some((t) => t.l.includes('tri-conceito')))!;
  const t = d.topics.find((x) => x.l.includes('tri-conceito'))!;
  E.markTopic('rfb', d, t, true);
  assert.ok(E.examState(rfb).all.cover > 0 && E.examState(ba).all.cover > 0);
  E.markTopic('rfb', d, t, false);
  assert.deepEqual([E.examState(rfb).all.cover, E.examState(ba).all.cover], [0, 0]);
});

test('avaliação de etapa segue as aulas, não o número da etapa', async () => {
  await fresh();
  const E = A.engine;
  play(A.session.build('etapa', '1', P()), all(true, 2));
  assert.ok(E.model().units[0].exam === 1 && E.model().units[1].exam === null);
  E.saveSettings({ focus: ['mun'] });
  const same = new Set(E.model().units.filter((u) => u.exam !== null).map((u) => u.n));
  E.saveSettings({ focus: ['rfb'] });
  const first = new Set(E.model().units[0].lessons.map((x) => x.l.id));
  E.saveSettings({ focus: ['mun'] });
  for (const u of E.model().units) if (same.has(u.n)) assert.ok(u.lessons.filter((x) => first.has(x.l.id)).length >= u.lessons.length * 0.6);
});

test('exercício com números novos: cada sessão sorteia, o histórico é um só e o simulado guarda a conta feita', async () => {
  await fresh();
  const E = A.engine;
  const g = E.model().questions.find((q) => q.g && q.l === 'cont-estoques')!;
  const ses = () => made(A.session.create('livre', 'x', 'Treino', [g.id]));
  const [a, b, c] = [ses(), ses(), ses()];
  assert.ok(new Set([a.ids[0], b.ids[0], c.ids[0]]).size > 1 && a.ids[0].startsWith(g.id + '~'));
  assert.equal(E.model().qById.get(a.ids[0])!.id, g.id);
  assert.ok(E.model().qById.has(a.ids[0]) && !E.model().qById.has('nada~1'));
  E.answer(a.ids[0], false, 1, 50, 2);
  E.answer(b.ids[0], true, 0, 50, 2);
  assert.equal(E.qDoc(g.id).h!.length, 2);
  assert.ok(!A.store.list('q:').some(([k]) => k.includes('~')), 'nenhum registro por número sorteado');
  lesson('cont-estoques');
  go(1);
  const er = made(A.session.build('erros', 'x', P()));
  assert.ok(er.ids.some((id) => id.startsWith(g.id + '~')), 'o erro volta com outros números');
  const { s, sim } = play(A.session.create('prova', 'rfb', 'Simulado', [g.id, g.id.replace('peps', 'media')], { e: 'rfb', secs: [] }), all(false, 1));
  const doc = A.store.get(`sim:${sim}`);
  assert.deepEqual(doc.ids, s.ids);
  assert.ok(doc.ids.every((id: string) => E.model().qById.get(id)!.a.length === 5));
});

test('prova da banca refeita: ordem original de questões e alternativas, nota por disciplina', async () => {
  await fresh();
  const alt = (n: number) => ['primeira', 'segunda', 'terceira', 'quarta', 'quinta'].map((x) => `${x} alternativa da questão ${n}`);
  const qs = [3, 1, 2, 5, 4, 6].map((n) => ({ n, q: `Enunciado número ${n}, longo o bastante para valer.`, a: alt(n), c: n % 5, s: n <= 3 ? 'por' : 'aud' }));
  A.store.put('bank:p1', { t: 'Prova da banca', b: 'fgv', o: 'fiscal', qs, at: 1 });
  const s = made(A.session.build('prova', 'banco.p1', P()));
  assert.deepEqual(s.ids, ['p1.1', 'p1.2', 'p1.3', 'p1.4', 'p1.5', 'p1.6']);
  assert.equal(s.limit, 6 * 180);
  // a alternativa mostrada em cada posição é a da prova: no banco, a correta é a primeira
  const m = A.engine.model();
  s.ids.forEach((id, i) => {
    const q = m.qById.get(id)!;
    assert.deepEqual(s.ord[i].map((j) => q.a[j]), alt(i + 1), id);
  });
  // acerta só as de Português (1 a 3)
  const { sim } = play(s, (i) => [i < 3, 2]);
  const doc = A.store.get(`sim:${sim}`);
  assert.equal(doc.e, 'banco.p1');
  assert.deepEqual(doc.secs.map((x: any) => [x.n, x.ok]), [[3, 3], [3, 0]]);
});

test('zerar o progresso no aparelho: aulas, respostas e dias somem; ajustes, notas e provas ficam', async () => {
  await fresh();
  const E = A.engine;
  const id = E.model().order.find((x) => x.w1 > 0 && x.avail >= 6)!.l.id;
  lesson(id);
  E.count({ sec: 1800 });
  A.store.put('note:' + id, { t: 'minha nota' });
  A.store.put('bank:p1', { t: 'Prova', b: 'FGV', qs: [] });
  assert.ok(state(id).studied && A.store.list('q:').length && A.store.list('day:').length);
  localStorage.setItem('tf.ses', '{}');
  await new Promise((r) => setTimeout(r, 50));
  const n = await A.store.dropProgress(Date.now() + 1, 1);
  assert.ok(n > 5);
  for (const p of ['les:', 'q:', 'day:', 'cad:', 'sim:']) assert.equal(A.store.list(p).length, 0, p);
  assert.ok(!state(id).studied);
  assert.equal(A.store.get('note:' + id)?.t, 'minha nota');
  assert.ok(A.store.get('bank:p1') && E.settings().ready);
  assert.equal(localStorage.getItem('tf.ses'), null);
  assert.equal(A.store.getGen(), 1);
});
