// O que é "progresso": aulas, respostas, dias, simulados, cadernos, lei seca, discursivas e marcas do edital.
// Zerar o progresso apaga só isto; ajustes, notas, tinta das aulas e provas importadas ficam.
export const PROGRESS = ['les:', 'q:', 'day:', 'sim:', 'cad:', 'l:', 'a:', 'top:', 'dc:', 'ink:dc:', 'ink:dcr:'];

/** @param {string} k */
export const isProgress = (k) => PROGRESS.some((p) => k.startsWith(p));
