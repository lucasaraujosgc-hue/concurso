// O "professor": pesos do edital, domínio por aula, trilha, revisão espaçada e escolha das questões.
import { BASE_QUESTIONS, EDITAIS, LESSONS, SUBJECTS, editalById, lessonById, subjectOf } from '../content';
import type { Edital, Lesson, Question } from '../content/types';
import { addDays, diffDays, iso, today } from './dates';
import { DEVICE, get, getVersion, list, patch, put } from './store';
import { bankQuestions } from './bank';

// ---------- registros ----------
export interface Settings {
  /** concursos em foco; o primeiro é o principal */
  exams: string[];
  date: string;
  /** minutos por dia da semana, começando no domingo */
  week: number[];
  theme: 'claro' | 'sepia' | 'escuro';
  size: number;
  penWrites: boolean;
  ready?: boolean;
}
export const DEFAULTS: Settings = {
  exams: ['sefaz-ba', 'rfb', 'mun'],
  date: '2027-05-30',
  week: [0, 120, 120, 120, 120, 120, 180],
  theme: 'claro',
  size: 640,
  penWrites: true,
};
export const settings = (): Settings => ({ ...DEFAULTS, ...get('settings') });
export const saveSettings = (p: Partial<Settings>) => patch('settings', p);

/** [hora, acertou, alternativa escolhida, segundos] */
export type Attempt = [number, 0 | 1, number, number];
export interface QDoc {
  h?: Attempt[];
  /** volta neste dia (caderno de erros) */
  due?: string;
  /** acertos seguidos depois do erro */
  sk?: number;
  flag?: 0 | 1;
  why?: string;
}
export interface LesDoc {
  st?: 'lendo' | 'reforco' | 'feita';
  t0?: number;
  t1?: number;
  score?: number;
  step?: number;
  due?: string;
  rv?: [number, number][];
  /** resultado dos flashcards: [hora, 0–1] */
  cs?: [number, number];
  pos?: number;
  sec?: number;
  /** concluída por já saber */
  jump?: 1;
}
export const lesDoc = (id: string): LesDoc => get(`les:${id}`) ?? {};
export const qDoc = (id: string): QDoc => get(`q:${id}`) ?? {};

export const PASS = 0.7;
export const REVIEW_STEPS = [1, 3, 7, 15, 30, 60, 120];
const ERROR_STEPS = [1, 3, 8];
const DAY = 864e5;

// ---------- pesos ----------
/** Quanto cada aula vale em um edital (soma 1). */
export function examWeights(e: Edital): Map<string, number> {
  const w = new Map<string, number>();
  const total = e.subjects.reduce((s, d) => s + d.q * d.p, 0) || 1;
  for (const d of e.subjects) {
    const topics = d.topics.map((t) => t.l.filter((id) => lessonById.has(id))).filter((l) => l.length);
    for (const ids of topics) for (const id of ids) w.set(id, (w.get(id) ?? 0) + (d.q * d.p) / total / topics.length / ids.length);
  }
  return w;
}

export interface LessonState {
  l: Lesson;
  d: LesDoc;
  w: number;
  /** domínio 0–1; null quando ainda não há evidência */
  m: number | null;
  ev: number;
  done: boolean;
  due: string | null;
}
export interface Unit {
  n: number;
  lessons: LessonState[];
  min: number;
  done: number;
  /** melhor resultado na avaliação da etapa */
  exam: number | null;
}
export interface Model {
  v: number;
  s: Settings;
  exams: Edital[];
  by: Map<string, LessonState>;
  order: LessonState[];
  units: Unit[];
  current: LessonState | null;
  questions: Question[];
  qById: Map<string, Question>;
  byLesson: Map<string, Question[]>;
}

function mastery(l: Lesson, d: LesDoc, qs: Question[]): { m: number | null; ev: number } {
  const now = Date.now();
  let sum = 0.5;
  let w = 1;
  for (const q of qs) {
    const h = qDoc(q.id).h;
    if (!h) continue;
    for (const [t, ok] of h.slice(-6)) {
      const k = Math.pow(0.5, (now - t) / DAY / 30) * (q.n === 3 ? 1.25 : q.n === 1 ? 0.8 : 1);
      sum += k * ok;
      w += k;
    }
  }
  if (d.cs) {
    const k = 1.5 * Math.pow(0.5, (now - d.cs[0]) / DAY / 30);
    sum += k * d.cs[1];
    w += k;
  }
  const ev = w - 1;
  if (ev < 0.4) return { m: null, ev };
  let m = sum / w;
  // revisão atrasada: a memória esfria
  if (d.due && d.st === 'feita') {
    const late = diffDays(d.due, today());
    if (late > 0) m *= Math.max(0.7, 1 - (0.4 * late) / (REVIEW_STEPS[d.step ?? 0] + late + 5));
  }
  return { m, ev };
}

/** Ordem da trilha: mistura as disciplinas; o que pesa mais na prova aparece antes. */
export function trailOrder(weights: Map<string, number>): Lesson[] {
  const groups = new Map<string, Lesson[]>();
  for (const l of LESSONS) if (weights.has(l.id) || l.s === 'met') groups.set(l.s, [...(groups.get(l.s) ?? []), l]);
  const yields = [...groups].map(([s, ls]) => [s, ls.reduce((a, l) => a + (weights.get(l.id) ?? 0), 0) / ls.reduce((a, l) => a + l.m, 0)] as const);
  const rank = [...yields].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const items: { l: Lesson; pos: number }[] = [];
  for (const [s, ls] of groups) {
    const r = rank.length > 1 ? rank.indexOf(s) / (rank.length - 1) : 0;
    const gamma = 1.5 - 0.8 * r;
    const off = subjectOf(s).off;
    ls.forEach((l, i) => items.push({ l, pos: s === 'met' ? -1 + i * (i ? 1.3 : 1) : off + (1 - off) * Math.pow((i + 0.5) / ls.length, gamma) }));
  }
  items.sort((a, b) => a.pos - b.pos);
  const out = items.map((x) => x.l);
  // nunca mais de duas aulas seguidas da mesma disciplina
  for (let i = 2; i < out.length; i++) {
    if (out[i].s === out[i - 1].s && out[i].s === out[i - 2].s) {
      const j = out.findIndex((l, k) => k > i && l.s !== out[i].s);
      if (j > 0) out.splice(i, 0, ...out.splice(j, 1));
    }
  }
  return out;
}

const UNIT = 9;
let memo: Model | null = null;
export function model(): Model {
  if (memo?.v === getVersion()) return memo;
  const s = settings();
  const exams = s.exams.map((id) => editalById.get(id)).filter((e): e is Edital => !!e);
  if (!exams.length) exams.push(...EDITAIS);
  const weights = new Map<string, number>();
  exams.forEach((e, i) => {
    const share = exams.length === 1 ? 1 : i === 0 ? 0.5 : 0.5 / (exams.length - 1);
    for (const [id, w] of examWeights(e)) weights.set(id, (weights.get(id) ?? 0) + w * share);
  });
  const questions = [...BASE_QUESTIONS, ...bankQuestions()];
  const byLesson = new Map<string, Question[]>();
  for (const q of questions) if (q.l) (byLesson.get(q.l) ?? byLesson.set(q.l, []).get(q.l)!).push(q);
  const by = new Map<string, LessonState>();
  for (const l of LESSONS) {
    const d = lesDoc(l.id);
    const { m, ev } = mastery(l, d, byLesson.get(l.id) ?? []);
    by.set(l.id, { l, d, w: weights.get(l.id) ?? 0, m, ev, done: d.st === 'feita', due: d.due ?? null });
  }
  const order = trailOrder(weights).map((l) => by.get(l.id)!);
  const units: Unit[] = [];
  const passed = new Map<number, number>();
  for (const [, x] of list('sim:')) if (x.kind === 'etapa' && x.end) passed.set(x.u, Math.max(passed.get(x.u) ?? 0, x.score));
  const size = order.length / Math.max(1, Math.round(order.length / UNIT));
  for (let n = 0; n * size < order.length - 0.5; n++) {
    const lessons = order.slice(Math.round(n * size), Math.round((n + 1) * size));
    units.push({ n: n + 1, lessons, min: lessons.reduce((a, x) => a + x.l.m, 0), done: lessons.filter((x) => x.done).length, exam: passed.get(n + 1) ?? null });
  }
  memo = {
    v: getVersion(),
    s,
    exams,
    by,
    order,
    units,
    current: order.find((x) => !x.d.st || x.d.st === 'lendo') ?? null,
    questions,
    qById: new Map(questions.map((q) => [q.id, q])),
    byLesson,
  };
  return memo;
}

/** Concursos em foco primeiro, depois os demais. */
export const examList = (m = model()) => [...m.exams, ...EDITAIS.filter((e) => !m.exams.includes(e))];

// ---------- registro do estudo ----------
export type DayField = 'sec' | 'q' | 'ok' | 'les' | 'rev' | 'card';
export function count(p: Partial<Record<DayField, number>>) {
  const k = `day:${today()}:${DEVICE}`;
  const d = get(k) ?? {};
  const next = { ...d };
  for (const [f, n] of Object.entries(p)) next[f] = (next[f] ?? 0) + n!;
  put(k, next);
}
export type Day = Record<DayField, number>;
export function days(): Map<string, Day> {
  const out = new Map<string, Day>();
  for (const [k, d] of list('day:')) {
    const date = k.split(':')[1];
    const t = out.get(date) ?? { sec: 0, q: 0, ok: 0, les: 0, rev: 0, card: 0 };
    for (const f of Object.keys(t) as DayField[]) t[f] += d[f] ?? 0;
    out.set(date, t);
  }
  return out;
}
const counts = (d?: Day) => !!d && (d.sec >= 600 || d.q >= 10 || d.les > 0 || d.rev > 0);
export function streak(ds = days()) {
  let d = today();
  let n = 0;
  if (!counts(ds.get(d))) d = addDays(d, -1);
  while (counts(ds.get(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Não agenda revisão para depois da prova. */
function clampDue(d: string) {
  const lim = addDays(settings().date, -5);
  return d > lim && lim > today() ? lim : d;
}

export function answer(id: string, ok: boolean, choice: number, sec: number) {
  const d = qDoc(id);
  const h = [...(d.h ?? []), [Date.now(), ok ? 1 : 0, choice, Math.min(900, Math.round(sec))] as Attempt].slice(-12);
  const next: QDoc = { ...d, h };
  if (!ok) {
    next.sk = 0;
    next.due = addDays(today(), 1);
  } else if (d.due) {
    const sk = (d.sk ?? 0) + 1;
    next.sk = sk;
    if (sk >= ERROR_STEPS.length) {
      delete next.due;
      delete next.sk;
    } else next.due = clampDue(addDays(today(), ERROR_STEPS[sk]));
  }
  put(`q:${id}`, next);
  count({ q: 1, ok: ok ? 1 : 0 });
}

export function finishLesson(id: string, score: number) {
  const d = lesDoc(id);
  const first = d.st !== 'feita';
  const pass = score >= PASS;
  put(`les:${id}`, { ...d, st: pass ? 'feita' : 'reforco', t0: d.t0 ?? Date.now(), t1: Date.now(), score, step: 0, due: addDays(today(), 1), jump: undefined });
  if (first) count({ les: 1 });
}
/** Já sei: conta como feita e entra na revisão mais adiante. */
export function skipLesson(id: string) {
  put(`les:${id}`, { ...lesDoc(id), st: 'feita', t1: Date.now(), step: 2, due: addDays(today(), 7), jump: 1 });
}
export function reopenLesson(id: string) {
  const { st, due, step, jump, ...d } = lesDoc(id);
  put(`les:${id}`, { ...d, st: 'lendo' });
}
export function finishReview(id: string, score: number, cards: number | null) {
  const d = lesDoc(id);
  let step = d.step ?? 0;
  if (score >= 0.85) step += step >= 2 && score >= 0.95 ? 2 : 1;
  else if (score >= PASS) step += 1;
  else if (score < 0.5) step -= 2;
  step = Math.max(0, Math.min(REVIEW_STEPS.length - 1, step));
  put(`les:${id}`, {
    ...d,
    st: score >= 0.5 ? 'feita' : 'reforco',
    step,
    due: clampDue(addDays(today(), REVIEW_STEPS[step])),
    rv: [...(d.rv ?? []), [Date.now(), score]].slice(-20),
    ...(cards === null ? {} : { cs: [Date.now(), cards] }),
  });
  count({ rev: 1 });
}

// ---------- o que fazer agora ----------
export const dueReviews = (m = model()) =>
  m.order.filter((x) => x.due && x.due <= today() && x.d.st === 'feita').sort((a, b) => b.w * (1 - (b.m ?? 0.5)) - a.w * (1 - (a.m ?? 0.5)) || (a.due! < b.due! ? -1 : 1));
export const reinforcements = (m = model()) => m.order.filter((x) => x.d.st === 'reforco');
export const dueErrors = (m = model()) =>
  list<QDoc>('q:')
    .filter(([k, d]) => d.due && d.due <= today() && m.qById.has(k.slice(2)))
    .sort((a, b) => (a[1].due! < b[1].due! ? -1 : 1))
    .map(([k]) => k.slice(2));
export const openErrors = (m = model()) => list<QDoc>('q:').filter(([k, d]) => d.due && m.qById.has(k.slice(2)));
/** Aulas com evidência de dificuldade, do maior para o menor ganho possível na prova. */
export const weakLessons = (m = model()) =>
  [...m.by.values()].filter((x) => x.m !== null && x.ev >= 1.5 && x.m < PASS).sort((a, b) => (b.w + 0.002) * (1 - b.m!) - (a.w + 0.002) * (1 - a.m!));

const rnd = (n: number) => Math.random() * n;
/** As questões do Exame da OAB são da FGV: contam como a banca do concurso quando ela é a FGV. */
const sameBoard = (b: string, fav?: string) => b === fav || (fav === 'fgv' && b === 'oab');
/** Escolhe n questões: pesa o edital, a dificuldade sua, o tempo sem ver e a banca do concurso principal. */
export function pick(n: number, opt: { lessons?: string[]; studied?: boolean; banca?: string; unseen?: boolean; avoid?: Set<string>; filter?: (q: Question) => boolean } = {}, m = model()): string[] {
  const now = Date.now();
  const only = opt.lessons && new Set(opt.lessons);
  const fav = m.exams[0]?.banca;
  const pool = m.questions
    .filter((q) => !(only && !only.has(q.l ?? '')) && !(opt.banca && q.b !== opt.banca) && !opt.avoid?.has(q.id) && (!opt.filter || opt.filter(q)))
    .map((q) => {
      const st = q.l ? m.by.get(q.l) : undefined;
      const h = qDoc(q.id).h;
      const last = h?.at(-1);
      const age = last ? (now - last[0]) / DAY : Infinity;
      const fresh = !last ? 1 : age < 2 ? 0.05 : last[1] ? (age < 14 ? 0.2 : age < 45 ? 0.5 : 0.8) : age < 5 ? 0.35 : 0.95;
      const need = ((st?.w ?? 0) + 0.003) * (1.15 - (st?.m ?? 0.45));
      return { q, st, u: need * fresh * (sameBoard(q.b, fav) ? 1.25 : 1) * (0.75 + rnd(0.5)), seen: !!last };
    })
    .filter((x) => !(opt.studied && !x.st?.d.st) && !(opt.unseen && x.seen));
  const out: string[] = [];
  const used = new Map<string, number>();
  while (out.length < n && pool.length) {
    let best = 0;
    let bu = -1;
    for (let i = 0; i < pool.length; i++) {
      const u = pool[i].u * Math.pow(0.55, used.get(pool[i].q.l ?? pool[i].q.s ?? '') ?? 0);
      if (u > bu) {
        bu = u;
        best = i;
      }
    }
    const [x] = pool.splice(best, 1);
    used.set(x.q.l ?? x.q.s ?? '', (used.get(x.q.l ?? x.q.s ?? '') ?? 0) + 1);
    out.push(x.q.id);
  }
  return out;
}

/** Questões para fechar ou revisar uma aula: erradas antes, depois as inéditas. */
export function lessonQuestions(id: string, n: number, m = model()) {
  const now = Date.now();
  const fav = m.exams[0]?.banca;
  return (m.byLesson.get(id) ?? [])
    .map((q) => {
      const last = qDoc(q.id).h?.at(-1);
      const age = last ? Math.min(90, (now - last[0]) / DAY) : 0;
      return { id: q.id, u: (!last ? 50 : last[1] ? age * 0.5 : 60) + (sameBoard(q.b, fav) ? 6 : 0) + (q.src ? 0 : 8) + rnd(6) };
    })
    .sort((a, b) => b.u - a.u)
    .slice(0, n)
    .map((x) => x.id);
}

/** Monta uma prova no formato do edital. `scale` reduz o número de questões na mesma proporção. */
export function buildExam(e: Edital, scale: number, studied: boolean, m = model()) {
  const ids: string[] = [];
  const secs: { t: string; part: string; n: number; p: number; miss: number }[] = [];
  const used = new Set<string>();
  for (const d of e.subjects) {
    if (!d.q) continue;
    const want = Math.max(1, Math.round(d.q * scale));
    const lessons = [...new Set(d.topics.flatMap((t) => t.l))];
    const got = pick(want, { lessons, studied, avoid: used }, m);
    got.forEach((id) => used.add(id));
    ids.push(...got);
    secs.push({ t: d.t, part: d.part, n: got.length, p: d.p, miss: want - got.length });
  }
  return { ids, secs };
}

// ---------- plano do dia e previsão ----------
export interface GuideItem {
  kind: 'reforco' | 'revisao' | 'erros' | 'aula' | 'treino' | 'simulado' | 'etapa' | 'nivel';
  t: string;
  sub: string;
  min: number;
  href: string;
  s?: string;
}
export function guide(m = model()): { items: GuideItem[]; goal: number; done: number } {
  const goal = m.s.week[new Date().getDay()] || 0;
  const done = Math.round((days().get(today())?.sec ?? 0) / 60);
  const items: GuideItem[] = [];
  let left = Math.max(goal - done, goal ? 25 : 0);
  const add = (i: GuideItem) => {
    items.push(i);
    left -= i.min;
  };
  for (const x of reinforcements(m).slice(0, 2))
    if (x.due! <= today()) add({ kind: 'reforco', t: x.l.t, sub: 'Reforço: releia os pontos que você errou e refaça as questões', min: 20, href: `/aula/${x.l.id}`, s: x.l.s });
  const rev = dueReviews(m);
  const cap = Math.max(2, Math.round((goal * 0.4) / 10));
  for (const x of rev.slice(0, cap)) add({ kind: 'revisao', t: x.l.t, sub: 'Revisão: flashcards e questões', min: 10, href: `/revisar/${x.l.id}`, s: x.l.s });
  const er = dueErrors(m).length;
  if (er) add({ kind: 'erros', t: `Caderno de erros: ${er} ${er === 1 ? 'questão' : 'questões'}`, sub: 'Cada questão errada volta até você acertar três vezes seguidas', min: Math.min(25, Math.ceil(er * 1.5)), href: '/sessao/erros' });
  const studied = m.order.filter((x) => x.d.st).length;
  const pend = m.units.find((u) => u.done === u.lessons.length && u.exam === null);
  if (pend) add({ kind: 'etapa', t: `Avaliação da etapa ${pend.n}`, sub: '20 questões sobre as aulas desta etapa', min: 35, href: `/sessao/etapa/${pend.n}` });
  const todo = m.order.filter((x) => !x.d.st || x.d.st === 'lendo');
  let k = 0;
  while (todo[k] && (k === 0 || left >= todo[k].l.m * 0.6) && k < 4) {
    const x = todo[k++];
    add({ kind: 'aula', t: x.l.t, sub: x.d.st === 'lendo' ? 'Continuar a aula' : 'Aula nova', min: x.l.m + 8, href: `/aula/${x.l.id}`, s: x.l.s });
  }
  if (!studied && !list('sim:').length) items.push({ kind: 'nivel', t: 'Teste de nivelamento', sub: 'Opcional: mostra o que você já sabe e calibra a trilha', min: 45, href: '/sessao/nivel' });
  const lastSim = list('sim:').reduce((a, [, x]) => (x.kind === 'prova' && x.end ? Math.max(a, x.end) : a), 0);
  if (studied >= 12 && Date.now() - lastSim > 7 * DAY && [0, 6].includes(new Date().getDay())) add({ kind: 'simulado', t: 'Simulado da semana', sub: 'Uma vez por semana, no formato da prova', min: 75, href: '/simulados' });
  else if (studied >= 2 && left > 12) add({ kind: 'treino', t: 'Treino inteligente', sub: 'Questões dos assuntos em que você mais perde pontos', min: 20, href: '/sessao/treino' });
  return { items, goal, done };
}

export function forecast(m = model()) {
  const rest = m.order.filter((x) => !x.done).reduce((a, x) => a + x.l.m + 35, 0);
  const total = m.order.reduce((a, x) => a + x.l.m + 35, 0);
  const perDay = m.s.week.reduce((a, b) => a + b, 0) / 7;
  const daysLeft = diffDays(today(), m.s.date);
  const need = daysLeft > 21 ? rest / (daysLeft - 21) : rest;
  const end = perDay > 0 ? addDays(today(), Math.ceil(rest / perDay)) : null;
  return { rest, total, perDay, daysLeft, need: need * 7, end, slack: end ? diffDays(end, m.s.date) : null };
}

/** Nota projetada: domínio onde há evidência, chute (20%) no que ainda não foi visto. */
export function projection(e: Edital, m = model()) {
  const parts = e.parts.map((p) => ({ ...p, pts: 0, max: 0 }));
  const subjects = e.subjects.map((d) => {
    const topics = d.topics.map((t) => t.l.map((id) => m.by.get(id)).filter((x): x is LessonState => !!x));
    const val = topics.length ? topics.reduce((a, ls) => a + (ls.length ? ls.reduce((s, x) => s + (x.m === null ? 0.2 : x.m), 0) / ls.length : 0.2), 0) / topics.length : 0.2;
    const all = [...new Set(topics.flat())];
    const pts = d.q * d.p * val;
    const part = parts.find((p) => p.id === d.part)!;
    part.pts += pts;
    part.max += d.q * d.p;
    return { d, val, pts, max: d.q * d.p, done: all.filter((x) => x.done).length, total: all.length };
  });
  return { parts, subjects };
}

export const weekKey = (t: number) => {
  const d = new Date(t);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};
export const SUBJECT_IDS = Object.keys(SUBJECTS);
