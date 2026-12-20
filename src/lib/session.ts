// Sessões de questões: treino (correção na hora) e prova (correção no fim).
import { editalById, lessonById, subjectOf } from '../content';
import { renew } from '../content/geradas';
import type { Question } from '../content/types';
import { answer, buildExam, dueErrors, finishLesson, finishReview, lessonQuestions, model, openErrors, pick, qDoc, subjOf, PASS } from './engine';
import { grade, type Conf } from './learn';
import { get, put } from './store';
import type { BankDoc } from './bank';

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
  /** confiança declarada em cada resposta */
  conf: (Conf | null)[];
  /** 1 = a questão já tinha sido respondida antes desta sessão */
  rep: (0 | 1)[];
  cut: number[][];
  sec: number[];
  i: number;
  start: number;
  /** última resposta ou mudança de questão */
  at?: number;
  /** segundos; só em provas */
  limit?: number;
  used: number;
  secs?: Section[];
  /** seção de cada questão, quando elas não vêm agrupadas (prova da banca refeita na ordem original) */
  sx?: number[];
  e?: string;
  u?: number;
  cards?: number;
  /** simulado só com assuntos já estudados: não mede a prova inteira */
  so?: 1;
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
  /** a partir da versão 2 */
  conf?: (Conf | null)[];
  sec?: number[];
  rep?: (0 | 1)[];
  so?: 1;
  at?: number;
}

export const isExam = (k: Kind) => k === 'prova' || k === 'etapa' || k === 'nivel';
const KEY = 'tf.ses';

export function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null;
    if (!s || s.end) return null;
    const { qById } = model();
    // sessão aberta antes da versão 2
    s.conf ??= s.ids.map(() => null);
    s.rep ??= s.ids.map(() => 0);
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
  // exercícios de conta ganham números novos a cada sessão
  const list = ids.filter((id) => qById.has(id)).map(renew);
  return {
    id: Date.now().toString(36),
    kind,
    arg,
    t,
    ids: list,
    ord: list.map((id) => shuffle(qById.get(id)!)),
    ans: list.map(() => null),
    ok: list.map(() => false),
    conf: list.map(() => null),
    rep: list.map((id) => (qDoc(id).h?.length ? 1 : 0)),
    cut: list.map(() => []),
    sec: list.map(() => 0),
    i: 0,
    start: Date.now(),
    used: 0,
    ...extra,
  };
}

/** Ordem original das alternativas de uma questão importada: no banco, a correta vem primeiro. */
const original = (c: number, n: number) => Array.from({ length: n }, (_, i) => (i === c ? 0 : i < c ? i + 1 : i));

/** Refazer uma prova importada inteira, na ordem da banca, com as alternativas na ordem original e 3 minutos por questão. */
function redo(arg: string): Session | string {
  const id = arg.slice(6);
  const d = get<BankDoc>(`bank:${id}`);
  if (!d || d.del) return 'Prova não encontrada no banco.';
  const { qById } = model();
  const qs = [...d.qs].sort((a, z) => a.n - z.n).filter((q) => qById.has(`${id}.${q.n}`));
  if (qs.length < 5) return 'Esta prova tem poucas questões válidas no banco.';
  // as questões ficam na ordem da banca; sx diz a seção (disciplina) de cada uma, para a correção
  const secs: Section[] = [];
  const sx = qs.map((q) => {
    const s = q.l ? lessonById.get(q.l)?.s : q.s;
    const t = s ? subjectOf(s).t : 'Outros assuntos';
    let j = secs.findIndex((x) => x.t === t);
    if (j < 0) j = secs.push({ t, part: '', n: 0, p: 1, miss: 0 }) - 1;
    secs[j].n++;
    return j;
  });
  const ses = create('prova', arg, d.t, qs.map((q) => `${id}.${q.n}`), { e: arg, secs, sx, limit: qs.length * 180 });
  // exercícios gerados não existem aqui: a ordem das questões é a do create, e cada uma volta para a ordem da banca
  ses.ord = qs.map((q) => original(q.c, q.a.length));
  return ses;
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
    const ids = due.length ? due : openErrors(m);
    return ids.length ? create(kind, arg, 'Caderno de erros', ids.slice(0, Number(p.get('n')) || 20)) : 'Nenhuma questão no caderno de erros.';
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
  if (kind === 'prova' && arg.startsWith('banco.')) return redo(arg);
  if (kind === 'prova') {
    const e = editalById.get(arg);
    if (!e) return 'Edital não encontrado.';
    const total = e.subjects.reduce((a, d) => a + d.q, 0);
    const n = Number(p.get('n')) || total;
    const { ids, secs } = buildExam(e, n / total, p.has('so'), m);
    if (ids.length < 5) return 'Ainda há poucas questões para este recorte. Estude mais algumas aulas ou desligue o filtro.';
    const time = e.parts.reduce((a, x) => a + x.time, 0) || total * 3;
    return create(kind, arg, `Simulado ${e.curto}`, ids, { e: e.id, secs, limit: Math.round((time * 60 * ids.length) / total), ...(p.has('so') ? { so: 1 as const } : {}) });
  }
  if (kind === 'livre') {
    const ids = (sessionStorage.getItem('tf.livre') ?? '').split(',').filter(Boolean);
    return ids.length ? create(kind, arg, 'Treino', ids) : 'Escolha as questões na tela Questões.';
  }
  const n = Number(p.get('n')) || 15;
  // treino dirigido: uma aula (l), uma disciplina (s) ou os erros de um simulado (sim)
  const l = p.get('l');
  const s = p.get('s');
  const sim = p.get('sim');
  if (sim) {
    const d = get<SimDoc>(`sim:${sim}`);
    const ids = d?.ids.filter((id, i) => d.ans[i] !== 0 && m.qById.has(id)) ?? [];
    return ids.length ? create('treino', arg, 'Erros do simulado', ids) : 'Este simulado não tem erros para refazer.';
  }
  if (l || s) {
    const ids = pick(n, { filter: (q) => (l ? q.l === l : subjOf(q) === s) }, m);
    return ids.length ? create('treino', arg, l ? (lessonById.get(l)?.t ?? 'Treino') : `Treino de ${subjectOf(s!).t}`, ids) : 'Ainda não há questões para este assunto.';
  }
  let ids = pick(n, { studied: true }, m);
  if (ids.length < Math.min(8, n)) ids = [...ids, ...pick(n - ids.length, { avoid: new Set(ids) }, m)];
  return ids.length ? create('treino', arg, 'Treino inteligente', ids) : 'Nenhuma questão disponível.';
}

export const correct = (s: Session) => s.ans.filter((a) => a === 0).length;
/** Aproveitamento descontada a sorte: é ele que carimba a aula e espaça a revisão. */
export const solid = (s: Session) => grade(s.ans.map((a, i) => ({ ok: a === 0, c: s.conf[i] })));
export const withCards = (s: Session, g: number) => (s.cards === undefined ? g : 0.4 * s.cards + 0.6 * g);

/** Encerra: grava respostas (provas), agenda revisões e guarda o resultado. */
export function finish(s: Session): string | null {
  s.end = Date.now();
  saveSession(null);
  const right = correct(s);
  const score = s.ids.length ? right / s.ids.length : 0;
  if (!isExam(s.kind)) {
    const g = solid(s);
    if (s.kind === 'aula') finishLesson(s.arg, score, g);
    if (s.kind === 'revisao') finishReview(s.arg, withCards(s, g), s.cards ?? null);
    return null;
  }
  s.ids.forEach((id, i) => {
    if (s.ans[i] !== null) answer(id, s.ans[i] === 0, s.ans[i]!, s.sec[i], s.conf[i]);
  });
  let k = 0;
  const secs = (s.secs ?? []).map((x, j) => {
    // sem sx, as seções vêm em blocos seguidos
    const ok = s.sx ? s.ans.filter((a, i) => s.sx![i] === j && a === 0).length : s.ans.slice(k, k + x.n).filter((a) => a === 0).length;
    k += x.n;
    return { ...x, ok };
  });
  const doc: SimDoc = { kind: s.kind as SimDoc['kind'], t: s.t, e: s.e, u: s.u, start: s.start, end: s.end, used: s.used, score, ids: s.ids, ans: s.ans, secs, conf: s.conf, sec: s.sec.map(Math.round), rep: s.rep, ...(s.so ? { so: 1 } : {}) };
  put(`sim:${s.id}`, doc);
  return s.id;
}
export { PASS };
