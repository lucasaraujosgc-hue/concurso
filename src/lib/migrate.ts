// Migração dos registros gravados por versões anteriores. Só acrescenta campos: nada é apagado.
// Roda ao abrir o app, ao receber dados do servidor e ao restaurar uma cópia antiga.
import { START, type Attempt } from './learn';

/** 1 = revisão em degraus fixos, respostas sem confiança. 2 = intervalo próprio por aula e primeira resposta guardada. */
export const SCHEMA = 2;
const STEPS = [1, 3, 7, 15, 30, 60, 120];

export function upgrade(k: string, v: any): any {
  if (!v || typeof v !== 'object') return v;
  if (k.startsWith('les:') && (v.st === 'feita' || v.st === 'reforco') && v.iv === undefined) {
    // o degrau vira intervalo, e o histórico de revisões dá a facilidade inicial
    const rv: number[] = (v.rv ?? []).map((r: [number, number]) => r[1]);
    const avg = rv.length ? rv.reduce((a, b) => a + b, 0) / rv.length : 0.85;
    const ef = Math.round((START.ef + Math.max(-0.3, Math.min(0.2, avg - 0.85))) * 100) / 100;
    return { ...v, iv: v.st === 'reforco' ? 1 : (STEPS[v.step ?? 0] ?? 1), ef, lp: rv.filter((x) => x < 0.5).length };
  }
  if (k.startsWith('q:') && Array.isArray(v.h) && v.h.length && !v.f) return { ...v, f: firstOf(v.h[0]), n: Math.max(v.n ?? 0, v.h.length) };
  return v;
}
/** [hora, acertou, confiança] da primeira resposta */
export const firstOf = (a: Attempt): [number, 0 | 1, (0 | 1 | 2)?] => (a[4] === undefined || a[4] === null ? [a[0], a[1]] : [a[0], a[1], a[4]]);
