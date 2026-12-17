// As contas do aprendizado, sem tela e sem banco: o que cada resposta prova, quanto se esquece
// e quando rever. Nada aqui depende do resto do app, para poder ser testado sozinho.
import { iso } from './dates';

/** Confiança declarada ao responder: 0 chute, 1 dúvida, 2 certeza. */
export type Conf = 0 | 1 | 2;
/** [hora, acertou, alternativa escolhida, segundos, confiança] — respostas antigas não têm confiança */
export type Attempt = [number, 0 | 1, number, number, Conf?];

export const DAY = 864e5;
/** aproveitamento que fecha uma aula e mantém a revisão em dia */
export const PASS = 0.7;
/** dominar exige domínio alto, em questões diferentes e em dias diferentes */
export const MASTER = 0.8;
export const MASTER_Q = 4;
export const MASTER_DAYS = 2;
/** abaixo disto, o assunto pede reforço */
export const WEAK = 0.6;

/** Quanto um acerto prova: no chute quase nada, na dúvida em parte. Sem registro de confiança, quase tudo. */
export const credit = (ok: boolean | number, c?: Conf | null) => (!ok ? 0 : c === 0 ? 0.25 : c === 1 ? 0.8 : c === 2 ? 1 : 0.9);

/** Aproveitamento de uma sessão, já descontada a sorte. */
export const grade = (xs: { ok: boolean; c?: Conf | null }[]) => (xs.length ? xs.reduce((a, x) => a + credit(x.ok, x.c), 0) / xs.length : 0);

// Acertar uma difícil prova mais; errar uma fácil também.
const HARD_OK = [0.8, 1, 1.25];
const HARD_NO = [1.25, 1, 0.8];
/** a evidência perde metade da força neste prazo, em dias */
const HALF = 45;
const decay = (t: number, now: number) => Math.pow(0.5, Math.max(0, now - t) / DAY / HALF);

/**
 * Nota e peso de UMA questão. Repetir a mesma questão logo em seguida quase não acrescenta nada:
 * só o acerto com dias de intervalo mostra que ficou na memória. Errar de novo sempre conta inteiro.
 * Questão que você errou e depois acertou vale menos que a certa de primeira, porque pode ter sido
 * decorada; o desconto some depois de três acertos com cinco dias ou mais de intervalo.
 */
export function itemScore(n: number, h: Attempt[], now: number): { s: number; e: number } {
  const k = Math.max(0, Math.min(2, n - 1));
  let W = 0;
  let S = 0;
  let prev = 0;
  let missed = false;
  let proof = 0;
  for (const [t, ok, , , c] of h) {
    if (ok && c !== 0 && prev && t - prev >= 5 * DAY) proof++;
    if (!ok) {
      missed = true;
      proof = 0;
    }
    const news = !prev || !ok ? 1 : 0.15 + 0.85 * (1 - Math.exp(-Math.max(0, t - prev) / DAY / 5));
    const w = news * (ok ? HARD_OK[k] : HARD_NO[k]) * (!ok && c === 2 ? 1.3 : 1) * decay(t, now);
    W = W * (1 - 0.5 * news) + w;
    S = S * (1 - 0.5 * news) + w * credit(ok, c) * (missed ? Math.min(1, 0.7 + 0.1 * proof) : 1);
    prev = t;
  }
  return { s: W ? S / W : 0, e: Math.min(1.25, W) };
}

export interface Evidence {
  /** domínio de 0 a 1; null sem evidência suficiente */
  m: number | null;
  /** peso da evidência: cada questão diferente soma no máximo 1,25 */
  e: number;
  /** questões diferentes já respondidas */
  n: number;
  /** dias diferentes em que o assunto foi testado */
  days: number;
}

/** Domínio de um assunto. Parte de uma suposição baixa e só sobe com acertos em questões diferentes. */
export function evidence(items: { n: number; h: Attempt[] }[], cards: [number, number] | undefined, now: number): Evidence {
  let W = 1;
  let S = 0.35;
  let n = 0;
  const days = new Set<string>();
  for (const q of items) {
    if (!q.h.length) continue;
    const { s, e } = itemScore(q.n, q.h, now);
    W += e;
    S += e * s;
    n++;
    for (const a of q.h) days.add(iso(new Date(a[0])));
  }
  if (cards) {
    // flashcard é autoavaliação: vale um pouco menos que uma questão
    const k = 0.8 * decay(cards[0], now);
    W += k;
    S += k * 0.95 * cards[1];
    days.add(iso(new Date(cards[0])));
  }
  const e = W - 1;
  return { m: e < 0.3 ? null : S / W, e, n, days: days.size };
}

// ---------- esquecimento ----------
/** Chance de ainda lembrar: 90% no dia marcado para a revisão e caindo depois disso. */
export const recall = (elapsed: number, iv: number) => 1 / (1 + Math.max(0, elapsed) / (9 * Math.max(1, iv)));
/** Quanto do domínio resta depois de `elapsed` dias sem rever (1 = revisão em dia). */
export const fade = (elapsed: number, iv: number) => Math.min(1, recall(elapsed, iv) / 0.9);

export type Level = 'novo' | 'lendo' | 'reforcar' | 'consolidar' | 'dominado';
/** Estudado é uma coisa, dominado é outra: aqui se decide em que pé está cada assunto. */
export function levelOf(x: { st?: string; m: number | null; n: number; days: number; avail: number }): Level {
  const studied = x.st === 'feita' || x.st === 'reforco';
  const master = x.m !== null && x.m >= MASTER && x.n >= Math.min(MASTER_Q, Math.max(2, x.avail)) && x.days >= MASTER_DAYS;
  if (!studied) return master ? 'dominado' : x.st === 'lendo' ? 'lendo' : 'novo';
  if (x.st === 'reforco' || (x.m !== null && x.m < WEAK)) return 'reforcar';
  return master ? 'dominado' : 'consolidar';
}

// ---------- quando rever ----------
export interface Sched {
  /** intervalo atual, em dias */
  iv: number;
  /** facilidade: quanto o intervalo cresce a cada lembrança */
  ef: number;
}
export const START: Sched = { iv: 1, ef: 2.5 };
const EF = (x: number) => Math.round(Math.max(1.4, Math.min(2.8, x)) * 100) / 100;

/**
 * Próximo intervalo. Cresce quando você lembra (mais se lembrou com folga ou com atraso), encolhe quando
 * hesita e volta ao começo quando esquece. Revisar antes da hora não aumenta o intervalo.
 */
export function nextReview(p: Sched, g: number, elapsed: number): Sched & { lapse: boolean } {
  const iv = Math.max(1, p.iv);
  if (g < 0.5) return { iv: 1, ef: EF(p.ef - 0.2), lapse: true };
  if (g < PASS) return { iv: Math.max(1, Math.round(iv / 2)), ef: EF(p.ef - 0.1), lapse: false };
  const real = elapsed > iv ? iv + (elapsed - iv) * 0.6 : elapsed;
  const good = (g - PASS) / (1 - PASS);
  // a primeira revisão em dia já abre o intervalo para 3 a 6 dias; daí em diante ele se multiplica
  const grown = Math.max(Math.round(real * p.ef * (0.8 + 0.35 * good)), iv < 3 && elapsed >= iv ? Math.round(2.6 + 3.4 * good) : 0);
  const next = elapsed < iv ? Math.max(iv, grown) : Math.max(iv + 1, grown);
  return { iv: Math.min(180, next), ef: elapsed < iv ? p.ef : EF(p.ef + (g >= 0.95 ? 0.08 : g >= 0.85 ? 0.03 : -0.05)), lapse: false };
}

/** Escolhe, dentro da folga (que pode ser maior para adiar), o dia com menos revisões marcadas: evita que tudo vença junto. */
export function spread(target: number, slack: number, load: (d: number) => number, max = Infinity, later = slack): number {
  const hi = Math.max(1, Math.min(max, target + later));
  const lo = Math.max(1, Math.min(hi, target - slack));
  let best = Math.max(lo, Math.min(hi, target));
  let low = load(best);
  for (let d = lo; d <= hi; d++) {
    const c = load(d) + Math.abs(d - target) * 0.1;
    if (c < low) {
      low = c;
      best = d;
    }
  }
  return best;
}
/** folga permitida para mover uma revisão, em dias */
export const slackOf = (iv: number) => (iv < 4 ? 0 : Math.min(7, Math.max(1, Math.round(iv * 0.15))));

/** Distribui itens em atraso pelos próximos dias, respeitando o que cabe em cada um. Devolve o dia (0 = hoje) de cada item. */
export function redistribute(count: number, room: (d: number) => number): number[] {
  const out: number[] = [];
  for (let d = 0; out.length < count && d < 60; d++) for (let k = Math.max(0, Math.floor(room(d))); k > 0 && out.length < count; k--) out.push(d);
  while (out.length < count) out.push(60);
  return out;
}

// ---------- caderno de erros ----------
/** dias até a próxima volta, conforme o que já foi provado */
const ERROR_STEPS = [1, 4, 10, 20];
/**
 * Próxima volta de uma questão do caderno. Acerto com certeza vale 1,5 ponto e acerto na dúvida vale 1; a questão
 * sai com 3 pontos seguidos: dois acertos com certeza ou três no total (um a mais, se já foi errada três vezes).
 * Chute não avança, e acerto no chute fora do caderno entra nele, porque ainda não prova conhecimento.
 */
export function errorStep(p: { on: boolean; sk: number; miss: number }, ok: boolean, c?: Conf | null): { in: number; sk: number } | null {
  if (!ok) return { in: ERROR_STEPS[0], sk: 0 };
  if (!p.on) return c === 0 ? { in: 3, sk: 1.5 } : null;
  if (c === 0) return { in: 2, sk: p.sk };
  const sk = p.sk + (c === 2 ? 1.5 : 1);
  if (sk >= (p.miss >= 3 ? 4 : 3)) return null;
  return { in: Math.max(1, Math.round(ERROR_STEPS[Math.floor(sk)] * (c === 1 ? 0.7 : 1))), sk };
}
