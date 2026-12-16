// Sessões de questões: treino (correção na hora) e prova (correção no fim).
import { editalById, lessonById, subjectOf } from '../content';
import type { Question } from '../content/types';
import { answer, buildExam, dueErrors, finishLesson, finishReview, lessonQuestions, model, openErrors, pick, PASS } from './engine';
import { put } from './store';

export type Kind = 'aula' | 'revisao' | 'treino' | 'erros' | 'livre' | 'etapa' | 'nivel' | 'prova';
export interface Section {
  t: string;
  part: string;
  n: number;
  p: number;
  miss: number;
}
export interface Session {
  id: string;
  kind: Kind;
  arg: string;
  t: string;
  ids: string[];
  /** ordem embaralhada das alternativas (índices originais; 0 = correta) */
  ord: number[][];
  ans: (number | null)[];
  ok: boolean[];
  cut: number[][];
  sec: number[];
  i: number;
  start: number;
  /** segundos; só em provas */
  limit?: number;
  used: number;
  secs?: Section[];
  e?: string;
  u?: number;
  cards?: number;
  end?: number;
}
export interface SimDoc {
  kind: 'etapa' | 'nivel' | 'prova';
  t: string;
  e?: string;
  u?: number;
  start: number;
  end: number;
  used: number;
  score: number;
  ids: string[];
  ans: (number | null)[];
  secs: (Section & { ok: number })[];
  at?: number;
}

export const isExam = (k: Kind) => k === 'prova' || k === 'etapa' || k === 'nivel';
const KEY = 'tf.ses';

export function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null;
    if (!s || s.end) return null;
    const { qById } = model();
    return s.ids.every((id) => qById.has(id)) ? s : null;
  } catch {
    return null;
  }
}
export const saveSession = (s: Session | null) => {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento: a sessão vale só nesta tela */
  }
};

function shuffle(q: Question): number[] {
  const o = q.a.map((_, i) => i);
  if (q.fix !== undefined) {
    o.splice(q.fix, 0, o.shift()!);
    return o;
  }
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

export function create(kind: Kind, arg: string, t: string, ids: string[], extra: Partial<Session> = {}): Session {
  const { qById } = model();
  const list = ids.filter((id) => qById.has(id));
  return {
    id: Date.now().toString(36),
    kind,
    arg,
    t,
    ids: list,
    ord: list.map((id) => shuffle(qById.get(id)!)),
    ans: list.map(() => null),
    ok: list.map(() => false),
    cut: list.map(() => []),
    sec: list.map(() => 0),
    i: 0,
    start: Date.now(),
    used: 0,
    ...extra,
  };
}

/** Cria a sessão pedida pela rota /sessao/:kind/:arg?… Devolve um texto quando não há questões. */
export function build(kind: Kind, arg: string, p: URLSearchParams): Session | string {
  const m = model();
  if (kind === 'aula' || kind === 'revisao') {
    const l = lessonById.get(arg);
    if (!l) return 'Aula não encontrada.';
    const ids = lessonQuestions(arg, kind === 'aula' ? 6 : 4);
    return create(kind, arg, l.t, ids, p.has('c') ? { cards: Number(p.get('c')) } : {});
  }
  if (kind === 'erros') {
    const due = dueErrors(m);
    const ids = due.length ? due : openErrors(m).map(([k]) => k.slice(2));
    return ids.length ? create(kind, arg, 'Caderno de erros', ids.slice(0, 20)) : 'Nenhuma questão no caderno de erros.';
  }
  if (kind === 'etapa') {
    const u = m.units[Number(arg) - 1];
    if (!u) return 'Etapa não encontrada.';
    const ids = pick(20, { lessons: u.lessons.map((x) => x.l.id) }, m);
    const groups = new Map<string, string[]>();
    for (const id of ids) {
      const t = m.by.get(m.qById.get(id)!.l!)!.l.t;
      groups.set(t, [...(groups.get(t) ?? []), id]);
    }
    const secs = [...groups].map(([t, g]) => ({ t, part: '', n: g.length, p: 1, miss: 0 }));
    return create(kind, arg, `Avaliação da etapa ${u.n}`, [...groups.values()].flat(), { u: u.n, secs, limit: ids.length * 150 });
  }
  if (kind === 'nivel') {
    const seen = new Set<string>();
    const ids: string[] = [];
    const secs: Section[] = [];
    const subj = new Map<string, string[]>();
    for (const x of m.order) if (x.l.s !== 'met') subj.set(x.l.s, [...(subj.get(x.l.s) ?? []), x.l.id]);
    for (const [s, lessons] of subj) {
      const got = pick(3, { lessons, filter: (q) => q.n <= 2, avoid: seen }, m);
      got.forEach((id) => seen.add(id));
      ids.push(...got);
      secs.push({ t: subjectOf(s).t, part: '', n: got.length, p: 1, miss: 0 });
    }
    return create(kind, arg, 'Teste de nivelamento', ids, { secs, limit: ids.length * 120 });
  }
  if (kind === 'prova') {
    const e = editalById.get(arg);
    if (!e) return 'Edital não encontrado.';
    const total = e.subjects.reduce((a, d) => a + d.q, 0);
    const n = Number(p.get('n')) || total;
    const { ids, secs } = buildExam(e, n / total, p.has('so'), m);
    if (ids.length < 5) return 'Ainda há poucas questões para este recorte. Estude mais algumas aulas ou desligue o filtro.';
    const time = e.parts.reduce((a, x) => a + x.time, 0) || total * 3;
    return create(kind, arg, `Simulado ${e.curto}`, ids, { e: e.id, secs, limit: Math.round((time * 60 * ids.length) / total) });
  }
  if (kind === 'livre') {
    const ids = (sessionStorage.getItem('tf.livre') ?? '').split(',').filter(Boolean);
    return ids.length ? create(kind, arg, 'Treino', ids) : 'Escolha as questões na tela Questões.';
  }
  const n = Number(p.get('n')) || 15;
  let ids = pick(n, { studied: true }, m);
  if (ids.length < Math.min(8, n)) ids = [...ids, ...pick(n - ids.length, { avoid: new Set(ids) }, m)];
  return ids.length ? create('treino', arg, 'Treino inteligente', ids) : 'Nenhuma questão disponível.';
}

export const correct = (s: Session) => s.ans.filter((a) => a === 0).length;

/** Encerra: grava respostas (provas), agenda revisões e guarda o resultado. */
export function finish(s: Session): string | null {
  s.end = Date.now();
  saveSession(null);
  const right = correct(s);
  const score = s.ids.length ? right / s.ids.length : 0;
  if (!isExam(s.kind)) {
    if (s.kind === 'aula') finishLesson(s.arg, score);
    if (s.kind === 'revisao') finishReview(s.arg, s.cards === undefined ? score : 0.4 * s.cards + 0.6 * score, s.cards ?? null);
    return null;
  }
  s.ids.forEach((id, i) => {
    if (s.ans[i] !== null) answer(id, s.ans[i] === 0, s.ans[i]!, s.sec[i]);
  });
  let k = 0;
  const secs = (s.secs ?? []).map((x) => {
    const ok = s.ans.slice(k, k + x.n).filter((a) => a === 0).length;
    k += x.n;
    return { ...x, ok };
  });
  const doc: SimDoc = { kind: s.kind as SimDoc['kind'], t: s.t, e: s.e, u: s.u, start: s.start, end: s.end, used: s.used, score, ids: s.ids, ans: s.ans, secs };
  put(`sim:${s.id}`, doc);
  return s.id;
}
export { PASS };
