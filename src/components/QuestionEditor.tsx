import { LESSONS, SUBJECTS, lessonById, subjectOf } from '../content';
import { Icon } from './ui';

export interface Draft {
  q: string;
  a: string[];
  /** correta; -1 anulada; null sem gabarito */
  c: number | null;
  l?: string;
  s?: string;
  /** texto de apoio */
  x?: string;
}

/** Correção de uma questão importada: texto, alternativas, gabarito e aula. Usado ao importar e ao conferir. */
export function QuestionEditor({ v, set }: { v: Draft; set: (p: Partial<Draft>) => void }) {
  return (
    <>
      {v.x !== undefined && (
        <label className="campo">
          <span>Texto de apoio</span>
          <textarea rows={4} value={v.x} onChange={(e) => set({ x: e.target.value })} />
        </label>
      )}
      <label className="campo">
        <span>Enunciado</span>
        <textarea rows={6} value={v.q} onChange={(e) => set({ q: e.target.value })} />
      </label>
      <div className="campo">
        <span>Alternativas. Toque na letra para marcar a correta</span>
        <div className="stack">
          {v.a.map((x, j) => (
            <div className="row" key={j}>
              <button className="bolha letra" aria-pressed={v.c === j} aria-label={`Marcar ${'ABCDE'[j]} como correta`} onClick={() => set({ c: j })}>
                {v.c === j ? <Icon n="ok" /> : 'ABCDE'[j]}
              </button>
              <input type="text" value={x} onChange={(e) => set({ a: v.a.map((y, k) => (k === j ? e.target.value : y)) })} aria-label={`Alternativa ${'ABCDE'[j]}`} />
            </div>
          ))}
        </div>
      </div>
      <label className="campo">
        <span>Aula ligada</span>
        <select value={v.l ?? ''} onChange={(e) => set({ l: e.target.value || undefined, s: lessonById.get(e.target.value)?.s ?? v.s })}>
          <option value="">Nenhuma</option>
          {Object.keys(SUBJECTS).map((s) => (
            <optgroup key={s} label={subjectOf(s).t}>
              {LESSONS.filter((l) => l.s === s).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.t}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
    </>
  );
}
