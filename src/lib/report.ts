// Leitura das respostas: relatórios, padrões de erro e o indicador de preparação. Só contas.
import { DAY, type Conf } from './learn';

/** Uma resposta dada, com o que interessa para os relatórios. */
export interface Hit {
  t: number;
  ok: 0 | 1;
  c?: Conf;
  sec: number;
  id: string;
  /** primeira vez que a questão foi respondida */
  first: boolean;
  /** já tinha acertado esta questão há 5 dias ou mais */
  knew: boolean;
  s?: string;
  l?: string;
  b: string;
  o: string;
  /** dificuldade */
  n: number;
  /** motivo do erro, escolhido por você */
  why?: string;
}

// ---------- relatórios ----------
export interface Row {
  k: string;
  /** respostas e acertos */
  n: number;
  ok: number;
  /** questões diferentes */
  q: number;
  /** inéditas (primeira resposta) e repetidas */
  fn: number;
  fok: number;
  rn: number;
  rok: number;
  /** acertos no chute e erros com certeza */
  luck: number;
  sure: number;
}
export function report(hits: Hit[], key: (h: Hit) => string | undefined): Row[] {
  const out = new Map<string, Row & { ids: Set<string> }>();
  for (const h of hits) {
    const k = key(h);
    if (!k) continue;
    let r = out.get(k);
    if (!r) out.set(k, (r = { k, n: 0, ok: 0, q: 0, fn: 0, fok: 0, rn: 0, rok: 0, luck: 0, sure: 0, ids: new Set() }));
    r.n++;
    r.ok += h.ok;
    r.ids.add(h.id);
    if (h.first) {
      r.fn++;
      r.fok += h.ok;
    } else {
      r.rn++;
      r.rok += h.ok;
    }
    if (h.ok && h.c === 0) r.luck++;
    if (!h.ok && h.c === 2) r.sure++;
  }
  return [...out.values()].map(({ ids, ...r }) => ({ ...r, q: ids.size }));
}
export const rate = (ok: number, n: number) => (n ? ok / n : null);

/** Duas janelas seguidas do mesmo tamanho, para dizer se melhorou. */
export function trend(hits: Hit[], now: number, span: number) {
  const a = { n: 0, ok: 0 };
  const b = { n: 0, ok: 0 };
  for (const h of hits) {
    const age = (now - h.t) / DAY;
    const w = age < span ? a : age < span * 2 ? b : null;
    if (!w) continue;
    w.n++;
    w.ok += h.ok;
  }
  return { now: a, before: b, diff: a.n >= 5 && b.n >= 5 ? a.ok / a.n - b.ok / b.n : null };
}

/** Confiança × resultado: [chute, dúvida, certeza] → acertos e erros. */
export function calibration(hits: { ok: 0 | 1 | boolean; c?: Conf | null }[]) {
  const t = [0, 1, 2].map(() => ({ ok: 0, no: 0 }));
  let n = 0;
  for (const h of hits)
    if (h.c !== undefined && h.c !== null) {
      n++;
      if (h.ok) t[h.c].ok++;
      else t[h.c].no++;
    }
  return { n, t };
}

// ---------- padrões de erro ----------
export type PatternId = 'conteudo' | 'confusao' | 'leitura' | 'conta' | 'certeza' | 'esqueci' | 'pressa' | 'facil';
export interface Pattern {
  id: PatternId;
  t: string;
  /** erros com este padrão e fração do total de erros */
  n: number;
  share: number;
  /** o que fazer */
  act: string;
  /** aulas em que ele mais aparece */
  lessons: string[];
}
const PATTERNS: [PatternId, string, string, (h: Hit) => boolean][] = [
  ['certeza', 'Erros com certeza', 'O conceito está trocado, e treinar mais só repete o erro. Leia o comentário, volte ao trecho da aula e escreva a regra certa nas notas.', (h) => h.c === 2],
  ['conteudo', 'Falta de conteúdo', 'Releia a aula antes de fazer mais questões deste assunto.', (h) => h.why === 'conteudo'],
  ['confusao', 'Conceitos confundidos', 'Faça um quadro de duas colunas com o que muda entre os conceitos e depois um treino misto.', (h) => h.why === 'confusao'],
  ['leitura', 'Erro de leitura', 'O conteúdo você tem. Sublinhe o comando (correta, incorreta, exceto) antes de olhar as alternativas.', (h) => h.why === 'leitura'],
  ['conta', 'Erro de conta', 'Refaça no rascunho, um passo por linha, e confira a ordem de grandeza antes de marcar.', (h) => h.why === 'conta'],
  ['esqueci', 'Sabia e esqueceu', 'Você já tinha acertado estas questões. Ponha as revisões em dia antes de avançar na trilha.', (h) => h.knew],
  ['pressa', 'Resposta apressada', 'Erros em menos de 20 segundos. Leia as cinco alternativas até o fim antes de marcar.', (h) => h.sec > 0 && h.sec < 20],
  ['facil', 'Erro em questão fácil', 'Falha de base: reveja os flashcards do assunto.', (h) => h.n === 1],
];
/** Padrões que aparecem em pelo menos três erros e 15% do total, do mais frequente ao menos. */
export function patterns(hits: Hit[], now: number, span = 60): { errors: number; list: Pattern[] } {
  const bad = hits.filter((h) => !h.ok && now - h.t < span * DAY);
  const list = PATTERNS.map(([id, t, act, f]) => {
    const xs = bad.filter(f);
    const by = new Map<string, number>();
    for (const h of xs) if (h.l) by.set(h.l, (by.get(h.l) ?? 0) + 1);
    const lessons = [...by].sort((a, b) => b[1] - a[1]).map(([l]) => l);
    return { id, t, act, n: xs.length, share: bad.length ? xs.length / bad.length : 0, lessons: lessons.slice(0, 3) };
  })
    .filter((p) => p.n >= 3 && p.share >= 0.15)
    .sort((a, b) => b.n - a.n);
  return { errors: bad.length, list };
}

// ---------- indicador de preparação ----------
export interface ReadyIn {
  /** cada aula do edital: fração dos pontos da prova, parte, domínio e evidência */
  items: { w: number; part: string; m: number | null; e: number; n: number }[];
  parts: { id: string; t: string; min: number }[];
  /** simulados deste concurso nos últimos 60 dias */
  sims: { n: number; score: number; t: number }[];
}
export interface Ready {
  /** pontos que se espera fazer hoje, de 0 a 1, e a faixa em que deve cair */
  v: number;
  lo: number;
  hi: number;
  /** só pelo domínio e só pelos simulados */
  byMastery: number;
  bySims: number | null;
  trust: 'baixa' | 'média' | 'alta';
  /** fração da prova com pelo menos três questões diferentes respondidas */
  seen: number;
  parts: { id: string; t: string; min: number; v: number }[];
}
/** chute em prova de cinco alternativas */
export const GUESS = 0.2;
/** Chance de acertar uma questão do assunto: o que você sabe, mais a sorte no que não sabe. */
export const chance = (m: number | null) => GUESS + (1 - GUESS) * (m ?? 0);
export function readiness(x: ReadyIn, now: number): Ready {
  const total = x.items.reduce((a, i) => a + i.w, 0) || 1;
  let v = 0;
  let va = 0;
  let seen = 0;
  for (const i of x.items) {
    const w = i.w / total;
    const p = chance(i.m);
    v += w * p;
    va += w * w * ((p * (1 - p)) / (i.e + 2) + (i.m === null ? 0.02 : 0));
    if (i.n >= 3) seen += w;
  }
  const byMastery = v;
  // simulado pesa mais quanto maior e mais recente
  let sw = 0;
  let ss = 0;
  for (const s of x.sims) {
    const k = s.n * Math.pow(0.5, (now - s.t) / DAY / 30);
    sw += k;
    ss += k * s.score;
  }
  const bySims = sw ? ss / sw : null;
  if (bySims !== null) {
    const k = 0.6 * (sw / (sw + 60));
    v = v * (1 - k) + bySims * k;
  }
  // além do acaso, a prova real difere do banco daqui: pelo menos 5 pontos de margem
  const margin = 0.05 + 1.64 * Math.sqrt(va) + 0.08 * (1 - seen);
  const parts = x.parts.map((p) => {
    const it = x.items.filter((i) => i.part === p.id);
    const w = it.reduce((a, i) => a + i.w, 0);
    return { ...p, v: w ? it.reduce((a, i) => a + i.w * chance(i.m), 0) / w : 0 };
  });
  return { v, lo: Math.max(0, v - margin), hi: Math.min(1, v + margin), byMastery, bySims, trust: seen >= 0.7 && sw >= 60 ? 'alta' : seen >= 0.35 ? 'média' : 'baixa', seen, parts };
}

// ---------- análise de um simulado ----------
export interface SimIn {
  q: { id: string; n: number; l?: string; s?: string }[];
  /** 0 = acertou; null = em branco */
  ans: (number | null)[];
  conf?: (Conf | null)[];
  sec?: number[];
  /** 1 = já tinha sido respondida antes */
  rep?: (0 | 1)[];
  why?: (string | undefined)[];
}
export interface SimOut {
  ok: number;
  wrong: number;
  blank: number;
  /** nota sem os acertos no chute */
  solid: number | null;
  luck: number;
  sure: number;
  first: { n: number; ok: number } | null;
  again: { n: number; ok: number } | null;
  level: { n: number; ok: number }[];
  /** segundos por questão, nas certas e nas erradas */
  pace: { ok: number; no: number } | null;
  /** aulas com mais pontos perdidos */
  lessons: { l: string; no: number; n: number }[];
}
export function analyse(x: SimIn): SimOut {
  const ok = x.ans.filter((a) => a === 0).length;
  const blank = x.ans.filter((a) => a === null).length;
  const any = x.conf?.some((c) => c !== null && c !== undefined);
  let luck = 0;
  let sure = 0;
  const level = [0, 1, 2].map(() => ({ n: 0, ok: 0 }));
  const first = { n: 0, ok: 0 };
  const again = { n: 0, ok: 0 };
  const t = { ok: 0, no: 0, nOk: 0, nNo: 0 };
  const by = new Map<string, { no: number; n: number }>();
  x.q.forEach((q, i) => {
    const right = x.ans[i] === 0;
    if (right && x.conf?.[i] === 0) luck++;
    if (!right && x.ans[i] !== null && x.conf?.[i] === 2) sure++;
    const lv = level[Math.max(0, Math.min(2, q.n - 1))];
    lv.n++;
    if (right) lv.ok++;
    if (x.rep) {
      const g = x.rep[i] ? again : first;
      g.n++;
      if (right) g.ok++;
    }
    if (x.sec && x.ans[i] !== null) {
      if (right) (t.ok += x.sec[i]), t.nOk++;
      else (t.no += x.sec[i]), t.nNo++;
    }
    if (q.l) {
      const r = by.get(q.l) ?? { no: 0, n: 0 };
      r.n++;
      if (!right) r.no++;
      by.set(q.l, r);
    }
  });
  const n = x.q.length || 1;
  return {
    ok,
    wrong: x.ans.length - ok - blank,
    blank,
    solid: any ? (ok - luck) / n : null,
    luck,
    sure,
    first: x.rep ? first : null,
    again: x.rep ? again : null,
    level,
    pace: x.sec ? { ok: t.nOk ? t.ok / t.nOk : 0, no: t.nNo ? t.no / t.nNo : 0 } : null,
    lessons: [...by]
      .map(([l, r]) => ({ l, ...r }))
      .filter((r) => r.no)
      .sort((a, b) => b.no - a.no),
  };
}
