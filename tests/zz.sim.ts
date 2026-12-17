// temporário: mede a fila ao longo de 60 dias, com e sem lei seca
import { mock } from 'node:test';
import { boot } from './app';
const A = await boot();
const DAY = 864e5;
const START = new Date(2027, 0, 4, 19).getTime();
let now = START;
mock.timers.enable({ apis: ['Date'], now });
const P = (o: Record<string, unknown> = {}) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
async function run(name: string, date: string, week: number[] | undefined, pOk: number, days = 60) {
  await A.store.wipe();
  localStorage.clear();
  mock.timers.setTime((now = START));
  A.store.checkDay();
  A.engine.saveSettings({ ready: true, focus: ['rfb'], dates: { rfb: date }, ...(week ? { week } : {}) } as any);
  const E = A.engine;
  const real = Math.random;
  let seed = 11;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mins: Record<string, number> = {};
  const log: string[] = [];
  const who = (i: number): [boolean, 0 | 1 | 2] => (Math.random() < pOk ? [true, i % 3 ? 2 : 1] : [Math.random() < 0.2, 0]);
  const play = (s: any) => {
    if (typeof s === 'string') return;
    s.ids.forEach((id: string, i: number) => {
      const [ok, c] = who(i);
      s.ans[i] = ok ? 0 : 1;
      s.conf[i] = c;
      s.sec[i] = 60;
      if (!A.session.isExam(s.kind)) E.answer(id, ok, s.ans[i], 60, c);
    });
    A.session.finish(s);
  };
  for (let d = 0; d < days; d++) {
    const goal = E.settings().week[new Date(now).getDay()];
    if (goal) {
      const g = E.guide();
      for (const i of g.items) {
        if (i.kind === 'nivel') continue;
        mins[i.kind] = (mins[i.kind] ?? 0) + i.min;
        E.count({ sec: i.min * 60, [({ aula: 'a', reforco: 'a', revisao: 'r', erros: 't', treino: 't', simulado: 'p', etapa: 'p', lei: 'l', letra: 'l' } as any)[i.kind]]: i.min * 60 });
        if (i.part) A.store.patch(`les:${i.id}`, { st: 'lendo', pos: Math.min(0.95, (E.lesDoc(i.id).pos ?? 0) + 0.5) });
        else if (i.kind === 'aula' || i.kind === 'reforco') play(A.session.build('aula', i.id, P()));
        else if (i.kind === 'revisao') play(A.session.build('revisao', i.id, P({ c: 0.85 })));
        else if (i.kind === 'etapa') play(A.session.build('etapa', i.id, P()));
        else if (i.kind === 'simulado') play(A.session.build('prova', 'rfb', P({ n: 30 })));
        else if (i.kind === 'lei' || i.kind === 'letra') {
          const s = await A.treino.buildLei(i.kind === 'lei' ? 'aula' : 'revisao', i.id, P({ n: i.n ?? 0 }));
          if (typeof s !== 'string') for (const x of s.steps) if (x.k === 'ler') A.lei.markRead(x.lei, [x.a]); else if (x.k === 'x') A.lei.answerTrecho(x.id, A.lei.trechoDoc(x.id), Math.random() < pOk + 0.03, x.f, 12);
        } else play(A.session.build(i.kind as any, 'x', P({ n: i.n })));
      }
    }
    now += DAY;
    mock.timers.setTime(now);
    A.store.checkDay();
    if (d % 6 === 5) log.push(`${d + 1}: rev ${E.dueReviews().filter((x) => x.late).length} err ${E.dueErrors().length} tre ${A.lei.dueTrechos().length} pend ${A.lei.pendingLei().length}`);
  }
  Math.random = real;
  const c = E.examState(E.model().exams[0]).all;
  const lm = A.lei.leiModel();
  const tot = Object.values(mins).reduce((a, b) => a + b, 0);
  console.log(`\n== ${name}: estudado ${(c.cover * 100).toFixed(0)}% dominado ${(c.dom * 100).toFixed(0)}% | letra vista ${((1 - lm.mix.novo) * 100).toFixed(0)}% firme ${(lm.mix.dominado * 100).toFixed(0)}% reforçar ${(lm.mix.reforcar * 100).toFixed(0)}%`);
  console.log(Object.entries(mins).map(([k, v]) => `${k} ${Math.round((v / tot) * 100)}%`).join('  '));
  console.log(log.join(' | '));
}
await run('padrão, prova em 30/05', '2027-05-30', undefined, 0.72);
await run('prova em 14/03, 2 h por dia', '2027-03-14', [0, 120, 120, 120, 120, 120, 180], 0.72);
await run('prova em 14/03, 4 h por dia', '2027-03-14', [0, 240, 240, 240, 240, 240, 240], 0.78);
mock.timers.reset();
await A.close();
