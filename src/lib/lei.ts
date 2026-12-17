// Lei Seca: junta as normas, os trechos cobrados e as suas respostas e diz em que pé está a letra de cada aula.
import LOAD from 'virtual:leis';
import { FAIXAS, LEIS, TRECHOS, leiById, lessonById, trechoById } from '../content';
import { artOf, covers, fromKey, span, type Art, type Cat, type Disp, type Faixa, type Path, type Trecho } from '../content/leis';
import type { Edital, Lesson } from '../content/types';
import { autoTrechos } from './autotrecho';
import { addDays, today } from './dates';
import { count, examDate, examWeights, horizon, model, type Mix, type Model } from './engine';
import { DAY, itemScore, type Attempt, type Conf, type Level } from './learn';
import { PER_T } from './plan';
import { levelTrecho, schedule, type Form, type Try, type TrechoDoc } from './letra';
import { get, getVersion, list, put, putAll } from './store';

// ---------- texto ----------
export interface LeiText {
  id: string;
  pages: { k: string; arts: Art[] }[];
  disp: Map<Path, Disp>;
  arts: Map<string, Art>;
  /** artigo → página em que está */
  page: Map<string, string>;
}
const ready = new Map<string, LeiText>();
const wait = new Map<string, Promise<LeiText>>();
export const leiNow = (id: string) => ready.get(id);
export function loadLei(id: string): Promise<LeiText> {
  const hit = wait.get(id);
  if (hit) return hit;
  const p = (LOAD[id] ? LOAD[id]() : Promise.reject(new Error(`Norma inexistente: ${id}`))).then((m) => {
    const pages = m.default.map(([k, arts]) => ({ k, arts: arts.map(([a, d]) => ({ a, d })) }));
    const all = pages.flatMap((x) => x.arts);
    const t: LeiText = { id, pages, disp: new Map(all.flatMap((a) => a.d.map((d) => [d[0], d]))), arts: new Map(all.map((a) => [a.a, a])), page: new Map(pages.flatMap((x) => x.arts.map((a) => [a.a, x.k]))) };
    ready.set(id, t);
    return t;
  });
  wait.set(id, p);
  // falhou por falta de rede: tenta de novo na próxima vez
  p.catch(() => wait.delete(id));
  return p;
}

// ---------- registros ----------
export const trechoDoc = (id: string) => get<TrechoDoc>(`l:${id}`);
export interface ArtDoc {
  /** quando foi lido pela última vez e quantas vezes */
  r?: number;
  n?: number;
}
export const artDoc = (lei: string, a: string) => get<ArtDoc>(`a:${lei}:${a}`);
export const isRead = (lei: string, a: string) => !!artDoc(lei, a)?.r;
export function markRead(lei: string, arts: string[], on = true) {
  putAll(arts.map((a) => [`a:${lei}:${a}`, on ? { r: Date.now(), n: (artDoc(lei, a)?.n ?? 0) + 1 } : {}]));
}

const unauto = new Map<string, Trecho>();
/** Trecho pela chave, inclusive os achados pelo programa (desde que a norma já esteja carregada). */
export function trechoOf(id: string): Trecho | undefined {
  const t = trechoById.get(id) ?? unauto.get(id);
  if (t) return t;
  const [lei, key] = id.split(':');
  const text = leiNow(lei);
  const a = text?.arts.get(artOf(fromKey(key)));
  if (a) for (const x of autoTrechos(lei, a, curated(lei, a.a))) unauto.set(x.id, x);
  return unauto.get(id);
}
const byArt = new Map<string, Trecho[]>();
for (const t of TRECHOS) {
  const k = `${t.lei}:${artOf(t.p)}`;
  (byArt.get(k) ?? byArt.set(k, []).get(k)!).push(t);
}
/** Trechos escolhidos à mão de um artigo. */
export const curated = (lei: string, a: string) => byArt.get(`${lei}:${a}`) ?? [];

/**
 * Grava uma resposta. `from` é o registro de antes dela; `was` é o resultado já gravado, quando a resposta está
 * sendo corrigida ("foi no chute", "conte como certa").
 */
export function answerTrecho(id: string, from: TrechoDoc | undefined, ok: boolean, f: Form, sec: number, c?: Conf, was?: boolean) {
  const now = Date.now();
  const a: Try = c === undefined ? [now, ok ? 1 : 0, f, Math.min(300, Math.round(sec))] : [now, ok ? 1 : 0, f, Math.min(300, Math.round(sec)), c];
  const s = schedule(from, ok, f, c, now);
  const lim = Math.max(1, horizon(examDate()) - 2);
  put(`l:${id}`, { h: [...(from?.h ?? []), a].slice(-16), n: (from?.n ?? 0) + 1, e: (from?.e ?? 0) + (ok ? 0 : 1), iv: s.iv, ef: s.ef, due: addDays(today(), Math.min(s.iv, lim)) });
  if (was === undefined) count({ lq: 1, lok: ok ? 1 : 0 });
  else if (was !== ok) count({ lok: ok ? 1 : -1 });
}

// ---------- em que pé está ----------
export interface TrechoState {
  t: Trecho;
  d?: TrechoDoc;
  lvl: Level;
  /** peso: o da aula, repartido entre os trechos dela */
  w: number;
  due: string | null;
}
export interface ArtState {
  lei: string;
  a: string;
  ts: TrechoState[];
  words: number;
  read: boolean;
}
export interface LessonLei {
  id: string;
  l: Lesson;
  faixas: Faixa[];
  ts: TrechoState[];
  /** artigos com trecho cobrado, na ordem da aula */
  arts: ArtState[];
  /** todos os artigos ligados à aula */
  all: number;
  mix: Mix;
  /** trechos já respondidos e aproveitamento neles; null com menos de 4 */
  seen: number;
  score: number | null;
  due: number;
}
export interface LeiModel {
  v: number;
  ts: Map<string, TrechoState>;
  lessons: Map<string, LessonLei>;
  /** só o que cai nos editais em foco, por peso */
  focus: LessonLei[];
  mix: Mix;
}
const zero = (): Mix => ({ novo: 0, lendo: 0, reforcar: 0, consolidar: 0, dominado: 0 });
export function mixOf(ts: { lvl: Level; w?: number }[]): Mix {
  const m = zero();
  const tot = ts.reduce((a, x) => a + (x.w ?? 1), 0) || 1;
  for (const x of ts) m[x.lvl] += (x.w ?? 1) / tot;
  if (!ts.length) m.novo = 1;
  return m;
}
const words = new Map(LEIS.flatMap((l) => l.pages.flatMap((p) => p[3].map((a, i) => [`${l.id}:${a}`, p[4][i]] as const))));
/** A aula e os trechos dela: ligação fixa, montada uma vez. */
const LINKS = [...FAIXAS].flatMap(([id, faixas]) => {
  const l = lessonById.get(id);
  if (!l) return [];
  const arts: { lei: string; a: string; ts: Trecho[]; words: number }[] = [];
  let all = 0;
  for (const f of faixas)
    for (const a of f.arts) {
      all++;
      const ts = curated(f.lei, a).filter((t) => covers(f, t.lei, t.p));
      if (ts.length) arts.push({ lei: f.lei, a, ts, words: words.get(`${f.lei}:${a}`) ?? 0 });
    }
  return [{ id, l, faixas, arts, all }];
});
export const lessonsOf = (lei: string, a: string) => LINKS.filter((x) => x.faixas.some((f) => f.lei === lei && f.arts.includes(a))).map((x) => x.l);

const score = (d: TrechoDoc, now: number) => itemScore(2, d.h!.map((a): Attempt => [a[0], a[1], 0, a[3], a[4]]), now).s;
let memo: LeiModel | null = null;
export function leiModel(m: Model = model()): LeiModel {
  if (memo?.v === getVersion()) return memo;
  const now = Date.now();
  const t = today();
  const ts = new Map<string, TrechoState>();
  for (const x of TRECHOS) {
    const d = trechoDoc(x.id);
    ts.set(x.id, { t: x, d, lvl: levelTrecho(x, d, now), w: 0, due: d?.due ?? null });
  }
  const lessons = new Map<string, LessonLei>();
  for (const x of LINKS) {
    const arts = x.arts.map((a) => ({ lei: a.lei, a: a.a, words: a.words, read: isRead(a.lei, a.a), ts: a.ts.map((y) => ts.get(y.id)!) }));
    const own = arts.flatMap((a) => a.ts);
    const w = (m.by.get(x.id)?.w ?? 0) / Math.max(1, own.reduce((a, y) => a + (y.t.top ? 1.6 : 1), 0));
    for (const y of own) y.w += w * (y.t.top ? 1.6 : 1);
    const seen = own.filter((y) => y.d?.h?.length);
    lessons.set(x.id, {
      id: x.id,
      l: x.l,
      faixas: x.faixas,
      ts: own,
      arts,
      all: x.all,
      mix: mixOf(own.map((y) => ({ lvl: y.lvl, w: y.t.top ? 1.6 : 1 }))),
      seen: seen.length,
      score: seen.length >= 4 ? seen.reduce((a, y) => a + score(y.d!, now), 0) / seen.length : null,
      due: own.filter((y) => y.due && y.due <= t).length,
    });
  }
  const focus = [...lessons.values()].filter((x) => (m.by.get(x.id)?.w ?? 0) > 0 && x.ts.length).sort((a, b) => m.by.get(b.id)!.w - m.by.get(a.id)!.w);
  const mix = zero();
  const tot = focus.reduce((a, x) => a + m.by.get(x.id)!.w, 0) || 1;
  for (const x of focus) for (const k of Object.keys(mix) as Level[]) mix[k] += (x.mix[k] * m.by.get(x.id)!.w) / tot;
  if (!focus.length) mix.novo = 1;
  memo = { v: getVersion(), ts, lessons, focus, mix };
  return memo;
}
/** A letra da lei em um edital qualquer, pesada pelas aulas dele. */
export function leiExam(e: Edital, lm = leiModel()): { mix: Mix; n: number } {
  const ws = examWeights(e);
  const mix = zero();
  let tot = 0;
  const ids = new Set<string>();
  for (const x of lm.lessons.values()) {
    const w = ws.get(x.id);
    if (!w || !x.ts.length) continue;
    tot += w;
    x.ts.forEach((t) => ids.add(t.t.id));
    for (const k of Object.keys(mix) as Level[]) mix[k] += x.mix[k] * w;
  }
  if (!tot) return { mix: { ...mix, novo: 1 }, n: 0 };
  for (const k of Object.keys(mix) as Level[]) mix[k] /= tot;
  return { mix, n: ids.size };
}

/** "CTN, arts. 113 a 118; CF, art. 146" */
export function faixaText(fs: Faixa[]): string {
  return fs
    .map((f) => {
      const l = leiById.get(f.lei);
      if (!l) return '';
      const order = l.pages.flatMap((p) => p[3]);
      return `${l.curto}, ${f.arts.length > 1 ? 'arts.' : 'art.'} ${span(f.arts, order)}`;
    })
    .filter(Boolean)
    .join('; ');
}

// ---------- o que fazer ----------
/** leitura técnica, com releitura: palavras por minuto */
const WPM = 170;
/** primeiro contato com um artigo: quantos trechos treinar logo depois de ler */
export const FIRST = 3;
const PART_MIN = 11;
/** Ordem de treino: os que mais caem primeiro. */
export const rank = (ts: TrechoState[]) => [...ts].sort((a, b) => Number(!!b.t.top) - Number(!!a.t.top));
export const pendingArts = (x: LessonLei) => x.arts.filter((a) => !a.read);
const artMin = (a: ArtState) => a.words / WPM + Math.min(FIRST, a.ts.length) * PER_T;
/** Próxima parte da leitura de uma aula: uns dez minutos, sem cortar artigo. */
export function nextPart(x: LessonLei, again = false): { arts: ArtState[]; min: number; part: number; parts: number } {
  const groups: ArtState[][] = [[]];
  let acc = 0;
  for (const a of x.arts) {
    const c = artMin(a);
    if (acc && acc + c > PART_MIN * 1.15) (groups.push([]), (acc = 0));
    groups.at(-1)!.push(a);
    acc += c;
  }
  const i = groups.findIndex((g) => g.some((a) => !a.read));
  const at = i < 0 ? 0 : i;
  const arts = i < 0 || again ? groups[at] : groups[at].filter((a) => !a.read);
  return { arts, min: Math.max(3, Math.round(arts.reduce((s, a) => s + artMin(a), 0))), part: at + 1, parts: groups.length };
}
const started = (id: string, m: Model) => !!m.by.get(id)?.studied || m.outside.has(id);
/** Aulas já estudadas que ainda têm artigo sem ler, da que mais rende para a que menos rende. */
export function pendingLei(m: Model = model(), lm = leiModel(m)): LessonLei[] {
  const worth = (x: LessonLei) => {
    const left = pendingArts(x);
    const share = left.length / x.arts.length;
    const min = left.reduce((a, y) => a + artMin(y), 0);
    return ((m.by.get(x.id)!.w + 0.0005) * share) / Math.max(2, min) / (x.seen && share < 1 ? 0.7 : 1);
  };
  return lm.focus.filter((x) => started(x.id, m) && pendingArts(x).length).sort((a, b) => worth(b) - worth(a));
}
const urgency = (x: TrechoState, t: string) => (x.w + 1e-5) * (x.lvl === 'reforcar' ? 2 : 1) * (1 + Math.min(2, Math.max(0, (Date.parse(t) - Date.parse(x.due!)) / DAY) / Math.max(1, x.d?.iv ?? 1)));
/** Trechos que vencem hoje, do mais urgente para o menos. Fora do foco, esperam. */
export function dueTrechos(m: Model = model(), lm = leiModel(m)): TrechoState[] {
  const t = today();
  return [...lm.ts.values()].filter((x) => x.due && x.due <= t && x.w > 0).sort((a, b) => urgency(b, t) - urgency(a, t));
}
/** Trechos de artigos já lidos que ainda não foram testados. */
export function freshTrechos(m: Model = model(), lm = leiModel(m)): TrechoState[] {
  const out = new Map<string, TrechoState>();
  for (const x of lm.focus) for (const a of x.arts) if (a.read) for (const y of a.ts) if (!y.d?.h?.length) out.set(y.t.id, y);
  return [...out.values()].sort((a, b) => b.w - a.w);
}
/** O que entra no plano do dia. */
export function leiPlan(m: Model = model()) {
  const lm = leiModel(m);
  const due = dueTrechos(m, lm).length;
  const fresh = freshTrechos(m, lm).length;
  return {
    due,
    fresh,
    read: pendingLei(m, lm)
      .slice(0, 4)
      .map((x) => {
        const p = nextPart(x);
        return { id: x.id, t: x.l.t, s: x.l.s, min: p.min, arts: partText(p.arts), part: p.parts > 1 ? `parte ${p.part} de ${p.parts}` : '' };
      }),
  };
}
export function partText(arts: { lei: string; a: string }[]): string {
  const by = new Map<string, string[]>();
  for (const x of arts) (by.get(x.lei) ?? by.set(x.lei, []).get(x.lei)!).push(x.a);
  return faixaText([...by].map(([lei, a]) => ({ lei, arts: a })));
}

// ---------- diagnóstico ----------
export type Diag = 'letra' | 'conceito' | 'ambos';
export const DIAG: Record<Diag, [string, string]> = {
  letra: ['Entende o conceito, erra a letra', 'Releia os artigos e treine os trechos: a teoria já está no lugar.'],
  conceito: ['Sabe o texto, falta aplicar', 'Faça questões do assunto: decorar o artigo não resolveu os casos.'],
  ambos: ['Falta base nos dois', 'Volte à aula antes de insistir no texto da lei.'],
};
/** Compara o que as questões e os trechos dizem sobre o mesmo assunto. */
export function diagnose(x: LessonLei, m: Model = model()): Diag | null {
  const c = m.by.get(x.id);
  if (!c || c.m === null || c.n < 3 || x.score === null) return null;
  if (x.score < 0.62) return c.m >= 0.68 ? 'letra' : c.m < 0.6 ? 'ambos' : null;
  return x.score >= 0.75 && c.m < 0.6 ? 'conceito' : null;
}

export interface Miss {
  t: Trecho;
  e: number;
  n: number;
  rate: number;
}
/** Dispositivos com maior índice de erro, entre os respondidos pelo menos duas vezes. */
export function misses(ids?: Set<string>): { disp: { lei: string; p: Path; e: number; n: number; ids: string[] }[]; cats: { c: Cat; e: number; n: number }[] } {
  const by = new Map<string, { lei: string; p: Path; e: number; n: number; ids: string[] }>();
  const cats = new Map<Cat, { c: Cat; e: number; n: number }>();
  for (const [k, d] of list<TrechoDoc>('l:')) {
    const id = k.slice(2);
    const t = trechoOf(id);
    if (!t || !d.n || (ids && !ids.has(id))) continue;
    const key = `${t.lei}:${t.p}`;
    const r = by.get(key) ?? by.set(key, { lei: t.lei, p: t.p, e: 0, n: 0, ids: [] }).get(key)!;
    r.e += d.e ?? 0;
    r.n += d.n;
    r.ids.push(id);
    const c = cats.get(t.c) ?? cats.set(t.c, { c: t.c, e: 0, n: 0 }).get(t.c)!;
    c.e += d.e ?? 0;
    c.n += d.n;
  }
  // com poucas respostas, a taxa crua engana: puxa para a média
  const w = (r: { e: number; n: number }) => (r.e + 0.5) / (r.n + 2);
  return { disp: [...by.values()].filter((r) => r.e && r.n >= 2).sort((a, b) => w(b) - w(a) || b.e - a.e), cats: [...cats.values()].filter((r) => r.n >= 5).sort((a, b) => b.e / b.n - a.e / a.n) };
}

export interface LeiState {
  trechos: number;
  mix: Mix;
  read: number;
  arts: number;
}
/** Progresso de uma norma ou de uma página dela. */
export function normaState(id: string, page?: string, lm = leiModel()): LeiState {
  const l = leiById.get(id)!;
  const arts = l.pages.filter((p) => !page || p[0] === page).flatMap((p) => p[3]);
  const ts = arts.flatMap((a) => curated(id, a)).map((t) => lm.ts.get(t.id)!);
  return { trechos: ts.length, mix: mixOf(ts.map((x) => ({ lvl: x.lvl }))), read: arts.filter((a) => isRead(id, a)).length, arts: arts.length };
}
/** "ctn 174", "cf 150 vi", "art. 41 da 8.112": o dispositivo que a pessoa digitou, se existir. */
export function citation(q: string): { lei: string; a: string; p: Path } | null {
  const s = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d)\.(\d{3})/g, '$1$2').replace(/\/(19|20)\d\d/g, '');
  const name = (l: (typeof LEIS)[number]) => [l.id, l.id.replace(/^(l|lc|dl)(\d+)$/, '$2'), l.curto.toLowerCase().replace(/[^a-z0-9]/g, '')].filter((x) => x.length > 1);
  const words = s.replace(/\b(arts?|artigos?|lei|lc|dl|complementar|decreto|da|do|de|inciso|alinea|paragrafo|n[ºo]?)\b\.?/g, ' ').replace(/[,.;]/g, ' ').split(/\s+/).filter(Boolean);
  for (const l of LEIS) {
    const i = words.findIndex((w) => name(l).includes(w));
    if (i < 0) continue;
    const rest = words.filter((_, k) => k !== i);
    const a = rest.shift()?.replace(/[ºo°]$/, '').toUpperCase();
    if (!a || !/^\d+(-[A-Z])?$/.test(a) || !pageOf(l.id, a)) continue;
    let p: Path = a;
    for (let k = 0; k < rest.length; k++) {
      const w = rest[k].replace(/[ºo°]$/, '');
      if (/^§?(\d+|u|unico)(-[a-z])?$/.test(w)) p += w.includes('u') ? '§u' : '§' + w.replace('§', '').toUpperCase();
      else if (w === '§') p += '§' + (rest[++k] ?? '').replace(/[ºo°]$/, '').toUpperCase();
      else if (/^[ivxl]+(-[a-z])?$/.test(w)) p += '.' + w.toUpperCase();
      else if (/^[a-z]$/.test(w)) p += '.' + w;
      else return null;
    }
    return { lei: l.id, a, p };
  }
  return null;
}
export const pageOf = (lei: string, a: string) => leiById.get(lei)?.pages.find((p) => p[3].includes(a));

// preferências do leitor: valem só neste aparelho
export interface Prefs {
  marks: boolean;
  cover: boolean;
}
const PREF = 'tf.leitor';
export const prefs = (): Prefs => {
  try {
    return { marks: true, cover: false, ...JSON.parse(localStorage.getItem(PREF) ?? '{}') };
  } catch {
    return { marks: true, cover: false };
  }
};
export const savePrefs = (p: Partial<Prefs>) => {
  try {
    localStorage.setItem(PREF, JSON.stringify({ ...prefs(), ...p }));
  } catch {
    /* vale só nesta tela */
  }
};
