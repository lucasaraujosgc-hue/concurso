// Treino de discursiva: tentativas, correção pelo espelho e o que o plano sugere.
// Cada tentativa é um registro `dc:<id>`; a folha escrita à mão fica em `ink:dc:<id>` e o rascunho em `ink:dcr:<id>`.
import { DISCURSIVAS, discById, lessonById } from '../content';
import { CONTEUDO, EXPOSICAO, MAX_LINHAS, MIN_LINHAS, POR_LINHA } from '../content/discursiva';
import type { Discursiva } from '../content/types';
import type { InkDoc } from './ink';
import { get, list, put } from './store';

export { CONTEUDO, EXPOSICAO, MAX_LINHAS, MIN_LINHAS };

export interface DiscDoc {
  /** proposta */
  p: string;
  at: number;
  /** começou e entregou */
  t0: number;
  t1?: number;
  /** segundos de escrita com a tela aberta */
  sec: number;
  modo: 'tinta' | 'texto';
  /** resposta digitada e rascunho digitado */
  txt?: string;
  rs?: string;
  /** linhas usadas na folha */
  lin: number;
  st: 'escrevendo' | 'corrigindo' | 'feita' | 'descartada';
  /** correção: para cada item do espelho, 0 faltou, 1 parcial, 2 completo; e a exposição, de 0 a 2 */
  m?: (number | null)[];
  ex?: number | null;
  nota?: number;
  /** quando a correção foi salva */
  ok?: number;
}

export const docKey = (id: string) => `dc:${id}`;
export const inkKey = (id: string) => `ink:dc:${id}`;
export const rascKey = (id: string) => `ink:dcr:${id}`;
export const discDoc = (id: string): DiscDoc | undefined => get(docKey(id));
export const saveDisc = (id: string, d: Partial<DiscDoc>) => put(docKey(id), { ...get(docKey(id)), ...d, at: Date.now() });

/** Tentativas, da mais nova para a mais antiga. */
export function attempts(p?: string): [string, DiscDoc][] {
  return list<DiscDoc>('dc:')
    .filter(([, d]) => d && d.st !== 'descartada' && discById.has(d.p) && (!p || d.p === p))
    .map(([k, d]): [string, DiscDoc] => [k.slice(3), d])
    .sort((a, b) => b[1].t0 - a[1].t0);
}
/** Tentativa que ainda não terminou (escrevendo ou à espera da correção). */
export const unfinished = (p: string) => attempts(p).find(([, d]) => d.st !== 'feita')?.[0];
export const done = (p?: string) => attempts(p).filter(([, d]) => d.st === 'feita' && d.nota !== undefined);

/** Joga fora a tentativa (fica guardada, mas some das listas e do plano). */
export const discard = (id: string) => saveDisc(id, { st: 'descartada' });

export function startAttempt(p: string, modo: DiscDoc['modo']): string {
  const id = `${p}-${Date.now().toString(36)}`;
  put(docKey(id), { p, at: Date.now(), t0: Date.now(), sec: 0, modo, lin: 0, st: 'escrevendo' } satisfies DiscDoc);
  return id;
}

/** fração dos pontos de cada nível: faltou, parcial, completo */
export const LEVEL = [0, 0.5, 1];
/** Nota de 0 a 30, de meio em meio ponto. Item sem marca conta como faltou. */
export function score(d: Discursiva, m: (number | null)[] = [], ex: number | null = null): number {
  const c = d.e.reduce((a, [, pts], i) => a + pts * LEVEL[m[i] ?? 0], 0);
  return Math.round((c + EXPOSICAO * LEVEL[ex ?? 0]) * 2) / 2;
}
/** Linhas da folha com algum traço de caneta: cada traço pertence à linha em que começou. */
export function inkLines(doc?: InkDoc | null): number {
  const ls = new Set<string>();
  for (const s of doc?.s ?? []) if (s.t === 0 && /^l\d+$/.test(s.b)) ls.add(s.b);
  return ls.size;
}
/** Linhas de um texto digitado, na mesma conta da resposta-modelo: 72 letras por linha, parágrafo em linha nova. */
export const textLines = (t = '') =>
  t
    .split(/\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .reduce((a, p) => a + Math.max(1, Math.ceil(p.length / POR_LINHA)), 0);

export type LineState = 'vazia' | 'curta' | 'ok' | 'longa';
export const lineState = (n: number): LineState => (n === 0 ? 'vazia' : n < MIN_LINHAS ? 'curta' : n > MAX_LINHAS ? 'longa' : 'ok');

/** Aula estudada (feita, em reforço ou começada com boa parte lida). */
const studied = (id: string) => {
  const d = get(`les:${id}`);
  return !!d && (d.st === 'feita' || d.st === 'reforco' || (d.st === 'lendo' && (d.pos ?? 0) >= 0.6));
};
export const readyFor = (d: Discursiva) => d.aulas.filter(studied).length / d.aulas.length;
/** Pronta para escrever: a aula principal (a primeira da lista) já foi estudada; as outras completam. */
export const isReady = (d: Discursiva) => studied(d.aulas[0]);
export const aulasFaltando = (d: Discursiva) => d.aulas.filter((a) => !studied(a)).map((a) => lessonById.get(a)!);

export interface DiscSummary {
  s: string;
  /** notas, da mais nova para a mais antiga */
  notas: number[];
  /** média das três últimas */
  media: number | null;
  feitas: number;
  total: number;
}
export function summary(): DiscSummary[] {
  return ['tri', 'adu'].map((s) => {
    const notas = done()
      .filter(([, d]) => discById.get(d.p)!.s === s)
      .map(([, d]) => d.nota!);
    const last = notas.slice(0, 3);
    return { s, notas, media: last.length ? last.reduce((a, b) => a + b, 0) / last.length : null, feitas: new Set(done().filter(([, d]) => discById.get(d.p)!.s === s).map(([, d]) => d.p)).size, total: DISCURSIVAS.filter((d) => d.s === s).length };
  });
}

const DAY = 864e5;
/** Dias desde a última discursiva entregue; null se nunca entregou. */
export function lastDays(now = Date.now()): number | null {
  const t = Math.max(0, ...attempts().map(([, d]) => d.t1 ?? 0));
  return t ? Math.floor((now - t) / DAY) : null;
}

/**
 * Próxima proposta para o plano: só com a aula principal estudada. Primeiro as inéditas, alternando a disciplina da
 * última; depois as de nota baixa, dez dias depois da última tentativa.
 */
export function nextDisc(now = Date.now()): { d: Discursiva; why: string; resume?: string } | null {
  const open = attempts().find(([, d]) => d.st !== 'feita');
  if (open) {
    const d = discById.get(open[1].p)!;
    return { d, resume: open[0], why: open[1].st === 'corrigindo' ? 'Você entregou e ainda não corrigiu pelo espelho' : 'Você começou e não entregou' };
  }
  const last = attempts()[0]?.[1];
  const lastS = last ? discById.get(last.p)?.s : undefined;
  const ok = DISCURSIVAS.filter(isReady);
  const fresh = ok.filter((d) => !done(d.id).length).sort((a, b) => (a.s === lastS ? 1 : 0) - (b.s === lastS ? 1 : 0));
  if (fresh.length) return { d: fresh[0], why: 'Você já estudou a matéria: hora de escrever a resposta inteira, no tempo da prova' };
  const redo = ok
    .map((d) => ({ d, x: done(d.id)[0][1] }))
    .filter(({ x }) => x.nota! < 21 && now - (x.t1 ?? 0) >= 10 * DAY)
    .sort((a, b) => a.x.nota! - b.x.nota!);
  if (redo.length) return { d: redo[0].d, why: `Sua nota foi ${fmt(redo[0].x.nota!)} de 30: escreva de novo, sem olhar o espelho` };
  return null;
}

export const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
