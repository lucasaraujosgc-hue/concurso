import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, MASTER, START, credit, errorStep, evidence, fade, grade, levelOf, nextReview, redistribute, spread, type Attempt, type Conf } from '../src/lib/learn';
import { upgrade } from '../src/lib/migrate';
import { makePlan, type Cand, type PlanIn } from '../src/lib/plan';
import { analyse, calibration, patterns, readiness, report, trend, type Hit } from '../src/lib/report';
import { issues, print } from '../src/lib/bank';
import { guessInfo } from '../src/lib/examparse';
import { mergeDoc } from '../shared/merge.mjs';

const now = new Date(2027, 1, 10, 20).getTime();
const at = (ago: number, ok: 0 | 1, c?: Conf): Attempt => (c === undefined ? [now - ago * DAY, ok, ok ? 0 : 1, 60] : [now - ago * DAY, ok, ok ? 0 : 1, 60, c]);
const right = (c?: Conf, ago = 0) => at(ago, 1, c);
const wrong = (c?: Conf, ago = 0) => at(ago, 0, c);
const m = (qs: Attempt[][], n = 2) => evidence(qs.map((h) => ({ n, h })), undefined, now);

test('domínio: repetir a mesma questão não substitui questões diferentes', () => {
  const same = m([Array.from({ length: 12 }, () => right(2))]);
  const many = m(Array.from({ length: 6 }, () => [right(2)]));
  assert.equal(same.n, 1);
  assert.ok(same.m! < MASTER, `uma questão só deu ${same.m}`);
  assert.ok(many.m! > 0.88);
  // errar e repetir até acertar, no mesmo dia, não vira domínio
  assert.ok(m([[wrong(2), right(2), right(2), right(2)]]).m! < 0.4);
});
test('domínio: questão errada e depois decorada vale menos que a certa de primeira', () => {
  const learned = m(Array.from({ length: 5 }, () => [wrong(1, 4), right(2, 2), right(2)])).m!;
  const first = m(Array.from({ length: 5 }, () => [right(2, 4), right(2)])).m!;
  const proven = m(Array.from({ length: 5 }, () => [wrong(1, 60), right(2, 50), right(2, 40), right(2, 25), right(2)])).m!;
  assert.ok(learned < MASTER && first > 0.85);
  assert.ok(proven > learned + 0.15, 'acertos espaçados recuperam o valor');
});
test('domínio: considera confiança, dificuldade e recência', () => {
  const by = (c?: Conf) => m(Array.from({ length: 5 }, () => [right(c)])).m!;
  assert.ok(by(0) < 0.35 && by(0) < by(1) && by(1) < by(2));
  assert.ok(credit(1, 0) < 0.3 && credit(0, 2) === 0);
  assert.ok(evidence([{ n: 3, h: [right(2)] }], undefined, now).m! > evidence([{ n: 1, h: [right(2)] }], undefined, now).m!, 'acertar difícil prova mais');
  assert.ok(evidence([{ n: 1, h: [wrong(1)] }], undefined, now).m! < evidence([{ n: 3, h: [wrong(1)] }], undefined, now).m!, 'errar fácil pesa mais');
  const old = m(Array.from({ length: 5 }, () => [right(2, 120)]));
  assert.ok(old.e < 2 && old.m! < by(2), 'evidência antiga perde força');
  assert.equal(m([[right(2, 400)]]).m, null);
});
test('estudado e dominado são coisas diferentes', () => {
  const base = { st: 'feita', m: 0.9, n: 5, days: 2, avail: 8 };
  assert.equal(levelOf(base), 'dominado');
  assert.equal(levelOf({ ...base, days: 1 }), 'consolidar', 'um dia só não prova retenção');
  assert.equal(levelOf({ ...base, n: 3 }), 'consolidar', 'poucas questões diferentes');
  assert.equal(levelOf({ ...base, n: 3, avail: 3 }), 'dominado', 'só existem três questões');
  assert.equal(levelOf({ ...base, m: 0.5 }), 'reforcar');
  assert.equal(levelOf({ ...base, m: null }), 'consolidar');
  assert.equal(levelOf({ ...base, st: 'lendo', m: 0.5 }), 'lendo');
  assert.equal(levelOf({ st: undefined, m: 0.9, n: 5, days: 2, avail: 8 }), 'dominado', 'provou sem ler a aula');
});
test('esquecimento: em dia não perde nada; atrasada perde aos poucos', () => {
  assert.ok(fade(7, 7) > 0.999 && fade(3, 7) === 1);
  assert.ok(fade(14, 7) > 0.88 && fade(14, 7) < 1);
  assert.ok(fade(70, 7) < 0.6);
  assert.ok(fade(30, 30) > fade(30, 3), 'intervalo longo aguenta mais');
});

test('revisão: cresce com a lembrança, encolhe com a hesitação e recomeça no esquecimento', () => {
  let s = { ...START };
  const seq = [s.iv];
  for (let i = 0; i < 5; i++) seq.push((s = nextReview(s, 0.9, s.iv)).iv);
  assert.ok(seq.every((x, i) => !i || x > seq[i - 1]) && seq.at(-1)! > 45, seq.join());
  assert.ok(nextReview({ iv: 10, ef: 2.3 }, 1, 10).iv > nextReview({ iv: 10, ef: 2.3 }, 0.72, 10).iv);
  assert.equal(nextReview({ iv: 20, ef: 2.3 }, 0.6, 20).iv, 10);
  assert.deepEqual([nextReview({ iv: 20, ef: 2.3 }, 0.3, 20).iv, nextReview({ iv: 20, ef: 2.3 }, 0.3, 20).lapse], [1, true]);
  assert.equal(nextReview({ iv: 10, ef: 2.3 }, 1, 0).iv, 10, 'repetir no mesmo dia não aumenta o intervalo');
  assert.ok(nextReview({ iv: 7, ef: 2.3 }, 0.9, 14).iv > nextReview({ iv: 7, ef: 2.3 }, 0.9, 7).iv, 'lembrar com atraso vale mais');
});
test('agenda: foge do dia cheio e reparte o atraso pelo que cabe em cada dia', () => {
  const load = (d: number) => (d === 10 ? 6 : d === 11 ? 0 : 3);
  assert.equal(spread(10, 2, load), 11);
  assert.equal(spread(10, 0, load), 10);
  assert.equal(spread(40, 5, () => 0, 30), 30, 'nunca depois do limite');
  assert.deepEqual(redistribute(7, (d) => (d === 1 ? 0 : 3)), [0, 0, 0, 2, 2, 2, 3]);
});
test('caderno de erros: sai com dois acertos certos ou três no total, um a mais se for reincidente, e chute não avança', () => {
  assert.deepEqual(errorStep({ on: false, sk: 0, miss: 1 }, false), { in: 1, sk: 0 });
  assert.equal(errorStep({ on: false, sk: 0, miss: 0 }, true, 2), null);
  assert.deepEqual(errorStep({ on: false, sk: 0, miss: 0 }, true, 0), { in: 3, sk: 1.5 }, 'acerto no chute entra para confirmar');
  assert.deepEqual(errorStep({ on: true, sk: 1, miss: 1 }, true, 0), { in: 2, sk: 1 });
  const exit = (miss: number, c?: Conf) => {
    let s: { sk: number } | null = { sk: 0 };
    for (let n = 1; n < 9; n++) if (!(s = errorStep({ on: true, sk: s.sk, miss }, true, c))) return n;
    return 9;
  };
  assert.deepEqual([exit(1, 2), exit(1, 1), exit(1), exit(3, 2), exit(3, 1)], [2, 3, 3, 3, 4]);
  assert.equal(exit(1, 0), 9);
  assert.ok(Math.abs(grade([{ ok: true, c: 2 }, { ok: true, c: 0 }, { ok: false, c: 1 }]) - 1.25 / 3) < 1e-9);
});

// ---------- plano do dia ----------
const cand = (n: number, kind: Cand['kind'], min = 10): Cand[] => Array.from({ length: n }, (_, i) => ({ id: kind + i, t: kind, min, why: '', kind }));
const IN: PlanIn = { goal: 120, done: 0, weekend: false, daysLeft: 165, cover: 0.1, studied: 10, pace: 0.5, recent: { a: 0, r: 0, t: 0, p: 0 }, reinf: [], reviews: [], errors: 0, lessons: cand(6, 'aula', 53), etapa: null, sim: 3 };
const min = (p: Partial<PlanIn>) => makePlan({ ...IN, ...p }).items.reduce((a, i) => a + i.min, 0);
test('plano: cabe no tempo do dia e mistura teoria, revisão e questões', () => {
  const p = makePlan({ ...IN, reviews: cand(3, 'revisao'), errors: 8 });
  assert.ok(p.mix.a > 0.3 && p.mix.r > 0.15 && p.mix.t > 0.15, JSON.stringify(p.mix));
  for (const goal of [30, 60, 120, 240]) for (const r of [0, 3, 20]) for (const e of [0, 10, 60]) assert.ok(min({ goal, reviews: cand(r, 'revisao'), errors: e }) <= goal * 1.2 + 5, `${goal} ${r} ${e}`);
});
test('plano: a teoria acompanha o prazo da prova, e muito erro vencido não vira treino novo', () => {
  const a = (pace: number) => makePlan({ ...IN, goal: 240, pace, reviews: cand(4, 'revisao'), errors: 20, lessons: cand(6, 'aula', 40) }).mix.a;
  assert.ok(a(0.2) < a(0.4) && a(0.4) < a(0.6));
  assert.ok(a(2) <= 0.75, 'mesmo sem tempo para tudo, sobra espaço para revisão e questões');
  assert.match(makePlan({ ...IN, pace: 0.9, short: true }).note, /mais pesam/);
  const p = makePlan({ ...IN, errors: 60 }).items;
  const q = (k: string) => p.find((i) => i.kind === k)?.n ?? 0;
  assert.ok(q('erros') >= 20 && q('treino') < q('erros'));
});
test('plano: atraso grande vem antes de aula nova, sem despejar tudo no mesmo dia', () => {
  const p = makePlan({ ...IN, reviews: cand(30, 'revisao'), errors: 60 });
  assert.ok(!p.items.some((i) => i.kind === 'aula'));
  assert.ok(p.later.reviews > 15 && p.later.errors > 40);
  assert.ok(p.mix.r >= 0.6);
});
test('plano: compensa a semana desequilibrada e muda na reta final', () => {
  const normal = makePlan({ ...IN, goal: 240, reviews: cand(2, 'revisao'), errors: 20 });
  const onlyTheory = makePlan({ ...IN, goal: 240, reviews: cand(2, 'revisao'), errors: 20, recent: { a: 600, r: 20, t: 20, p: 0 } });
  assert.ok(onlyTheory.mix.t > normal.mix.t);
  assert.match(onlyTheory.note, /teoria/);
  const last = { ...IN, daysLeft: 20, goal: 180, studied: 120, cover: 0.9, reviews: cand(6, 'revisao'), errors: 20 };
  const end = makePlan({ ...last, sim: 8 });
  assert.equal(end.phase, 'final');
  assert.equal(end.items[0].kind, 'simulado');
  assert.ok(end.mix.a < 0.15 && makePlan(last).mix.a < 0.2, 'com o edital visto, o tempo não volta para a teoria');
  const late = makePlan({ ...last, cover: 0.5 });
  assert.ok(late.mix.a > 0.15 && late.mix.a < 0.4, 'com metade do edital por ver, ainda entra aula');
  assert.equal(makePlan({ ...last, cover: 0.5, daysLeft: 5 }).mix.a, 0, 'na última semana, só revisão e questões');
  assert.equal(makePlan({ ...IN, done: 130 }).extra, true);
  assert.ok(makePlan({ ...IN, goal: 30 }).items[0].part, 'aula maior que o dia é dividida');
});

// ---------- relatórios ----------
const hit = (p: Partial<Hit>): Hit => ({ t: now, ok: 1, sec: 60, id: 'a', first: true, knew: false, s: 'tri', l: 'tri-x', b: 'fgv', o: 'autoral', n: 2, ...p });
test('relatório separa inéditas de repetidas, sorte e engano', () => {
  const [r] = report([hit({ ok: 0, c: 2 }), hit({ first: false }), hit({ first: false }), hit({ id: 'b', c: 0 })], (h) => h.s);
  assert.deepEqual([r.n, r.q, r.fn, r.fok, r.rn, r.rok, r.luck, r.sure], [4, 2, 2, 1, 2, 2, 1, 1]);
  const t = trend([...Array.from({ length: 6 }, () => hit({})), ...Array.from({ length: 6 }, (_, i) => hit({ t: now - 20 * DAY, ok: i < 3 ? 1 : 0 }))], now, 14);
  assert.equal(t.diff, 0.5);
  assert.deepEqual(calibration([{ ok: 1, c: 0 }, { ok: 0, c: 2 }, { ok: 1 }]).t, [{ ok: 1, no: 0 }, { ok: 0, no: 0 }, { ok: 0, no: 1 }]);
});
test('padrões de erro exigem repetição e apontam a aula', () => {
  const bad = (p: Partial<Hit>) => hit({ ok: 0, ...p });
  const { errors, list } = patterns([bad({ why: 'leitura', l: 'x' }), bad({ why: 'leitura', l: 'x' }), bad({ why: 'leitura', l: 'y' }), bad({ why: 'conta' }), bad({ c: 2 }), hit({})], now);
  assert.equal(errors, 5);
  assert.deepEqual(list.map((p) => p.id), ['leitura']);
  assert.equal(list[0].lessons[0], 'x');
  assert.equal(patterns([bad({ why: 'leitura', t: now - 90 * DAY })], now).errors, 0);
});
test('preparação: faixa larga sem evidência, estreita com ela, e simulados entram na conta', () => {
  const parts = [{ id: 'P', t: 'Prova', min: 50 }];
  const items = (m: number | null, e: number, n: number) => Array.from({ length: 20 }, () => ({ w: 0.05, part: 'P', m, e, n }));
  const none = readiness({ items: items(null, 0, 0), parts, sims: [] }, now);
  assert.ok(Math.abs(none.v - 0.2) < 1e-9 && none.trust === 'baixa' && none.seen === 0);
  const good = readiness({ items: items(0.8, 5, 5), parts, sims: [] }, now);
  assert.ok(good.hi - good.lo < none.hi - none.lo);
  assert.equal(good.trust, 'média');
  const sim = readiness({ items: items(0.8, 5, 5), parts, sims: [{ n: 100, score: 0.5, t: now }] }, now);
  assert.ok(sim.v < good.v && sim.v > 0.5 && sim.trust === 'alta');
});
test('análise do simulado: nota sem a sorte, inéditas e assuntos perdidos', () => {
  const a = analyse({ q: [1, 2, 3, 4].map((i) => ({ id: String(i), n: i === 1 ? 1 : 2, l: i < 3 ? 'x' : 'y' })), ans: [0, 0, 1, null], conf: [0, 2, 2, null], sec: [30, 60, 90, 10], rep: [0, 1, 0, 0] });
  assert.deepEqual([a.ok, a.wrong, a.blank, a.luck, a.sure, a.solid], [2, 1, 1, 1, 1, 0.25]);
  assert.deepEqual([a.first, a.again], [{ n: 3, ok: 1 }, { n: 1, ok: 1 }]);
  assert.deepEqual(a.lessons, [{ l: 'y', no: 2, n: 2 }]);
  const old = analyse({ q: [{ id: '1', n: 2 }], ans: [0] });
  assert.deepEqual([old.solid, old.first, old.pace], [null, null, null]);
});

// ---------- dados ----------
test('migração: registros antigos ganham os campos novos, sem perder nada, e só uma vez', () => {
  const les = { st: 'feita', step: 3, score: 0.8, due: '2027-01-01', rv: [[1, 0.9], [2, 0.4]], pos: 0.5, at: 7 };
  const u = upgrade('les:x', les);
  assert.deepEqual({ ...u, iv: 0, ef: 0, lp: 0 }, { ...les, iv: 0, ef: 0, lp: 0 });
  assert.deepEqual([u.iv, u.lp], [15, 1]);
  assert.ok(u.ef < START.ef);
  assert.equal(upgrade('les:x', u), u);
  assert.equal(upgrade('les:x', { st: 'reforco', step: 2 }).iv, 1);
  const q = { h: [[10, 0, 2, 30], [20, 1, 0, 30]], due: '2027-01-01', why: 'conta' };
  const v = upgrade('q:1', q);
  assert.deepEqual([v.f, v.n, v.h, v.why], [[10, 0], 2, q.h, 'conta']);
  assert.equal(upgrade('q:1', v), v);
  for (const [k, d] of [['les:y', { st: 'lendo', pos: 0.2 }], ['note:a', { t: 'x' }], ['sim:a', { score: 1 }], ['day:2026-12-01:x', { sec: 5 }]] as const) assert.equal(upgrade(k, d), d);
});
test('mesclagem guarda a primeira resposta e o total entre aparelhos', () => {
  const a = { at: 1, h: [[1, 0, 1, 5]], f: [1, 0], n: 1 };
  const b = { at: 2, h: [[2, 1, 0, 5, 2], [3, 1, 0, 5, 1]], f: [2, 1, 2], n: 2 };
  for (const x of [mergeDoc<any>('q:a', a, b), mergeDoc<any>('q:a', b, a)]) assert.deepEqual([x.f, x.n, x.h.length], [[1, 0], 3, 3]);
  const old = mergeDoc<any>('q:a', { at: 1, h: [[1, 0, 1, 5]] }, { at: 2, h: [[2, 1, 0, 5]] });
  assert.deepEqual([old.f, old.n], [[1, 0], 2]);
});
test('importação: sinais de erro, repetidas, banca, ano e tipo', () => {
  const a = ['um', 'dois', 'três', 'quatro', 'cinco'];
  assert.deepEqual(issues({ q: 'Um enunciado com tamanho normal de prova', a, c: 0 }), []);
  assert.equal(issues({ q: 'Observe a figura e responda ao que se pede', a: ['um', 'um', '', 'x', 'y'], c: 0 }).length, 3);
  assert.equal(print('Qual é a <b>alíquota</b>?', a), print('Qual é a alíquota ?', [...a].reverse()));
  assert.notEqual(print('Assinale a correta.', a), print('Assinale a correta.', ['x', ...a.slice(1)]));
  assert.deepEqual(guessInfo('CONCURSO PÚBLICO 2019\nSECRETARIA DA FAZENDA\nAuditor Fiscal\nFundação Carlos Chagas'), { b: 'fcc', year: 2019, fiscal: true });
  assert.equal(guessInfo('FUNDAÇÃO CESGRANRIO\nTécnico em Contabilidade').fiscal, false);
});
