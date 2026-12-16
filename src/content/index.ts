import data from 'virtual:content';
import type { Edital, Lesson, Question } from './types';
import { SUBJECTS } from './subjects';

export const LESSONS: Lesson[] = data.lessons;
export const EDITAIS: Edital[] = data.editais;
export const lessonById = new Map(LESSONS.map((l) => [l.id, l]));
export const editalById = new Map(EDITAIS.map((e) => [e.id, e]));
/** Questões do próprio sistema + banco aberto (provas importadas entram em lib/bank). */
export const BASE_QUESTIONS: Question[] = [...LESSONS.flatMap((l) => l.qs), ...data.banco];
export const BANCO = data.banco;
export { SUBJECTS };

export const subjectOf = (id: string) => SUBJECTS[id] ?? { t: id, short: id, ink: 'azul' as const, off: 0 };
export const BANCAS: Record<string, string> = { fgv: 'FGV', ces: 'Cesgranrio', fcc: 'FCC', cebraspe: 'Cebraspe', vunesp: 'Vunesp', oab: 'FGV (OAB)', outra: 'Outra banca' };
export const bancaName = (b: string) => BANCAS[b] ?? b;
