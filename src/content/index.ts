import data from 'virtual:content';
import type { Check, Discursiva, Edital, Lesson, Origin, Question } from './types';
import { GERADAS } from './geradas';
import { SUBJECTS } from './subjects';

export const LESSONS: Lesson[] = data.lessons;
export const EDITAIS: Edital[] = data.editais;
export const lessonById = new Map(LESSONS.map((l) => [l.id, l]));
export const editalById = new Map(EDITAIS.map((e) => [e.id, e]));
/** Questões do próprio sistema, modelos de conta e banco aberto (provas importadas entram em lib/bank). */
export const BASE_QUESTIONS: Question[] = [
  ...LESSONS.flatMap((l) => l.qs.map((q) => ({ ...q, o: 'autoral' as const, v: 'autoral' as const }))),
  ...GERADAS,
  ...data.banco.map((q) => ({ ...q, o: q.o ?? (q.b === 'oab' ? ('oab' as const) : ('concurso' as const)), v: q.v ?? ('oficial' as const) })),
];
export const BANCO = data.banco;
/** Lei Seca: normas (sem o texto), trechos cobrados e os artigos de cada aula. */
export const LEIS = data.leis;
export const leiById = new Map(LEIS.map((l) => [l.id, l]));
export const TRECHOS = data.trechos;
export const trechoById = new Map(TRECHOS.map((t) => [t.id, t]));
export const FAIXAS = new Map(data.faixas);
/** Propostas de discursiva, com espelho e resposta-modelo. */
export const DISCURSIVAS: Discursiva[] = data.discursivas;
export const discById = new Map(DISCURSIVAS.map((d) => [d.id, d]));
export { SUBJECTS };

export const subjectOf = (id: string) => SUBJECTS[id] ?? { t: id, short: id, ink: 'azul' as const, off: 0 };
export const BANCAS: Record<string, string> = { fgv: 'FGV', ces: 'Cesgranrio', fcc: 'FCC', cebraspe: 'Cebraspe', vunesp: 'Vunesp', oab: 'FGV (OAB)', outra: 'Outra banca' };
export const bancaName = (b: string) => BANCAS[b] ?? b;
export const ORIGENS: Record<Origin, string> = { fiscal: 'Concurso fiscal', concurso: 'Outros concursos', oab: 'Exame da OAB', autoral: 'Autorais', importada: 'Importadas sem tipo' };
export const SITUACAO: Record<Check, string> = { oficial: 'Gabarito oficial', conferida: 'Conferida por você', pendente: 'A conferir', autoral: 'Autoral, sem gabarito de banca' };
