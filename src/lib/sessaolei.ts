// Sessões da Lei Seca: ler e testar os artigos de uma aula, rever o que vence, treinar por filtro e questões de prova.
import { TRECHOS, leiById, lessonById, trechoById } from '../content';
import { artOf, covers, parents, type Cat, type Trecho } from '../content/leis';
import { autoTrechos } from './autotrecho';
import { examItem, type ExamItem } from './exercicio';
import { curated, dueTrechos, faixaText, freshTrechos, leiModel, leiNow, loadLei, nextPart, pageOf, partText, rank, trechoDoc, trechoOf, FIRST, type TrechoState } from './lei';
import { dice, formFor, mixUp, type Form } from './letra';

export type LeiKind = 'aula' | 'revisao' | 'treino' | 'prova';
export type Step =
  | { k: 'ler'; lei: string; a: string }
  | { k: 'x'; id: string; f: Form; s: number; again?: number }
  | { k: 'q'; ids: string[]; s: number };
export interface Reply {
  id: string;
  ok: boolean;
  f: Form;
  /** repetição dentro da mesma sessão: não entra no placar */
  again?: boolean;
}
export interface LeiSession {
  id: string;
  kind: LeiKind;
  arg: string;
  q: string;
  t: string;
  sub: string;
  /** disciplina, para a cor */
  s?: string;
  steps: Step[];
  i: number;
  done: Reply[];
  start: number;
  at: number;
  end?: number;
}

const KEY = 'tf.lei';
export function openLei(): LeiSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LeiSession | null;
    return s && !s.end && Date.now() - s.at < 3 * 864e5 && s.i < s.steps.length ? s : null;
  } catch {
    return null;
  }
}
export function saveLei(s: LeiSession | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento: vale só nesta tela */
  }
}
/** Normas que a sessão usa: o texto delas precisa estar carregado. */
export const leisOf = (s: LeiSession) => [...new Set(s.steps.flatMap((x) => (x.k === 'ler' ? [x.lei] : x.k === 'x' ? [x.id.split(':')[0]] : x.ids.map((i) => i.split(':')[0]))))];

/** remete a outro ponto do texto: fora do artigo, a alternativa ficaria sem sentido */
const CONTEXT = /\b(este|deste|neste|desse|nesse|mesmo) (artigo|parágrafo|inciso|capítulo)|\b(artigos?|parágrafos?|incisos?|alíneas?|itens?) (anterior|seguinte|precedente)|\b(no|do|ao|pelo) (caput|§|inciso|parágrafo)|\bnos? termos do (inciso|§)|\ba que se refer|\breferid[oa]s?\b|\b(o|a|dos?|das?|aos?) (inciso|§§?|alínea)/i;

const seed = () => Math.floor(Math.random() * 2 ** 31);
export const stepFor = (t: Trecho, f?: Form): Step => ({ k: 'x', id: t.id, f: f ?? formFor(t, trechoDoc(t.id)), s: seed() });
/** Nunca dois trechos seguidos do mesmo artigo: um entrega o outro. */
function apart(ts: Trecho[]): Trecho[] {
  const out = [...ts];
  const key = (t: Trecho) => `${t.lei}:${artOf(t.p)}`;
  for (let i = 1; i < out.length; i++)
    if (key(out[i]) === key(out[i - 1])) {
      const j = out.findIndex((t, k) => k > i && key(t) !== key(out[i - 1]));
      if (j > 0) out.splice(i, 0, ...out.splice(j, 1));
    }
  return out;
}
/** Um trecho por dispositivo: dois no mesmo texto se respondem. */
const single = (ts: TrechoState[], n: number) => {
  const seen = new Set<string>();
  const out: TrechoState[] = [];
  for (const x of ts) {
    const k = `${x.t.lei}:${x.t.p}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length >= n) break;
  }
  return out;
};

export async function buildLei(kind: LeiKind, arg: string, p: URLSearchParams): Promise<LeiSession | string> {
  const lm = leiModel();
  const base = { id: Date.now().toString(36), kind, arg, q: p.toString(), i: 0, done: [], start: Date.now(), at: Date.now() };
  const n = Number(p.get('n')) || 0;
  if (kind === 'aula') {
    const x = lm.lessons.get(arg);
    if (!x || !x.arts.length) return 'Esta aula ainda não tem artigos ligados.';
    const { arts, part, parts } = nextPart(x, p.has('tudo'));
    const steps: Step[] = [];
    // lê um artigo, testa na hora e deixa um trecho para depois do artigo seguinte: lembrar custa, e é isso que fixa
    let late: Trecho[] = [];
    for (const a of arts) {
      steps.push({ k: 'ler', lei: a.lei, a: a.a });
      const ts = rank(a.ts)
        .filter((y) => p.has('tudo') || !y.d?.h?.length)
        .slice(0, FIRST)
        .map((y) => y.t);
      const now = ts.length > 2 ? ts.slice(0, 2) : ts;
      steps.push(...now.map((t) => stepFor(t)), ...late.map((t) => stepFor(t)));
      late = ts.slice(now.length);
    }
    steps.push(...late.map((t) => stepFor(t)));
    return { ...base, t: x.l.t, sub: `${partText(arts)}${parts > 1 ? `, parte ${part} de ${parts}` : ''}`, s: x.l.s, steps };
  }
  if (kind === 'revisao') {
    const want = n || 18;
    const due = single(dueTrechos(undefined, lm), want);
    const fresh = single(freshTrechos(undefined, lm), Math.max(0, want - due.length));
    const ts = [...due, ...fresh].slice(0, want).map((x) => x.t);
    if (!ts.length) return 'Nenhum trecho para hoje. Leia os artigos de uma aula para começar.';
    return { ...base, t: 'Revisão da lei seca', sub: `${ts.length} ${ts.length === 1 ? 'trecho' : 'trechos'}`, steps: apart(mixUp(ts, Math.random)).map((t) => stepFor(t)) };
  }

  // filtros: norma, página, artigo, aula, categoria ou só o que foi errado
  const lei = p.get('lei') ?? '';
  const page = p.get('pg');
  const art = p.get('art');
  const aula = p.get('aula');
  const cat = p.get('cat') as Cat | null;
  const only = p.has('erros');
  const ids = p.get('ids')?.split(',').filter(Boolean);
  const l = leiById.get(lei);
  const arts = art ? [art] : page ? l?.pages.find((x) => x[0] === page)?.[3] : undefined;
  const faixas = aula ? lm.lessons.get(aula)?.faixas : undefined;
  const focus = new Set(lm.focus.flatMap((x) => x.ts.map((t) => t.t.id)));
  const keep = (t: Trecho) =>
    (!lei || t.lei === lei) && (!arts || arts.includes(artOf(t.p))) && (!faixas || faixas.some((f) => covers(f, t.lei, t.p))) && (!cat || t.c === cat) && (!only || !!trechoDoc(t.id)?.e) && (!ids || ids.includes(t.id));
  let pool = TRECHOS.filter(keep);
  // sem escolher norma nem aula, vale o que cai no foco
  if (!lei && !aula && !ids && focus.size) pool = pool.filter((t) => focus.has(t.id));
  if (kind === 'treino') {
    if (arts && l && pool.length < 4 && !only) {
      // artigo sem trechos escolhidos: usa os que o programa acha no texto
      const text = await loadLei(lei);
      for (const a of arts) pool.push(...autoTrechos(lei, text.arts.get(a)!, curated(lei, a)).filter(keep));
    }
    if (ids) for (const id of ids) if (!pool.some((t) => t.id === id)) {
      await loadLei(id.split(':')[0]);
      const t = trechoOf(id);
      if (t) pool.push(t);
    }
    if (!pool.length) return only ? 'Nenhum trecho errado neste recorte.' : 'Estes artigos não têm expressões para treinar. Leia o texto e siga para os próximos.';
    const score = (t: Trecho) => {
      const x = lm.ts.get(t.id);
      const d = trechoDoc(t.id);
      const last = d?.h?.at(-1);
      const age = last ? (Date.now() - last[0]) / 864e5 : 99;
      return (last && !last[1] ? 3 : !last ? 2 : Math.min(1.8, age / 12)) * (t.top ? 1.4 : 1) * (age < 0.3 ? 0.2 : 1) * (x?.lvl === 'dominado' ? 0.5 : 1) * (0.8 + Math.random() * 0.4);
    };
    const want = n || Math.min(15, Math.max(5, pool.length));
    const ts = single(pool.map((t) => ({ t, u: score(t) })).sort((a, b) => b.u - a.u).map(({ t }) => ({ t }) as TrechoState), want).map((x) => x.t);
    const name = aula ? (lessonById.get(aula)?.t ?? 'Treino') : art ? `${l?.curto}, art. ${art}` : page ? (pageOf(lei, page)?.[1] ?? l!.nome) : l ? l.nome : only ? 'Trechos que você errou' : 'Treino da lei seca';
    return { ...base, t: name, sub: aula && faixas ? faixaText(faixas) : `${ts.length} ${ts.length === 1 ? 'trecho' : 'trechos'}${cat ? `, só ${CATNAME[cat]}` : ''}`, s: aula ? lessonById.get(aula)?.s : l?.s, steps: apart(ts).map((t) => stepFor(t)) };
  }

  // estilo prova: cinco alternativas de dispositivos diferentes, de preferência do mesmo capítulo
  await Promise.all([...new Set(pool.map((t) => t.lei))].slice(0, 8).map(loadLei));
  // a alternativa é o dispositivo com a frase do caput que o introduz: precisa caber e fazer sentido sozinha
  const textOf = (t: Trecho) => leiNow(t.lei)?.disp.get(t.p)?.[1] ?? '';
  const leadOf = (t: Trecho) => parents(t.p).map((p) => leiNow(t.lei)?.disp.get(p)?.[1] ?? '').filter(Boolean).at(-1) ?? '';
  const fits = pool.filter((t) => {
    const s = textOf(t);
    return !!s && !/:\s*$/.test(s) && s.length <= 330 && s.length + leadOf(t).length <= 420;
  });
  const alone = fits.filter((t) => !CONTEXT.test(textOf(t)) && !CONTEXT.test(leadOf(t)));
  const good = alone.length >= 15 ? alone : fits;
  const want = n || 8;
  const groups = new Map<string, Trecho[]>();
  for (const t of good) {
    const k = `${t.lei}:${pageOf(t.lei, artOf(t.p))?.[0]}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(t);
  }
  const need = (t: Trecho) => {
    const d = trechoDoc(t.id);
    const last = d?.h?.at(-1);
    return (last && !last[1] ? 3 : last ? 1.6 : 0.8) * (t.top ? 1.3 : 1) * (0.6 + Math.random() * 0.8);
  };
  const sets = [...groups.values()].flatMap((ts) => {
    const out: Trecho[][] = [];
    const rest = ts.map((t) => ({ t, u: need(t) })).sort((a, b) => b.u - a.u).map((x) => x.t);
    while (rest.length >= 5) {
      const set: Trecho[] = [];
      for (let i = 0; i < rest.length && set.length < 5; ) if (set.some((x) => x.p === rest[i].p)) i++;
      else set.push(...rest.splice(i, 1));
      if (set.length < 5) break;
      out.push(mixUp(set, Math.random));
    }
    return out.map((set) => ({ set, u: set.reduce((a, t) => a + need(t), 0) }));
  });
  const steps = sets
    .sort((a, b) => b.u - a.u)
    .slice(0, want)
    .map(({ set }): Step => ({ k: 'q', ids: set.map((t) => t.id), s: seed() }));
  if (!steps.length) return 'São precisos pelo menos cinco dispositivos neste recorte para montar questões.';
  return { ...base, t: 'Literalidade, estilo prova', sub: aula ? (lessonById.get(aula)?.t ?? '') : l ? l.nome : 'Trechos do seu foco', s: aula ? lessonById.get(aula)?.s : l?.s, steps };
}
const CATNAME: Record<Cat, string> = { p: 'prazos e números', e: 'exceções e alcance', v: 'pode, deve e vedado', c: 'quem faz', d: 'conceitos' };

/** Questão de cinco alternativas de um passo, sempre a mesma para a mesma semente. */
export function itemOf(x: Extract<Step, { k: 'q' }>): ExamItem | null {
  const ts = x.ids.map((id) => trechoById.get(id)).filter((t): t is Trecho => !!t);
  return ts.length === x.ids.length ? examItem(ts, (t) => leiNow(t.lei)?.disp, x.s) : null;
}
/** Trecho errado volta alguns passos depois, com outro exercício, no máximo duas vezes. */
export function retry(s: LeiSession, x: Extract<Step, { k: 'x' }>) {
  const t = trechoOf(x.id);
  if (!t || (x.again ?? 0) >= 2) return;
  const f: Form = x.f === 0 ? 1 : t.x.length >= 2 ? 0 : 1;
  const at = Math.min(s.steps.length, s.i + 4 + Math.floor(dice(x.s)() * 2));
  s.steps.splice(at, 0, { k: 'x', id: x.id, f, s: seed(), again: (x.again ?? 0) + 1 });
}
