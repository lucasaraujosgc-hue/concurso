// O "professor": junta o material, os editais e as suas respostas e diz em que pé você está
// e o que fazer agora. As contas ficam em learn.ts, plan.ts e report.ts.
import { BASE_QUESTIONS, EDITAIS, LESSONS, editalById, lessonById, subjectOf } from '../content';
import { baseId, made } from '../content/geradas';
import { hash } from '../content/parse';
import { legacyTopics } from './legado';
export { legacyTopics as legacyTopicsForTest };
import type { Edital, EditalSubject, Lesson, Question } from '../content/types';
import { bankQuestions } from './bank';
import { addDays, diffDays, iso, parse, today } from './dates';
import { DAY, PASS, START, WEAK, errorStep, evidence, fade, levelOf, nextReview, redistribute, slackOf, spread, type Attempt, type Conf, type Level } from './learn';
import { firstOf } from './migrate';
import { makePlan, type Act, type Cand, type Plan, type PlanIn, type PlanItem } from './plan';
import { lastDays, nextDisc } from './discursiva';
import { GUESS, chance, readiness, type Hit, type Ready } from './report';
import { leiPlan } from './lei';
import { DEVICE, get, getVersion, list, patch, put } from './store';

export { PASS } from './learn';
export type { Conf, Level } from './learn';

// ---------- registros ----------
export interface Settings {
  /** editais em foco: o primeiro manda no plano; os demais, se houver, somam */
  focus: string[];
  /** data da prova que você informou para cada edital */
  dates?: Record<string, string>;
  /** data única das versões anteriores: vale para o edital que não tem data própria */
  date: string;
  /** minutos por dia da semana, começando no domingo */
  week: number[];
  theme: 'claro' | 'sepia' | 'escuro';
  size: number;
  penWrites: boolean;
  ready?: boolean;
  /**
   * Começo da contagem: metas, dias cumpridos, sequência e atrasos só contam a partir deste dia. O que foi
   * estudado antes continua valendo; só deixa de pesar como falta ou como atraso.
   */
  start?: string;
}
export const DEFAULTS: Settings = {
  focus: ['rfb'],
  date: '2027-05-30',
  week: [0, 120, 120, 120, 120, 120, 180],
  theme: 'claro',
  size: 640,
  penWrites: true,
  // os dias de teste do app, antes do estudo de verdade, não contam como falta
  start: '2026-12-22',
};
/** Edital que aparece no app: os ocultos ficam guardados, mas fora do foco e das listas. */
export const visible = (e?: Edital) => !!e && e.oculto !== 'sim';
export function settings(): Settings {
  const s: Settings = { ...DEFAULTS, ...get('settings') };
  const focus = s.focus.filter((id) => visible(editalById.get(id)));
  return { ...s, focus: focus.length ? focus : [(EDITAIS.find((e) => DEFAULTS.focus.includes(e.id) && visible(e)) ?? EDITAIS.find(visible) ?? EDITAIS[0]).id] };
}
/** Como a data da prova foi definida: por você, pelo edital publicado ou por estimativa. */
export const dateKind = (id: string, s = settings()): 'sua' | 'edital' | 'estimada' => (s.dates?.[id] ? 'sua' : editalById.get(id)?.marcada === 'sim' ? 'edital' : 'estimada');
export const saveSettings = (p: Partial<Settings>) => patch('settings', p);
/** Minutos previstos para o dia: zero nas folgas da agenda e antes do começo da contagem. */
export const goalOn = (d: string, s = settings()) => (s.start && d < s.start ? 0 : s.week[parse(d).getDay()] || 0);
/** Data da prova de um edital: a sua, a estimada no próprio edital ou a das versões anteriores. Sem edital, a do principal. */
export function examDate(id?: string, s = settings()): string {
  const k = id ?? s.focus[0];
  return s.dates?.[k] ?? editalById.get(k)?.prova ?? s.date;
}
export const saveDate = (id: string, date: string) => saveSettings({ dates: { ...settings().dates, [id]: date } });

export interface QDoc {
  h?: Attempt[];
  /** primeira resposta [hora, acertou, confiança] e total: `h` guarda só as 12 últimas */
  f?: [number, 0 | 1, Conf?];
  n?: number;
  /** volta neste dia (caderno de erros) */
  due?: string;
  /** acertos seguidos depois do erro */
  sk?: number;
  flag?: 0 | 1;
  /** motivo do último erro */
  why?: string;
  /** problema apontado por você: a questão sai do banco até ser resolvido */
  bad?: string;
}
export interface LesDoc {
  st?: 'lendo' | 'reforco' | 'feita';
  t0?: number;
  t1?: number;
  score?: number;
  /** revisão: intervalo atual em dias, facilidade e quantas vezes esqueceu */
  iv?: number;
  ef?: number;
  lp?: number;
  due?: string;
  rv?: [number, number][];
  /** resultado dos flashcards: [hora, 0–1] */
  cs?: [number, number];
  pos?: number;
  sec?: number;
  /** concluída por já saber */
  jump?: 1;
  at?: number;
}
export const lesDoc = (id: string): LesDoc => get(`les:${id}`) ?? {};
export const qDoc = (id: string): QDoc => get(`q:${baseId(id)}`) ?? {};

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
  /** peso nos editais em foco e só no principal; zero = fora do foco */
  w: number;
  w1: number;
  /** domínio estimado hoje, 0–1; null quando ainda não há evidência */
  m: number | null;
  /** peso da evidência, questões diferentes respondidas, dias diferentes e questões disponíveis */
  ev: number;
  n: number;
  days: number;
  avail: number;
  /** quanto do aprendido resta (1 = revisão em dia) */
  ret: number;
  lvl: Level;
  /** teoria estudada (carimbada ou em reforço) */
  studied: boolean;
  /** aula carimbada */
  done: boolean;
  due: string | null;
  /** dias desde o vencimento da revisão, e só os que já comprometem a memória (um intervalo longo tolera alguns) */
  over: number;
  late: number;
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
  /** editais em foco */
  exams: Edital[];
  /** data da prova do principal */
  date: string;
  /** a questão é de assunto que cai em algum edital em foco */
  has: (q?: Question) => boolean;
  by: Map<string, LessonState>;
  order: LessonState[];
  units: Unit[];
  current: LessonState | null;
  /** aulas de assuntos que você marcou no edital como estudados por fora */
  outside: Set<string>;
  /** questões em uso, sem as que você marcou com problema */
  questions: Question[];
  qById: Map<string, Question>;
  byLesson: Map<string, Question[]>;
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

/** Questões por código. O de um exercício com números sorteados traz a semente depois do til: a conta é refeita na hora. */
class Book extends Map<string, Question> {
  private done = new Map<string, Question | undefined>();
  get(id: string) {
    if (!id.includes('~') || super.has(id)) return super.get(id);
    if (!this.done.has(id)) this.done.set(id, made(id));
    return this.done.get(id);
  }
  has(id: string) {
    return super.has(id) || super.has(baseId(id));
  }
}

const UNIT = 9;
let memo: Model | null = null;
export function model(): Model {
  if (memo?.v === getVersion()) return memo;
  const s = settings();
  const exams = s.focus.map((id) => editalById.get(id)!);
  const weights = new Map<string, number>();
  const main = examWeights(exams[0]);
  exams.forEach((e, i) => {
    const share = exams.length === 1 ? 1 : i === 0 ? 0.5 : 0.5 / (exams.length - 1);
    for (const [id, w] of i ? examWeights(e) : main) weights.set(id, (weights.get(id) ?? 0) + w * share);
  });
  const all = [...BASE_QUESTIONS, ...bankQuestions()];
  const questions = all.filter((q) => !qDoc(q.id).bad);
  const byLesson = new Map<string, Question[]>();
  for (const q of questions) if (q.l) (byLesson.get(q.l) ?? byLesson.set(q.l, []).get(q.l)!).push(q);
  const by = new Map<string, LessonState>();
  const now = Date.now();
  const t = today();
  for (const l of LESSONS) {
    const d = lesDoc(l.id);
    const qs = byLesson.get(l.id) ?? [];
    const e = evidence(
      qs.flatMap((q) => {
        const h = qDoc(q.id).h;
        return h?.length ? [{ n: q.n, h }] : [];
      }),
      d.cs,
      now,
    );
    const last = d.rv?.at(-1)?.[0] ?? d.t1;
    const ret = d.st === 'feita' && last ? fade((now - last) / DAY, d.iv ?? 1) : 1;
    const m = e.m === null ? null : e.m * ret;
    const x = { st: d.st, m, n: e.n, days: e.days, avail: qs.length };
    const lvl = levelOf(x);
    // o atraso conta a partir do começo da contagem: revisão vencida antes dele vale como vencida no primeiro dia
    const over = d.due && d.st === 'feita' ? Math.max(0, diffDays(s.start && d.due < s.start ? s.start : d.due, t)) : 0;
    by.set(l.id, {
      l,
      d,
      w: weights.get(l.id) ?? 0,
      w1: main.get(l.id) ?? 0,
      m,
      ev: e.e,
      n: e.n,
      days: e.days,
      avail: qs.length,
      ret,
      lvl,
      studied: d.st === 'feita' || d.st === 'reforco' || lvl === 'dominado',
      done: d.st === 'feita',
      due: d.due ?? null,
      over,
      late: over > Math.floor((d.iv ?? 1) * 0.15) ? over : 0,
    });
  }
  const outside = new Set<string>();
  if (list('top:').some(([, x]) => x.ok)) {
    for (const e of EDITAIS) for (const d of e.subjects) for (const x of d.topics) if (get(topicKey(e.id, d.t, x.t))?.ok) x.l.forEach((id) => outside.add(id));
    for (const [k, ids] of legacyTopics()) if (get(k)?.ok) ids.forEach((id) => outside.add(id));
  }
  const order = trailOrder(weights).map((l) => by.get(l.id)!);
  const units: Unit[] = [];
  const qById: Map<string, Question> = new Book(all.map((q) => [q.id, q]));
  // a avaliação vale para a etapa que tem as mesmas aulas, ainda que a trilha mude com o foco
  const tests = list('sim:').flatMap(([, x]) => (x.kind === 'etapa' && x.end ? [{ score: x.score as number, ls: new Set((x.ids as string[]).map((id) => qById.get(id)?.l)) }] : []));
  const size = order.length / Math.max(1, Math.round(order.length / UNIT));
  for (let n = 0; n * size < order.length - 0.5; n++) {
    const lessons = order.slice(Math.round(n * size), Math.round((n + 1) * size));
    const marks = tests.filter((x) => lessons.filter((y) => x.ls.has(y.l.id)).length >= lessons.length * 0.6).map((x) => x.score);
    units.push({ n: n + 1, lessons, min: lessons.reduce((a, x) => a + x.l.m, 0), done: lessons.filter((x) => x.done).length, exam: marks.length ? Math.max(...marks) : null });
  }
  const inTrail = new Set(order.map((x) => x.l.id));
  const inFocus = new Set(order.map((x) => x.l.s));
  memo = {
    v: getVersion(),
    s,
    exams,
    date: examDate(undefined, s),
    has: (q) => !q || (q.l ? inTrail.has(q.l) : !q.s || inFocus.has(q.s)),
    by,
    order,
    units,
    current: order.find((x) => !x.d.st || x.d.st === 'lendo') ?? null,
    outside,
    questions,
    qById,
    byLesson,
  };
  return memo;
}

const size = (e: Edital) => e.subjects.reduce((a, d) => a + d.q, 0);
/** Todos os editais, da prova mais próxima para a mais distante. */
export const examsByDate = (s = settings()) => EDITAIS.filter(visible).sort((a, b) => examDate(a.id, s).localeCompare(examDate(b.id, s)) || size(b) - size(a));
/** Editais em foco primeiro; depois os demais. */
export const examList = (m = model()) => [...m.exams, ...examsByDate(m.s).filter((e) => !m.exams.includes(e))];
/** Outros editais que cobram estas aulas (todas ou a maior parte): o progresso nelas conta para eles também. */
export const alsoIn = (ids: string[], not?: Edital) => {
  const own = [...new Set(ids)];
  return own.length ? examsByDate().filter((e) => e !== not && own.filter((id) => examWeights(e).has(id)).length >= own.length / 2) : [];
};
/** Quanto de um edital a trilha de outros cobre, em fração dos pontos: é o que já se estuda para os dois. */
export function shared(of: Edital, by: Edital[]): number {
  const have = new Set(by.flatMap((e) => [...examWeights(e).keys()]));
  let sum = 0;
  for (const [id, w] of examWeights(of)) if (have.has(id)) sum += w;
  return sum;
}
/** Disciplina de uma questão, mesmo sem aula ligada. */
export const subjOf = (q?: Question) => (q ? (q.l ? lessonById.get(q.l)?.s : undefined) ?? q.s : undefined);

// ---------- edital: estudado × dominado ----------
export type Mix = Record<Level, number>;
const zero = (): Mix => ({ novo: 0, lendo: 0, reforcar: 0, consolidar: 0, dominado: 0 });
export interface Cover {
  /** fração dos pontos em cada situação (soma 1) */
  mix: Mix;
  /** estudado: reforçar + consolidar + dominado */
  cover: number;
  dom: number;
  /** domínio médio do que já tem evidência */
  m: number | null;
}
export interface SubjectState {
  d: EditalSubject;
  /** fração dos pontos da prova inteira */
  share: number;
  c: Cover;
  topics: { t: string; l: LessonState[]; key: string; manual: boolean; share: number; lvl: Level }[];
  /** pontos esperados hoje e pontos possíveis */
  pts: number;
  max: number;
}
export interface ExamState {
  e: Edital;
  all: Cover;
  subjects: SubjectState[];
}
export const topicKey = (e: string, s: string, t: string) => `top:${e}:${hash(s + t)}`;
/** Marca (ou desmarca) um item como estudado por fora. Desmarcar vale para todo edital em que as mesmas aulas aparecem. */
export function markTopic(e: string, d: EditalSubject, t: EditalSubject['topics'][number], on: boolean) {
  put(topicKey(e, d.t, t.t), { ok: on ? 1 : 0 });
  if (on || !t.l.length) return;
  for (const x of EDITAIS)
    for (const y of x.subjects)
      for (const z of y.topics) {
        const key = topicKey(x.id, y.t, z.t);
        if (get(key)?.ok && z.l.some((id) => t.l.includes(id))) put(key, { ok: 0 });
      }
  for (const [k, ids] of legacyTopics()) if (get(k)?.ok && ids.some((id) => t.l.includes(id))) put(k, { ok: 0 });
}
const ORDER: Level[] = ['novo', 'lendo', 'reforcar', 'consolidar', 'dominado'];
const closeCover = (mix: Mix, sm: number, sw: number): Cover => ({ mix, cover: mix.reforcar + mix.consolidar + mix.dominado, dom: mix.dominado, m: sw ? sm / sw : null });

let xmemo: { v: number; m: Map<string, ExamState> } | null = null;
export function examState(e: Edital, m = model()): ExamState {
  if (xmemo?.v !== m.v) xmemo = { v: m.v, m: new Map() };
  const hit = xmemo.m.get(e.id);
  if (hit) return hit;
  const total = e.subjects.reduce((a, d) => a + d.q * d.p, 0) || 1;
  const all = zero();
  let am = 0;
  let aw = 0;
  const subjects = e.subjects.map((d): SubjectState => {
    const share = (d.q * d.p) / total;
    const mix = zero();
    let sm = 0;
    let sw = 0;
    let exp = 0;
    const live = d.topics.filter((t) => t.l.some((id) => m.by.has(id))).length || 1;
    const topics = d.topics.map((t) => {
      const ls = t.l.map((id) => m.by.get(id)).filter((x): x is LessonState => !!x);
      const key = topicKey(e.id, d.t, t.t);
      const manual = !!get(key)?.ok || (ls.length > 0 && ls.every((x) => m.outside.has(x.l.id)));
      let low: Level = ls.length ? 'dominado' : manual ? 'consolidar' : 'novo';
      for (const x of ls) {
        const w = 1 / live / ls.length;
        // marcado à mão como estudado por fora, neste edital ou em outro: conta como estudado, sem provar domínio
        const lvl = (manual || m.outside.has(x.l.id)) && (x.lvl === 'novo' || x.lvl === 'lendo') ? 'consolidar' : x.lvl;
        mix[lvl] += w;
        exp += w * chance(x.m);
        if (x.m !== null) {
          sm += w * x.m;
          sw += w;
        }
        if (ORDER.indexOf(lvl) < ORDER.indexOf(low)) low = lvl;
      }
      return { t: t.t, l: ls, key, manual, share: share / live, lvl: low };
    });
    for (const k of ORDER) all[k] += mix[k] * share;
    am += sm * share;
    aw += sw * share;
    const max = d.q * d.p;
    return { d, share, c: closeCover(mix, sm, sw), topics, pts: max * Math.max(GUESS, exp), max };
  });
  const out = { e, all: closeCover(all, am, aw), subjects };
  xmemo.m.set(e.id, out);
  return out;
}

export interface SimRef {
  id: string;
  kind: string;
  t: string;
  e?: string;
  end: number;
  score: number;
  n: number;
}
/** Provas feitas, da mais antiga para a mais nova. */
export const sims = (kinds = ['prova']): SimRef[] =>
  list('sim:')
    .filter(([, x]) => kinds.includes(x.kind) && x.end)
    .map(([k, x]) => ({ id: k.slice(4), kind: x.kind, t: x.t, e: x.e, end: x.end, score: x.score, n: x.ids?.length ?? 0, so: x.so }))
    .sort((a, b) => a.end - b.end);

/** Indicador de preparação para um concurso. */
export function ready(e: Edital, m = model()): Ready {
  const st = examState(e, m);
  const now = Date.now();
  return readiness(
    {
      items: st.subjects.flatMap((s) => s.topics.flatMap((t) => t.l.map((x) => ({ w: t.share / t.l.length, part: s.d.part, m: x.m, e: x.ev, n: x.n })))),
      parts: e.parts,
      // simulado "só do que já estudei" não mede a prova inteira
      sims: sims()
        .filter((x) => x.e === e.id && !(x as any).so && now - x.end < 60 * DAY)
        .map((x) => ({ n: x.n, score: x.score, t: x.end })),
    },
    now,
  );
}

// ---------- registro do estudo ----------
/** `lq` e `lok`: trechos de lei respondidos e certos */
export type DayField = 'sec' | 'q' | 'ok' | 'les' | 'rev' | 'card' | 'lq' | 'lok' | Act;
export type Day = Record<DayField, number> & {
  /** segundos por disciplina */
  s: Record<string, number>;
};
const emptyDay = (): Day => ({ sec: 0, q: 0, ok: 0, les: 0, rev: 0, card: 0, lq: 0, lok: 0, a: 0, r: 0, t: 0, p: 0, l: 0, s: {} });
export function count(p: Partial<Record<DayField, number>>, subjects?: Map<string, number>) {
  const k = `day:${today()}:${DEVICE}`;
  const d = get(k) ?? {};
  const next = { ...d };
  for (const [f, n] of Object.entries(p)) next[f] = (next[f] ?? 0) + n!;
  if (subjects?.size) {
    next.s = { ...d.s };
    for (const [s, n] of subjects) next.s[s] = (next.s[s] ?? 0) + Math.round(n);
  }
  put(k, next);
}
export function addDay(t: Day, d: Partial<Day>) {
  for (const f of Object.keys(t) as (keyof Day)[]) {
    if (f === 's') for (const [k, n] of Object.entries(d.s ?? {})) t.s[k] = (t.s[k] ?? 0) + n;
    else t[f] += d[f] ?? 0;
  }
  return t;
}
let dmemo: { v: number; d: Map<string, Day> } | null = null;
export function days(): Map<string, Day> {
  if (dmemo?.v === getVersion()) return dmemo.d;
  const out = new Map<string, Day>();
  for (const [k, d] of list('day:')) {
    const date = k.split(':')[1];
    out.set(date, addDay(out.get(date) ?? emptyDay(), d));
  }
  dmemo = { v: getVersion(), d: out };
  return out;
}
/** Soma dos dias de `from` até `to`, inclusive. */
export function sumDays(from: string, to: string, ds = days()): Day {
  const t = emptyDay();
  for (const [d, x] of ds) if (d >= from && d <= to) addDay(t, x);
  return t;
}
const counts = (d?: Day) => !!d && (d.sec >= 600 || d.q >= 10 || d.lq >= 15 || d.les > 0 || d.rev > 0);
/** Dias seguidos de estudo. Dia de folga na sua agenda não quebra a sequência; a conta não passa do começo da contagem. */
export function streak(ds = days(), week = settings().week, from = settings().start ?? '') {
  const busy = week.some(Boolean);
  let d = today();
  let n = 0;
  if (!counts(ds.get(d))) d = addDays(d, -1);
  for (let i = 0; i < 400 && d >= from; i++) {
    if (counts(ds.get(d))) n++;
    else if (!busy || week[parse(d).getDay()]) break;
    d = addDays(d, -1);
  }
  return n;
}
export const weekKey = (t: number) => {
  const d = new Date(t);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};

export interface Routine {
  day: { goal: number; done: number };
  week: { goal: number; done: number; due: number };
  last: { goal: number; done: number };
  month: number;
  streak: number;
  /** dos dias de estudo da agenda nas últimas quatro semanas, quantos foram cumpridos */
  kept: number;
  planned: number;
  /** dias sem estudar */
  idle: number | null;
}
export function routine(m = model(), ds = days()): Routine {
  const t = today();
  const wk = m.s.week;
  // antes do começo da contagem não há meta, minuto que conte nem dia perdido
  const from = m.s.start ?? '';
  const goalOf = (d: string) => goalOn(d, m.s);
  const mon = weekKey(Date.now());
  const min = (a: string, b: string) => Math.round(sumDays(a < from ? from : a, b, ds).sec / 60);
  const first = [...ds.keys()].sort()[0];
  const firstDay = first && first < from ? from : first;
  let kept = 0;
  let planned = 0;
  for (let i = 27; i >= 0; i--) {
    const d = addDays(t, -i);
    if (!firstDay || d < firstDay || !goalOf(d) || (d === t && !counts(ds.get(d)))) continue;
    planned++;
    if (counts(ds.get(d))) kept++;
  }
  const studied = [...ds].filter(([d, x]) => d <= t && counts(x)).map(([d]) => d).sort().at(-1);
  // quem recomeça a contar está como quem estudou na véspera do começo
  const lastDay = studied && studied < from ? addDays(from, -1) : studied;
  const total = wk.reduce((a, b) => a + b, 0);
  const prev = addDays(mon, -7);
  return {
    day: { goal: goalOf(t), done: min(t, t) },
    // `due`: o que a agenda previa até hoje, desde o primeiro dia de estudo
    week: {
      goal: Array.from({ length: 7 }, (_, i) => goalOf(addDays(mon, i))).reduce((a, b) => a + b, 0),
      done: min(mon, t),
      due: Array.from({ length: diffDays(mon, t) }, (_, i) => addDays(mon, i)).reduce((a, d) => a + (firstDay && d >= firstDay ? goalOf(d) : 0), 0),
    },
    last: { goal: firstDay && firstDay <= prev ? total : 0, done: min(prev, addDays(mon, -1)) },
    month: min(t.slice(0, 8) + '01', t),
    streak: streak(ds, wk, from),
    kept,
    planned,
    idle: lastDay ? Math.max(0, diffDays(lastDay, t)) : null,
  };
}
/** O que já foi concluído hoje: aulas carimbadas, revisões e provas, na ordem em que aconteceram. */
export function doneToday(m = model()): { t: string; kind: 'aula' | 'revisao' | 'simulado'; s?: string; href: string }[] {
  const t0 = new Date().setHours(0, 0, 0, 0);
  const out: { at: number; t: string; kind: 'aula' | 'revisao' | 'simulado'; s?: string; href: string }[] = [];
  for (const { l, d } of m.by.values()) {
    const rev = d.rv?.at(-1)?.[0] ?? 0;
    if (rev >= t0) out.push({ at: rev, t: l.t, kind: 'revisao', s: l.s, href: `/aula/${l.id}` });
    else if (d.st === 'feita' && (d.t1 ?? 0) >= t0) out.push({ at: d.t1!, t: l.t, kind: 'aula', s: l.s, href: `/aula/${l.id}` });
  }
  for (const x of sims(['prova', 'etapa', 'nivel'])) if (x.end >= t0) out.push({ at: x.end, t: x.t, kind: 'simulado', href: `/resultado/${x.id}` });
  return out.sort((a, b) => a.at - b.at);
}
/** Tempo por disciplina. Antes da versão 2 só havia o total por aula: ele é usado enquanto não houver uma hora do registro novo. */
export function timeBySubject(span = 30): { rows: [string, number][]; total: number; ever: boolean } {
  let s = sumDays(addDays(today(), -span + 1), today()).s;
  const sum = (x: Record<string, number>) => Object.values(x).reduce((a, b) => a + b, 0);
  const ever = sum(s) < 3600;
  if (ever) {
    s = {};
    for (const [k, d] of list<LesDoc>('les:')) {
      const l = lessonById.get(k.slice(4));
      if (l && d.sec) s[l.s] = (s[l.s] ?? 0) + d.sec;
    }
  }
  return { rows: Object.entries(s).sort((a, b) => b[1] - a[1]), total: sum(s), ever };
}

let hmemo: { v: number; h: Hit[] } | null = null;
/** As respostas guardadas dos assuntos em foco, em ordem de data. */
export function hits(m = model()): Hit[] {
  if (hmemo?.v === m.v) return hmemo.h;
  const out: Hit[] = [];
  for (const [k, d] of list<QDoc>('q:')) {
    const q = m.qById.get(k.slice(2));
    if (!q || d.bad || !d.h || !m.has(q)) continue;
    const s = subjOf(q);
    const lastBad = d.h.findLastIndex((a) => !a[1]);
    let known = 0;
    d.h.forEach((a, i) => {
      out.push({
        t: a[0],
        ok: a[1],
        c: a[4] ?? undefined,
        sec: a[3],
        id: q.id,
        first: d.f ? a[0] === d.f[0] : i === 0,
        knew: !!known && a[0] - known >= 5 * DAY,
        s,
        l: q.l,
        b: q.b,
        o: q.o ?? 'autoral',
        n: q.n,
        why: i === lastBad ? d.why : undefined,
      });
      if (a[1] && a[4] !== 0 && !known) known = a[0];
    });
  }
  out.sort((a, b) => a.t - b.t);
  hmemo = { v: m.v, h: out };
  return out;
}

// ---------- revisão ----------
/** Dias até a prova. Com a data vencida, vale como se faltassem quatro meses, até você informar a nova. */
export const horizon = (date = examDate()) => {
  const n = diffDays(today(), date);
  return n >= 0 ? n : 120;
};
/** Revisões que cabem em um dia da agenda sem tomar o tempo de aula e de questões. */
const reviewRoom = (min: number) => (min ? Math.max(2, Math.round((min * 0.33) / REVIEW_MIN)) : 0);
/**
 * Marca a próxima revisão perto do intervalo ideal, no dia mais vazio e fora das folgas. Dia cheio empurra a
 * revisão um pouco para a frente, em vez de acumular. Se a prova vem antes do prazo em que você esqueceria,
 * só há revisão final quando sobra lugar na agenda.
 */
function place(iv: number, self: string): string {
  const t = today();
  const s = settings();
  const lim = Math.max(1, horizon(examDate(undefined, s)) - 3);
  const load = new Map<string, number>();
  let debt = 0;
  // revisão de assunto fora do foco está parada e não ocupa a agenda
  const { by } = model();
  for (const [k, d] of list<LesDoc>('les:')) {
    const x = by.get(k.slice(4));
    if (!d.due || d.st !== 'feita' || k === `les:${self}` || !x || (!x.w && x.l.s !== 'met')) continue;
    if (d.due <= t) debt++;
    else load.set(d.due, (load.get(d.due) ?? 0) + 1);
  }
  const busy = s.week.some(Boolean);
  const room = (x: number) => (busy ? reviewRoom(s.week[parse(addDays(t, x)).getDay()] || 0) : 6);
  // o que está vencido hoje também ocupa os próximos dias; as primeiras revisões, mais frágeis, passam na frente
  if (iv > 3)
    for (let x = 1; debt > 0 && x < 60; x++) {
      const n = Math.min(debt, Math.max(0, room(x) - (load.get(addDays(t, x)) ?? 0)));
      if (n) load.set(addDays(t, x), (load.get(addDays(t, x)) ?? 0) + n);
      debt -= n;
    }
  const cost = (x: number) => {
    const n = load.get(addDays(t, x)) ?? 0;
    const r = room(x);
    return n + (!r ? 60 : n >= r ? 20 : 0);
  };
  if (iv <= lim) return addDays(t, spread(iv, slackOf(iv), cost, lim, Math.max(3, iv)));
  const d = spread(lim, Math.min(14, lim - 1), cost, lim);
  return addDays(t, cost(d) < 20 ? d : iv);
}

/** Registra uma resposta e decide se (e quando) a questão volta. */
export function answer(code: string, ok: boolean, choice: number, sec: number, c?: Conf | null) {
  const id = baseId(code);
  const d = qDoc(id);
  const now = Date.now();
  const a: Attempt = [now, ok ? 1 : 0, choice, Math.min(900, Math.round(sec))];
  if (c !== undefined && c !== null) a.push(c);
  const next: QDoc = { ...d, h: [...(d.h ?? []), a].slice(-12), f: d.f ?? firstOf(d.h?.[0] ?? a), n: (d.n ?? d.h?.length ?? 0) + 1 };
  // acerto antes da data marcada não adianta a saída do caderno
  const early = ok && !!d.due && d.due > today();
  if (!early) {
    const miss = (d.h ?? []).filter((x) => !x[1]).length + (ok ? 0 : 1);
    const step = errorStep({ on: !!d.due, sk: d.sk ?? 0, miss }, ok, c);
    if (step) {
      const lim = addDays(examDate(), -2);
      const due = addDays(today(), step.in);
      next.sk = step.sk;
      next.due = due > lim && lim > today() ? lim : due;
    } else {
      delete next.due;
      delete next.sk;
    }
  }
  put(`q:${id}`, next);
  count({ q: 1, ok: ok ? 1 : 0 });
}

/** Fecha a aula. `score` é a nota bruta; `g`, o aproveitamento descontada a sorte, que decide o carimbo. */
export function finishLesson(id: string, score: number, g = score) {
  const d = lesDoc(id);
  const pass = g >= PASS;
  if (d.st !== 'feita') count({ les: 1 });
  put(`les:${id}`, { ...d, st: pass ? 'feita' : 'reforco', t0: d.t0 ?? Date.now(), t1: Date.now(), score, iv: 1, ef: d.ef ?? START.ef, due: place(1, id), jump: undefined });
}
/** Já sei: conta como estudada e entra na revisão mais adiante, para provar. */
export function skipLesson(id: string) {
  put(`les:${id}`, { ...lesDoc(id), st: 'feita', t1: Date.now(), iv: 7, ef: START.ef, due: place(7, id), jump: 1 });
}
export function reopenLesson(id: string) {
  const { st, due, iv, jump, ...d } = lesDoc(id);
  put(`les:${id}`, { ...d, st: 'lendo' });
}
export function finishReview(id: string, g: number, cards: number | null) {
  const d = lesDoc(id);
  const last = d.rv?.at(-1)?.[0] ?? d.t1 ?? Date.now();
  const n = nextReview({ iv: d.iv ?? 1, ef: d.ef ?? START.ef }, g, Math.round((Date.now() - last) / DAY));
  put(`les:${id}`, {
    ...d,
    st: n.lapse ? 'reforco' : 'feita',
    iv: n.iv,
    ef: n.ef,
    lp: (d.lp ?? 0) + (n.lapse ? 1 : 0),
    due: place(n.iv, id),
    rv: [...(d.rv ?? []), [Date.now(), g]].slice(-20),
    ...(cards === null ? {} : { cs: [Date.now(), cards] }),
  });
  count({ rev: 1 });
}

/** Ordem de urgência: peso na prova × o que falta dominar × atraso em relação ao intervalo. */
const urgency = (x: LessonState) => (x.w + 0.002) * (1.1 - (x.m ?? 0.5)) * (1 + Math.min(2, x.over / Math.max(1, x.d.iv ?? 1)));
export const dueReviews = (m = model()) => m.order.filter((x) => x.due && x.due <= today() && x.d.st === 'feita').sort((a, b) => urgency(b) - urgency(a));
export const reinforcements = (m = model()) => m.order.filter((x) => x.d.st === 'reforco').sort((a, b) => urgency(b) - urgency(a));

/** Reparte as revisões vencidas pelos próximos dias de estudo, começando pelas mais urgentes. */
export function spreadBacklog(m = model()): { moved: number; days: number } {
  const t = today();
  const due = dueReviews(m);
  const load = new Map<string, number>();
  for (const x of m.order) if (x.due && x.due > t && x.done) load.set(x.due, (load.get(x.due) ?? 0) + 1);
  const at = redistribute(due.length, (d) => reviewRoom(m.s.week[parse(addDays(t, d)).getDay()] || 0) - (load.get(addDays(t, d)) ?? 0));
  let moved = 0;
  due.forEach((x, i) => {
    if (!at[i]) return;
    moved++;
    patch(`les:${x.l.id}`, { due: addDays(t, at[i]) });
  });
  return { moved, days: at.length ? Math.max(...at) : 0 };
}

// ---------- caderno de erros ----------
/** Erro com certeza e erro repetido vêm antes; depois, o peso do assunto. */
const errorRank = (d: QDoc, q: Question | undefined, m: Model) => {
  const last = d.h?.findLast((a) => !a[1]);
  const miss = d.h?.filter((a) => !a[1]).length ?? 0;
  return (last?.[4] === 2 ? 0.03 : 0) + Math.min(4, miss) * 0.01 + (q?.l ? (m.by.get(q.l)?.w ?? 0) : 0);
};
const openAll = (m: Model) => list<QDoc>('q:').filter(([k, d]) => d.due && !d.bad && m.qById.has(k.slice(2)));
const openOf = (m: Model) => openAll(m).filter(([k]) => m.has(m.qById.get(k.slice(2))));
/** Erro de assunto que você ainda não estudou espera a aula: antes dela, refazer é decorar a resposta. */
const waits = (id: string, m: Model) => {
  const l = m.qById.get(id)?.l;
  return !!l && !m.by.get(l)?.studied && !m.outside.has(l);
};
export const dueErrors = (m = model()) =>
  openOf(m)
    .filter(([k, d]) => d.due! <= today() && !waits(k.slice(2), m))
    .sort((a, b) => errorRank(b[1], m.qById.get(b[0].slice(2)), m) - errorRank(a[1], m.qById.get(a[0].slice(2)), m))
    .map(([k]) => k.slice(2));
export const openErrors = (m = model()) => openOf(m).map(([k]) => k.slice(2)).filter((id) => !waits(id, m));
export const waitingErrors = (m = model()) => openOf(m).map(([k]) => k.slice(2)).filter((id) => waits(id, m));
/** O que está parado por ser de assunto fora do foco: volta quando o edital dele for priorizado. */
export const paused = (m = model()) => ({
  reviews: [...m.by.values()].filter((x) => !x.w && x.l.s !== 'met' && (x.done || x.d.st === 'reforco')).length,
  errors: openAll(m).filter(([k]) => !m.has(m.qById.get(k.slice(2)))).length,
});
/** Aponta um problema na questão (ou desfaz, com texto vazio). */
export const report = (id: string, bad: string) => patch(`q:${baseId(id)}`, { bad });
export const reported = (m = model()) => list<QDoc>('q:').filter(([k, d]) => d.bad && m.qById.has(k.slice(2))).map(([k, d]) => ({ q: m.qById.get(k.slice(2))!, why: d.bad! }));

/** Assuntos já estudados ou testados que pedem reforço, do maior para o menor ganho possível na prova. */
export const weakLessons = (m = model()) =>
  [...m.by.values()]
    .filter((x) => x.w > 0 && x.m !== null && (x.ev >= 1.5 || x.d.st === 'reforco') && x.m < PASS)
    .sort((a, b) => (b.w + 0.002) * (1 - b.m!) - (a.w + 0.002) * (1 - a.m!));

// ---------- escolha das questões ----------
const rnd = (n: number) => Math.random() * n;
/** As questões do Exame da OAB são da FGV: contam como a banca do concurso quando ela é a FGV. */
const sameBoard = (b: string, fav?: string) => b === fav || (fav === 'fgv' && b === 'oab');
export interface PickOpt {
  /** sem esta lista, só entram assuntos dos editais em foco */
  lessons?: string[];
  studied?: boolean;
  unseen?: boolean;
  avoid?: Set<string>;
  filter?: (q: Question) => boolean;
  /** com `filter`: aceita também o que está fora do foco */
  any?: boolean;
  /** pesos e banca deste edital, em vez dos editais em foco */
  exam?: Edital;
}
/** Escolhe n questões: pesa o edital, o que você ainda não domina, o tempo sem ver e a banca do edital principal. Inéditas têm preferência. */
export function pick(n: number, opt: PickOpt = {}, m = model()): string[] {
  const now = Date.now();
  const only = opt.lessons && new Set(opt.lessons);
  const fav = (opt.exam ?? m.exams[0]).banca;
  const ws = opt.exam && examWeights(opt.exam);
  const pool = m.questions
    .filter((q) => (only ? only.has(q.l ?? '') : opt.any || m.has(q)) && !opt.avoid?.has(q.id) && (!opt.filter || opt.filter(q)))
    .map((q) => {
      const st = q.l ? m.by.get(q.l) : undefined;
      const last = qDoc(q.id).h?.at(-1);
      const age = last ? (now - last[0]) / DAY : Infinity;
      // acerto no chute é tratado como erro: a questão volta cedo
      const solid = last && last[1] && last[4] !== 0;
      // conta com números novos não se decora: pode voltar antes
      const fresh = !last ? 1 : age < 2 ? 0.05 : solid ? (q.g ? 0.5 : age < 14 ? 0.15 : age < 45 ? 0.45 : 0.75) : age < 5 ? 0.35 : 0.9;
      const w = (ws ? ws.get(q.l ?? '') : st?.w) ?? 0;
      const need = (w + 0.003) * (1.15 - (st?.m ?? 0.45));
      return { q, st, u: need * fresh * (sameBoard(q.b, fav) ? 1.25 : 1) * (q.v === 'pendente' ? 0.85 : 1) * (0.75 + rnd(0.5)), seen: !!last };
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

/** Questões para fechar ou revisar uma aula: erradas e chutadas antes, depois as inéditas. */
export function lessonQuestions(id: string, n: number, m = model()) {
  const now = Date.now();
  const fav = m.exams[0]?.banca;
  return (m.byLesson.get(id) ?? [])
    .map((q) => {
      const last = qDoc(q.id).h?.at(-1);
      const age = last ? Math.min(90, (now - last[0]) / DAY) : 0;
      return { id: q.id, u: (!last ? 50 : last[1] && last[4] !== 0 ? age * 0.5 : 60) + (sameBoard(q.b, fav) ? 6 : 0) + (q.src ? 0 : 8) + rnd(6) };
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
    const got = pick(want, { lessons, studied, avoid: used, exam: e }, m);
    got.forEach((id) => used.add(id));
    ids.push(...got);
    secs.push({ t: d.t, part: d.part, n: got.length, p: d.p, miss: want - got.length });
  }
  return { ids, secs };
}

// ---------- plano do dia e previsão ----------
export interface GuideItem extends PlanItem {
  href: string;
}
export interface Guide extends Omit<Plan, 'items'> {
  items: GuideItem[];
}
const REVIEW_MIN = 10;
const pc = (x: number) => `${Math.round(x * 100)}%`;
const HREF: Record<Cand['kind'], (i: PlanItem) => string> = {
  aula: (i) => `/aula/${i.id}`,
  reforco: (i) => `/aula/${i.id}`,
  revisao: (i) => `/revisar/${i.id}`,
  erros: (i) => `/sessao/erros?n=${i.n ?? 20}`,
  treino: (i) => `/sessao/treino/${today()}?n=${i.n ?? 15}`,
  simulado: () => '/simulados',
  etapa: (i) => `/sessao/etapa/${i.id}`,
  nivel: () => '/sessao/nivel',
  lei: (i) => `/letra/aula/${i.id}`,
  letra: (i) => `/letra/revisao?n=${i.n ?? 18}`,
  discursiva: (i) => `/discursiva/${i.id}`,
};
/** minutos que faltam para fechar a aula, com as questões do fim */
const CLOSE_MIN = 8;
const lessonLeft = (x: LessonState) => (x.studied ? 0 : x.l.m * (x.d.st === 'lendo' ? 1 - Math.min(0.95, x.d.pos ?? 0) : 1) + CLOSE_MIN);
/** Que parte do tempo de estudo, até três semanas antes da prova, a teoria que falta pede (pode passar de 1). */
export function pace(m = model()): number {
  const rest = m.order.reduce((a, x) => a + lessonLeft(x), 0);
  if (!rest) return 0;
  let free = 0;
  for (let d = 0, n = horizon(m.date) - 21; d < n; d++) free += m.s.week[(new Date().getDay() + d) % 7] || 0;
  return free ? rest / free : 1;
}
/** Sem tempo para ver a trilha inteira, as aulas passam a vir por peso. */
export const byWeight = (m = model()) => pace(m) > 0.65 || horizon(m.date) <= 30;
/**
 * Próximas aulas. Com tempo para tudo, vale a ordem da trilha. Sem tempo, passa na frente a próxima aula da
 * disciplina que dá mais pontos por minuto de estudo, sem pular a sequência dentro dela.
 */
export function nextLessons(n: number, short: boolean, m = model()): LessonState[] {
  const todo = m.order.filter((x) => !x.d.st || x.d.st === 'lendo');
  if (!short) return todo.slice(0, n);
  const queues = new Map<string, LessonState[]>();
  for (const x of todo) if (x.l.s !== 'met') (queues.get(x.l.s) ?? queues.set(x.l.s, []).get(x.l.s)!).push(x);
  // o que já se acerta sem estudar rende menos
  const worth = (x: LessonState) => (x.w * (1.1 - (x.m ?? 0))) / (x.l.m + CLOSE_MIN);
  // a primeira aula ensina a usar o sistema: vem antes de tudo
  const out: LessonState[] = todo[0] === m.order[0] ? [todo[0]] : [];
  while (out.length < n && queues.size) {
    const [s, q] = [...queues].sort((a, b) => worth(b[1][0]) - worth(a[1][0]))[0];
    out.push(q.shift()!);
    if (!q.length) queues.delete(s);
  }
  return out;
}
/** A discursiva do plano: a que ficou aberta ou a próxima proposta da matéria já estudada. */
function discPlan(now: number): PlanIn['disc'] {
  const n = nextDisc(now);
  const next: Cand | null = n
    ? { kind: 'discursiva', id: n.resume ? `${n.d.id}/${n.resume}` : n.d.id, t: `Discursiva: ${n.d.t}`, s: n.d.s, min: n.resume ? 20 : n.d.min, why: n.why }
    : null;
  return { wait: lastDays(now), next, open: !!n?.resume };
}
export function guide(m = model()): Guide {
  const t = today();
  const now = Date.now();
  const wd = new Date().getDay();
  const e = m.exams[0];
  // a mistura da última semana não olha para antes do começo da contagem
  const week = sumDays([addDays(t, -6), m.s.start ?? ''].sort()[1], t);
  const worth = (x: LessonState) => (x.w1 >= 0.004 ? `Vale ${(x.w1 * 100).toFixed(1).replace('.', ',')}% dos pontos da prova (${e.curto})` : 'Próxima aula da trilha');
  const todo = m.order.filter((x) => !x.d.st || x.d.st === 'lendo');
  const open = todo.filter((x) => x.d.st === 'lendo' && (x.d.pos ?? 0) > 0.02 && now - (x.d.at ?? 0) < 14 * DAY).sort((a, b) => (b.d.at ?? 0) - (a.d.at ?? 0));
  const daysLeft = horizon(m.date);
  const need = pace(m);
  const short = byWeight(m);
  const lessons = [...open, ...nextLessons(6 + open.length, short, m).filter((x) => !open.includes(x))].slice(0, 6).map((x): Cand => {
    const reading = open.includes(x);
    const known = x.m !== null && x.m >= 0.8 && x.n >= 3;
    const pos = Math.min(0.95, x.d.pos ?? 0);
    return {
      kind: 'aula',
      id: x.l.id,
      t: x.l.t,
      s: x.l.s,
      reading,
      min: known ? 18 : Math.max(10, Math.round(x.l.m * (1 - (reading ? pos : 0)))) + CLOSE_MIN,
      why: reading ? `Você parou em ${pc(pos)} da aula` : known ? 'Você já acerta este assunto: leia os títulos e feche com as questões' : worth(x),
    };
  });
  const pend = m.units.find((u) => u.done === u.lessons.length && u.exam === null);
  const lastSim = sims().at(-1);
  const errors = dueErrors(m).length;
  const lei = leiPlan(m);
  const p = makePlan({
    goal: goalOn(t, m.s),
    done: Math.round((days().get(t)?.sec ?? 0) / 60),
    weekend: wd === 0 || wd === 6,
    daysLeft,
    cover: e ? examState(e, m).all.cover : 0,
    studied: m.order.filter((x) => x.d.st).length,
    pace: need,
    short,
    recent: { a: week.a / 60, r: week.r / 60, t: week.t / 60, p: week.p / 60, l: week.l / 60 },
    lei: {
      due: lei.due,
      fresh: lei.fresh,
      done: Math.round((days().get(t)?.l ?? 0) / 60),
      read: lei.read.map((x) => ({ kind: 'lei', id: x.id, t: x.arts, s: x.s, min: x.min, why: `Você já estudou "${x.t}": agora, o texto da lei${x.part ? `, ${x.part}` : ''}` })),
    },
    reinf: reinforcements(m)
      .filter((x) => !x.due || x.due <= t)
      .map((x) => ({ kind: 'reforco', id: x.l.id, t: x.l.t, s: x.l.s, min: 20, why: `${x.d.lp ? 'Você esqueceu parte deste assunto' : `Você fechou com ${pc(x.d.score ?? 0)}`}: releia os pontos errados e refaça as questões` })),
    reviews: dueReviews(m).map((x) => ({
      kind: 'revisao',
      id: x.l.id,
      t: x.l.t,
      s: x.l.s,
      min: REVIEW_MIN,
      why: (x.late > 1 ? `Atrasada há ${x.late} dias` : x.late ? 'Venceu ontem' : 'No dia certo para fixar') + (x.m !== null && x.m < PASS ? `, domínio de ${pc(x.m)}` : ''),
    })),
    errors,
    lessons,
    etapa: pend ? { kind: 'etapa', id: String(pend.n), t: `Avaliação da etapa ${pend.n}`, min: 35, why: 'Você carimbou todas as aulas dela: confira o que ficou' } : null,
    sim: lastSim ? Math.floor((now - lastSim.end) / DAY) : null,
    disc: discPlan(now),
  });
  const items = p.items.map((i) => ({ ...i, href: HREF[i.kind](i) }));
  if (!m.order.some((x) => x.d.st) && !list('sim:').length)
    items.push({ kind: 'nivel', id: '', t: 'Teste de nivelamento', min: 45, why: 'Opcional: mostra o que você já sabe e calibra a trilha', href: '/sessao/nivel' });
  return { ...p, items };
}

/** Parte do tempo que sobra para as aulas quando o plano é seguido: o resto vai para revisões, lei seca, questões e simulados. */
const THEORY = 0.4;
export interface Forecast {
  /** minutos que faltam para concluir a trilha, com questões e revisões */
  rest: number;
  perDay: number;
  daysLeft: number;
  /** minutos por semana para terminar três semanas antes da prova */
  need: number;
  end: string | null;
  /** dias entre o fim da trilha e a prova */
  slack: number | null;
  /** fração dos pontos do edital principal que dá para estudar até a prova neste ritmo, começando pelo que mais pesa */
  reach: number;
}
export function forecast(m = model()): Forecast {
  const rest = m.order.reduce((a, x) => a + lessonLeft(x), 0) / THEORY;
  const perDay = m.s.week.reduce((a, b) => a + b, 0) / 7;
  const daysLeft = diffDays(today(), m.date);
  const need = daysLeft > 21 ? rest / (daysLeft - 21) : rest;
  const end = perDay > 0 ? addDays(today(), Math.ceil(rest / perDay)) : null;
  // no último mês, o plano troca metade da teoria por revisão, questões e simulado
  let room = perDay * (Math.max(0, daysLeft - 30) + Math.max(0, Math.min(30, daysLeft) - 7) / 2) * THEORY;
  let reach = m.exams[0] ? examState(m.exams[0], m).all.cover : 0;
  for (const x of nextLessons(m.order.length, true, m)) {
    room -= lessonLeft(x);
    if (room < 0) break;
    if (!x.studied) reach += x.w1;
  }
  return { rest, perDay, daysLeft, need: need * 7, end, slack: end ? diffDays(end, m.date) : null, reach: Math.min(1, reach) };
}
export { WEAK };
