// O plano do dia: reparte o tempo disponível entre teoria, revisão, lei seca, questões e simulado.
// Só contas: recebe o retrato do momento e devolve a lista do dia.

/** tipos de tempo: a = aula, r = revisão, t = questões, p = simulado, l = lei seca */
export type Act = 'a' | 'r' | 't' | 'p' | 'l';
/** `lei` é ler e testar os artigos de uma aula; `letra`, rever os trechos que vencem */
export type Kind = 'reforco' | 'revisao' | 'erros' | 'aula' | 'treino' | 'simulado' | 'etapa' | 'nivel' | 'lei' | 'letra' | 'discursiva';
export const ACT_OF: Record<Kind, Act> = { reforco: 'r', revisao: 'r', erros: 't', aula: 'a', treino: 't', simulado: 'p', etapa: 'p', nivel: 'p', lei: 'l', letra: 'l', discursiva: 'p' };

export interface Cand {
  id: string;
  t: string;
  s?: string;
  min: number;
  why: string;
  kind: Kind;
  /** aula já começada */
  reading?: boolean;
}
export interface PlanIn {
  /** minutos: meta de hoje e já estudados */
  goal: number;
  done: number;
  weekend: boolean;
  daysLeft: number;
  /** fração do edital já estudada */
  cover: number;
  /** aulas já abertas ou estudadas */
  studied: number;
  /** fração do tempo de estudo, até três semanas antes da prova, que a teoria restante pede */
  pace: number;
  /** não dá para ver a trilha inteira: as aulas vêm por peso, fora da ordem da trilha */
  short?: boolean;
  /** minutos por tipo nos últimos 7 dias */
  recent: Partial<Record<Act, number>>;
  /** lei seca: trechos que vencem, novos de artigos já lidos, leituras pendentes e minutos já feitos hoje */
  lei?: { due: number; fresh: number; read: Cand[]; done: number };
  /** vencidos, já em ordem de prioridade */
  reinf: Cand[];
  reviews: Cand[];
  errors: number;
  /** próximas aulas, na ordem da trilha */
  lessons: Cand[];
  etapa: Cand | null;
  /** dias desde o último simulado; null se nunca fez */
  sim: number | null;
  /** discursiva: dias desde a última entregue (null se nunca) e a próxima proposta; `open` é uma já começada */
  disc?: { wait: number | null; next: Cand | null; open?: boolean };
}
export interface PlanItem extends Cand {
  /** questões, quando a atividade tem tamanho variável */
  n?: number;
  /** só cabe parte da aula hoje */
  part?: boolean;
}
export interface Plan {
  phase: 'base' | 'meio' | 'final';
  items: PlanItem[];
  /** fração do tempo de hoje por tipo */
  mix: Record<Act, number>;
  /** por que o plano está assim */
  note: string;
  /** meta já cumprida ou dia livre: tudo é opcional */
  extra: boolean;
  /** o que fica para os próximos dias, sem acumular hoje */
  later: { reviews: number; errors: number; trechos: number };
}

const SHARE: Record<Plan['phase'], Record<Act, number>> = {
  base: { a: 0.5, r: 0.25, t: 0.25, p: 0, l: 0 },
  meio: { a: 0.35, r: 0.3, t: 0.25, p: 0.1, l: 0 },
  final: { a: 0.1, r: 0.35, t: 0.3, p: 0.25, l: 0 },
};
// em cada fase, a lei seca tira a parte dela de todas as outras
const LEI: Record<Plan['phase'], number> = { base: 0.13, meio: 0.17, final: 0.22 };
const ACTS: Act[] = ['a', 'r', 't', 'p', 'l'];
/** tempo mínimo e máximo de teoria fora da reta final: o ritmo se ajusta para a trilha terminar antes da prova */
const PACE = [0.2, 0.6];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pc = (x: number) => `${Math.round(x * 100)}%`;
/** minutos por questão em treino, com a leitura do comentário */
export const PER_Q = 1.6;
/** minutos por trecho de lei, com a leitura da correção */
export const PER_T = 0.45;
const SIM = 75;

export function makePlan(x: PlanIn): Plan {
  const phase: Plan['phase'] = x.daysLeft <= 30 || x.cover >= 0.95 ? 'final' : x.daysLeft <= 75 || x.cover >= 0.6 ? 'meio' : 'base';
  const left0 = Math.max(0, x.goal - x.done);
  const extra = left0 < 8;
  const room = extra ? 30 : left0;
  const base = { ...SHARE[phase] };
  // o ritmo da teoria acompanha o prazo; na reta final, só entra o que falta do edital, e na última semana nada
  const a = phase !== 'final' ? Math.max(PACE[0], Math.min(PACE[1], x.pace)) : x.daysLeft <= 7 ? 0 : Math.max(0.05, Math.min(0.35, 1 - x.cover));
  for (const k of ['r', 't', 'p'] as const) base[k] *= (1 - a) / (1 - base.a);
  base.a = a;
  const share = { ...base };
  let note = phase === 'final' ? 'Reta final: menos teoria, mais revisão, questões e simulado.' : '';

  // compensa o desequilíbrio da última semana
  const last = (k: Act) => x.recent[k] ?? 0;
  const tot = sum(ACTS.map(last)) - last('l');
  if (tot >= 120) {
    for (const k of ['a', 'r', 't'] as const) share[k] = Math.max(base[k] ? 0.08 : 0, Math.min(0.75, share[k] + 0.5 * (share[k] - last(k) / tot)));
    const was = last('a') / tot;
    const t = (last('t') + last('p')) / tot;
    if (was > base.a + 0.2) note ||= `Nos últimos 7 dias, ${pc(was)} do tempo foi teoria. Hoje entram mais questões e revisão.`;
    else if (t > base.t + base.p + 0.25 && phase !== 'final') note ||= `Nos últimos 7 dias, ${pc(t)} do tempo foi questão. Hoje a trilha volta a andar.`;
  }
  // revisão vencida puxa tempo do resto, sem parar a teoria que o prazo pede (até 75% do dia quando o atraso é grande)
  // um reforço por dia quando há fila de revisões: ele custa o dobro do tempo
  const due = [...x.reinf.slice(0, x.reviews.length >= 3 ? 1 : 2), ...x.reviews];
  const dueMin = sum(due.map((c) => c.min));
  const heavy = dueMin > room * 1.5;
  if (dueMin > room * share.r) {
    const up = Math.min(heavy ? 0.75 : phase === 'final' ? 0.6 : Math.max(0.4, 0.85 - base.a), dueMin / room) - share.r;
    if (up > 0) {
      share.r += up;
      share.a = Math.max(0.05, share.a - up * (heavy ? 0.7 : 0.4));
      share.t = Math.max(0.1, share.t - up * (heavy ? 0.3 : 0.6));
    }
  }
  if (heavy) note = `${due.length} revisões esperando: hoje elas vêm antes de aula nova.`;
  // caderno de erros cheio tira um pouco da aula nova: avançar em cima de erro velho só aumenta a fila
  if (!heavy && phase !== 'final' && x.errors > 25) {
    const up = Math.min(0.14, (x.errors - 25) * 0.004, Math.max(0, share.a - 0.15));
    share.t += up;
    share.a -= up;
  }
  const total = sum(ACTS.map((k) => share[k]));
  const letters = x.lei && (x.lei.due || x.lei.fresh || x.lei.read.length) ? LEI[phase] : 0;
  for (const k of ACTS) share[k] *= (1 - letters) / total;
  share.l = letters;

  const rev: PlanItem[] = [];
  const aula: PlanItem[] = [];
  const quest: PlanItem[] = [];
  const prova: PlanItem[] = [];
  const letra: PlanItem[] = [];
  const lei: PlanItem[] = [];
  let left = room;
  const take = (list: PlanItem[], i: PlanItem) => {
    list.push(i);
    left -= i.min;
  };

  // discursiva começada (escrita ou à espera da correção): termina-se antes de tudo o que for de prova
  const dc = x.disc?.next;
  if (dc && x.disc!.open && room >= 15) take(prova, dc);
  // simulado: um por semana, quando há base, tempo e nenhuma fila grande de revisões
  const ready = x.studied >= 12 || x.cover >= 0.2;
  const wait = x.sim ?? 99;
  if (!extra && !heavy && ready && wait >= 7 && left >= 60 && (x.weekend || wait >= 14 || phase === 'final'))
    take(prova, {
      kind: 'simulado',
      id: '',
      t: 'Simulado da semana',
      min: SIM,
      why: x.sim === null ? 'Você ainda não fez nenhum no formato da prova' : `O último foi há ${x.sim} dias`,
    });
  else if (x.etapa && !heavy && left >= x.etapa.min) take(prova, x.etapa);
  // discursiva nova: uma por semana (a cada 4 dias na reta final), fora do dia do simulado e com tempo para escrever
  const nova = dc && !x.disc!.open && !extra && !heavy && !prova.some((p) => p.kind === 'simulado');
  if (nova && left >= dc.min + 5 && (x.disc!.wait ?? 99) >= (phase === 'final' ? 4 : 7)) take(prova, dc);

  let rb = Math.max(10, room * share.r);
  for (const c of due) {
    if (rev.length && rb < c.min * 0.6) break;
    if (left < c.min * 0.5 && rev.length) break;
    take(rev, c);
    rb -= c.min;
  }

  // lei seca: primeiro o que vence, depois a leitura dos artigos de uma aula já estudada
  let nT = 0;
  if (x.lei && letters) {
    const lb = extra ? 8 : Math.max(0, x.goal * share.l - x.lei.done);
    const queue = x.lei.due + Math.min(x.lei.fresh, 8);
    nT = Math.min(queue, 45, Math.max(x.lei.due >= 6 ? 10 : 0, Math.floor((x.lei.read.length && !heavy && x.lei.due <= 30 ? lb * 0.6 : lb) / PER_T)));
    if (heavy) nT = Math.min(nT, 12);
    if (nT >= 5 && left >= 5 && (lb >= 3 || x.lei.due >= 12))
      take(letra, {
        kind: 'letra',
        id: '',
        n: nT,
        t: `Rever ${nT} trechos de lei`,
        min: Math.max(3, Math.ceil(nT * PER_T)),
        why: x.lei.due ? `${x.lei.due} ${x.lei.due === 1 ? 'trecho vence' : 'trechos vencem'} hoje: palavras que a banca troca, na hora de lembrar` : 'Trechos de artigos que você já leu e ainda não testou',
      });
    else nT = 0;
    const c = x.lei.read[0];
    const room2 = lb - sum(letra.map((i) => i.min));
    if (c && !heavy && !extra && left >= c.min * 0.8 && (room2 >= Math.min(5, c.min * 0.5) || (!letra.length && !x.lei.done && room >= 45))) take(lei, c);
  }

  // questões reservam a sua parte antes da teoria
  const tb = x.studied < 2 && !x.errors ? 0 : Math.max(0, Math.min(left, room * share.t));
  let ab = Math.max(0, left - Math.max(tb, Math.min(x.errors, 4) * PER_Q));
  // na reta final, o tempo que sobra vai para questões, não para aula nova
  if (phase === 'final') ab = Math.min(ab, room * share.a * 1.5);
  for (const c of x.lessons) {
    const first = !aula.length;
    if (heavy && !c.reading) break;
    if (first ? !(ab >= Math.min(20, c.min * 0.5) || (c.reading && left >= 10) || (phase !== 'final' && !rev.length && !x.errors && !prova.length)) : ab < c.min * 0.8 || aula.length >= 4) break;
    // aula maior que o tempo: estuda uma parte, o sistema guarda onde parou
    const part = ab < c.min * 0.85;
    take(aula, part ? { ...c, part, min: Math.min(c.min, Math.max(15, Math.round(ab / 5) * 5)) } : c);
    ab -= c.min;
  }
  // o caderno de erros vem antes do treino; sobra um quarto para questões inéditas, que medem o que você sabe
  const q = left < 5 ? 0 : Math.floor(left / PER_Q);
  const cap = Math.min(50, Math.max(25, Math.ceil(q * 0.6)));
  let nErr = Math.min(x.errors, cap, Math.ceil(q * 0.75));
  if (q - nErr < 5 || x.studied < 2) nErr = Math.min(x.errors, cap, q);
  if (nErr)
    take(quest, {
      kind: 'erros',
      id: '',
      n: nErr,
      t: `Caderno de erros: ${nErr} ${nErr === 1 ? 'questão' : 'questões'}`,
      min: Math.ceil(nErr * PER_Q),
      why: 'Cada erro volta até você provar que aprendeu',
    });
  const more = Math.min(phase === 'final' ? 45 : 30, Math.floor(left / PER_Q));
  if (more >= 5 && x.studied >= 2) take(quest, { kind: 'treino', id: '', n: more, t: `Treino: ${more} questões`, min: Math.round(more * PER_Q), why: 'Assuntos que mais pesam e em que você mais erra' });

  if (x.short && phase !== 'final' && aula.length) note ||= 'O tempo até a prova não cobre a trilha inteira: as aulas que mais pesam passaram na frente.';
  // começa lembrando, segue para a teoria, lê a lei e fecha com questões
  const items = [...prova, ...rev, ...letra, ...aula, ...lei, ...quest];
  const used = sum(items.map((i) => i.min)) || 1;
  const mix = { a: 0, r: 0, t: 0, p: 0, l: 0 };
  for (const i of items) mix[ACT_OF[i.kind]] += i.min / used;
  return { phase, items, mix, note, extra, later: { reviews: Math.max(0, x.reinf.length + x.reviews.length - rev.length), errors: Math.max(0, x.errors - nErr), trechos: Math.max(0, (x.lei?.due ?? 0) - nT) } };
}
