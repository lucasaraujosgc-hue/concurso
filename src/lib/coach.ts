// Avisos e recomendações do painel: o que merece atenção agora e por quê.
import { lessonById, subjectOf } from '../content';
import { diffDays, hm, iso, today } from './dates';
import { dueErrors, dueReviews, examState, forecast, hits, model, ready, routine, sims, weakLessons, type LessonState, type Model } from './engine';
import { DAY } from './learn';
import { diagnose, leiModel } from './lei';
import { patterns, report, type Pattern } from './report';
import { openLei } from './sessaolei';

const pc = (x: number) => `${Math.round(x * 100)}%`;
const one = (x: number) => `${(x * 100).toFixed(1).replace('.', ',')}%`;

export interface Alert {
  id: string;
  /** grave: aparece primeiro e em vermelho */
  hard: boolean;
  t: string;
  sub: string;
  act?: string;
  href?: string;
  /** ação feita na hora, em vez de abrir uma tela */
  run?: 'repartir';
}
export function alerts(m: Model = model()): Alert[] {
  const out: Alert[] = [];
  const r = routine(m);
  const f = forecast(m);
  const e = m.exams[0];
  const due = dueReviews(m);
  const late = due.filter((x) => x.late > 0);
  // o que venceu antes do começo da contagem não é atraso, mas pesa no dia: dá para repartir também
  const from = m.s.start ?? '';
  const old = from && from <= today() ? due.filter((x) => !x.late && x.due! < from) : [];
  const pile = late.length + old.length;
  const day = m.s.week.reduce((a, b) => a + b, 0) / Math.max(1, m.s.week.filter(Boolean).length);
  if (pile >= 4 && pile * 10 > day * 0.3)
    out.push({
      id: 'revisoes',
      hard: late.length * 10 > day,
      t: old.length ? `${pile} revisões acumuladas` : `${late.length} revisões atrasadas`,
      sub: old.length
        ? 'Vêm de antes do começo da contagem e não contam como atraso. O plano de hoje traz as mais urgentes; as outras podem ser repartidas pelos próximos dias.'
        : 'O plano de hoje já traz as mais urgentes. As outras podem ser repartidas pelos próximos dias.',
      act: 'Repartir',
      run: 'repartir',
    });
  if (r.idle !== null && r.idle >= 3) out.push({ id: 'parado', hard: true, t: `Você está há ${r.idle} dias sem estudar`, sub: 'Comece por uma revisão de 10 minutos: é o jeito mais rápido de retomar.' });
  const wd = (new Date().getDay() + 6) % 7;
  if (r.last.goal && r.last.done < r.last.goal * 0.7 && wd <= 2)
    out.push({ id: 'semana', hard: false, t: `Semana passada: ${hm(r.last.done)} de ${hm(r.last.goal)}`, sub: 'Se a rotina mudou, ajuste os minutos por dia, e o plano se adapta.', act: 'Ajustar', href: '/ajustes' });
  else if (r.week.due >= 120 && r.week.done < r.week.due * 0.6 && wd >= 3)
    out.push({ id: 'ritmo', hard: false, t: `Semana ${hm(r.week.due - r.week.done)} abaixo do previsto`, sub: 'Dê preferência a revisões e ao caderno de erros: rendem mais em pouco tempo.' });
  if (f.daysLeft < 0) out.push({ id: 'data', hard: true, t: 'A data da prova já passou', sub: 'Informe a nova data ou priorize outro edital: o que você já estudou em comum continua valendo.', act: 'Ajustar', href: '/ajustes' });
  // o ritmo aparece sempre no cartão do edital; só vira aviso quando falta muito
  else if (f.slack !== null && f.reach < 0.6 && f.rest > 0 && m.order.some((x) => x.done))
    out.push({
      id: 'prazo',
      hard: true,
      t: `Neste ritmo, você estuda ${pc(f.reach)} do edital até a prova`,
      sub: `O plano põe na frente as aulas que mais pesam (${e?.curto ?? 'concurso principal'}). Para ver tudo e terminar três semanas antes, seriam ${hm(f.need)} por semana.`,
      act: 'Ajustar',
      href: '/ajustes',
    });
  const er = dueErrors(m).length;
  if (er >= 40) out.push({ id: 'erros', hard: false, t: `${er} erros para refazer`, sub: 'Estão vencidos no caderno. O plano traz até 20 por dia, começando pelos marcados com certeza e pelos repetidos.', act: 'Refazer 20', href: '/sessao/erros?n=20' });
  return out.sort((a, b) => Number(b.hard) - Number(a.hard)).slice(0, 3);
}

export interface Advice {
  id: string;
  icon: string;
  t: string;
  why: string;
  act: string;
  href: string;
  s?: string;
  /** pontos em jogo, em fração da prova: define a ordem */
  gain: number;
}
export const trainLesson = (id: string, n = 10) => `/sessao/treino/aula.${id}?n=${n}&l=${id}`;
export const trainSubject = (s: string, n = 10) => `/sessao/treino/disc.${s}?n=${n}&s=${s}`;

/** Próximo passo para um assunto fraco, conforme o motivo dos erros. */
export function remedy(x: LessonState, ps: Pattern[] = []): { act: string; href: string } {
  const theory = (x.m ?? 0) < 0.45 || ps.some((p) => (p.id === 'conteudo' || p.id === 'certeza') && p.lessons.includes(x.l.id));
  return theory ? { act: 'Reler a aula', href: `/aula/${x.l.id}` } : { act: 'Treinar 10', href: trainLesson(x.l.id) };
}

export function recommend(m: Model = model(), max = 4): Advice[] {
  const now = Date.now();
  const e = m.exams[0];
  const all = hits(m);
  const near = all.filter((h) => now - h.t < 45 * DAY);
  const ps = patterns(all, now).list;
  const rows = new Map(report(near, (h) => h.l).map((r) => [r.k, r]));
  const out: Advice[] = [];
  const worth = (x: LessonState) => (x.w1 >= 0.004 ? `, e o assunto vale ${one(x.w1)} da prova` : '');

  // assuntos fracos que pesam
  for (const x of weakLessons(m).slice(0, 6)) {
    const r = rows.get(x.l.id);
    const why = x.ret < 0.85 && (x.m ?? 0) / x.ret >= 0.7 ? `Você dominava, mas está há ${daysSince(x)} dias sem rever: hoje o domínio estimado é de ${pc(x.m!)}` : `Domínio de ${pc(x.m!)}${r?.sure && r.sure >= 2 ? `, com ${r.sure} erros marcados com certeza` : ''}`;
    out.push({ id: 'fraco:' + x.l.id, icon: 'alvo', t: x.l.t, why: why + worth(x), ...(x.ret < 0.85 && x.done ? { act: 'Revisar', href: `/revisar/${x.l.id}` } : remedy(x, ps)), s: x.l.s, gain: (x.w1 || x.w) * (0.85 - x.m!) });
  }
  // conceito firme, letra fraca: o erro que só aparece na prova
  for (const x of leiModel(m).focus) {
    const c = m.by.get(x.id)!;
    if (diagnose(x, m) !== 'letra') continue;
    out.push({ id: 'letra:' + x.id, icon: 'lei', t: x.l.t, why: `Você acerta ${pc(c.m!)} nas questões e ${pc(x.score!)} na letra da lei${worth(c)}`, act: 'Treinar a letra', href: `/letra/treino?aula=${x.id}&novo=1`, s: x.l.s, gain: (c.w1 || c.w) * (0.85 - x.score!) * 0.6 });
  }
  // acerto na sorte: parece bom, mas não é
  for (const r of rows.values()) {
    const x = m.by.get(r.k);
    if (!x?.w || r.luck < 2 || r.luck < r.ok * 0.34 || out.some((o) => o.id.endsWith(':' + r.k))) continue;
    out.push({ id: 'sorte:' + r.k, icon: 'dado', t: x.l.t, why: `${r.luck} dos ${r.ok} acertos foram no chute${worth(x)}`, act: 'Reler a aula', href: `/aula/${r.k}`, s: x.l.s, gain: (x.w1 || x.w) * 0.35 });
  }
  if (e) {
    const st = examState(e, m);
    // parte da prova abaixo do mínimo: elimina, mesmo com nota alta no resto
    if (st.all.cover >= 0.2) {
      const rd = ready(e, m);
      const low = rd.parts.filter((p) => p.min && p.v * 100 < p.min).sort((a, b) => a.v * 100 - a.min - (b.v * 100 - b.min))[0];
      if (low) {
        const best = st.subjects.filter((s) => s.d.part === low.id).sort((a, b) => b.max - b.pts - (a.max - a.pts))[0];
        out.push({
          id: 'minimo',
          icon: 'edital',
          t: `${low.t}: abaixo do mínimo`,
          why: `Estimativa de ${pc(low.v)} para um mínimo de ${low.min}%. O maior ganho está em ${best.d.t}`,
          act: 'Ver no edital',
          href: `/edital/${e.id}`,
          gain: 0.02 + (low.min / 100 - low.v) * 0.1,
        });
      }
    }
    // disciplina abandonada
    const seen = new Map<string, number>();
    for (const h of all) if (h.s) seen.set(h.s, h.t);
    const share = new Map<string, number>();
    for (const s of st.subjects) for (const t of s.topics) for (const x of t.l) share.set(x.l.s, (share.get(x.l.s) ?? 0) + t.share / t.l.length);
    const cold = [...seen].filter(([s, t]) => now - t > 12 * DAY && (share.get(s) ?? 0) >= 0.04).sort((a, b) => (share.get(b[0]) ?? 0) - (share.get(a[0]) ?? 0))[0];
    if (cold)
      out.push({
        id: 'parada:' + cold[0],
        icon: 'simulado',
        t: subjectOf(cold[0]).t,
        why: `Sem questões há ${Math.floor((now - cold[1]) / DAY)} dias, e a disciplina vale ${one(share.get(cold[0])!)} da prova`,
        act: 'Treinar 10',
        href: trainSubject(cold[0]),
        s: cold[0],
        gain: (share.get(cold[0]) ?? 0) * 0.12,
      });
    const last = sims().at(-1);
    if (st.all.cover >= 0.2 && (!last || now - last.end > 14 * DAY))
      out.push({ id: 'simulado', icon: 'simulado', t: 'Hora de um simulado', why: last ? `O último foi há ${Math.floor((now - last.end) / DAY)} dias. Ele mostra o que o treino por assunto esconde` : 'Você já estudou o bastante para medir tempo e resistência', act: 'Escolher', href: '/simulados', gain: 0.012 });
  }
  if (ps[0]) out.push({ id: 'padrao:' + ps[0].id, icon: 'erros', t: `${ps[0].t}: ${pc(ps[0].share)} dos seus erros`, why: ps[0].act.replace(/\.$/, ''), act: 'Ver padrões', href: '/desempenho?ver=erros', gain: 0.008 + ps[0].share * 0.012 });

  // variedade: no máximo dois assuntos fracos entre as prioridades
  out.sort((a, b) => b.gain - a.gain);
  const pickd: Advice[] = [];
  let weak = 0;
  for (const a of out) {
    if (pickd.length >= max) break;
    if (a.id.startsWith('fraco:') && ++weak > 2) continue;
    pickd.push(a);
  }
  for (const a of out) if (pickd.length < max && !pickd.includes(a)) pickd.push(a);
  return pickd;
}
export const daysSince = (x: LessonState) => {
  const t = x.d.rv?.at(-1)?.[0] ?? x.d.t1;
  return t ? diffDays(iso(new Date(t)), today()) : 0;
};

// ---------- retomar ----------
export interface Resume {
  t: string;
  sub: string;
  href: string;
  at: number;
}
const OPEN = 'tf.cartoes';
export interface OpenReview {
  id: string;
  i: number;
  pts: number;
  at: number;
}
/** Flashcards interrompidos: ficam neste aparelho por dois dias. */
export function openReview(): OpenReview | null {
  try {
    const r = JSON.parse(localStorage.getItem(OPEN) ?? 'null') as OpenReview | null;
    return r && lessonById.has(r.id) && Date.now() - r.at < 2 * DAY ? r : null;
  } catch {
    return null;
  }
}
export function saveReview(r: OpenReview | null) {
  try {
    if (r) localStorage.setItem(OPEN, JSON.stringify(r));
    else localStorage.removeItem(OPEN);
  } catch {
    /* sem armazenamento: a revisão recomeça do primeiro cartão */
  }
}
/** A última atividade interrompida: sessão de questões, treino de lei, flashcards ou aula pela metade. */
export function resume(ses: { t: string; i: number; ids: string[]; start: number; at?: number } | null, m: Model = model()): Resume | null {
  const out: Resume[] = [];
  if (ses) out.push({ t: ses.t, sub: `Parado na questão ${ses.i + 1} de ${ses.ids.length}`, href: '/sessao/atual', at: ses.at ?? ses.start });
  const lei = openLei();
  if (lei) out.push({ t: lei.t, sub: `Lei seca, parada no passo ${lei.i + 1} de ${lei.steps.length}`, href: '/letra/atual', at: lei.at });
  const r = openReview();
  if (r) out.push({ t: lessonById.get(r.id)!.t, sub: `Revisão parada no flashcard ${r.i + 1} de ${lessonById.get(r.id)!.cards.length}`, href: `/revisar/${r.id}`, at: r.at });
  const les = m.order.filter((x) => x.d.st === 'lendo' && (x.d.pos ?? 0) > 0.02 && Date.now() - (x.d.at ?? 0) < 10 * DAY).sort((a, b) => (b.d.at ?? 0) - (a.d.at ?? 0))[0];
  if (les) out.push({ t: les.l.t, sub: `Aula lida até ${pc(les.d.pos!)}`, href: `/aula/${les.l.id}`, at: les.d.at ?? 0 });
  return out.sort((a, b) => b.at - a.at)[0] ?? null;
}
/** Regra do caderno de erros, dita do mesmo jeito em todas as telas. */
export const ERROR_RULE = 'Questão errada volta no dia seguinte, depois em 4 e em 10 dias. Sai com dois acertos marcados como certeza ou três no total. Acerto no chute também entra, para confirmar.';
