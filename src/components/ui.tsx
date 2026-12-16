import { useEffect, useState, type ReactNode } from 'react';
import { subjectOf } from '../content';
import type { LessonState } from '../lib/engine';
import { brShort, iso } from '../lib/dates';

const P: Record<string, ReactNode> = {
  hoje: <path d="M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z" />,
  trilha: <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 14h6v6H4zM14 17h6M17 14v6" />,
  questoes: <path d="M5 4h14v16H5zM8 9h.01M11 9h5M8 13h.01M11 13h5M8 17h.01M11 17h5" />,
  simulado: <path d="M12 8v5l3 2M9.5 2.5h5M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" />,
  edital: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" />,
  desempenho: <path d="M4 20V4M4 20h16M8 16v-4M12.500 16V8M17 16v-6" />,
  mais: <path d="M5 7h14M5 12h14M5 17h14" />,
  notas: <path d="M5 3h14v18H5zM9 3v18M12 8h4M12 12h4" />,
  importar: <path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4 19h16" />,
  ajustes: <path d="M4 8h9M17 8h3M4 16h3M11 16h9M15 5.500v5M9 13.500v5" />,
  erros: <path d="M5 4h14v16H5zM9 9l6 6M15 9l-6 6" />,
  volta: <path d="M15 5l-7 7 7 7" />,
  vai: <path d="M9 5l7 7-7 7" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  caneta: <path d="M5 19l1-4L16.500 4.500l3 3L9 18zM14.500 6.500l3 3" />,
  marca: <path d="M9 14 17.500 4.500l3 3L11 15.500zM9 14l2 1.500L9 18H4.500zM4 21h16" />,
  borracha: <path d="M8 19 3.500 14.500 13 5l7 7-7 7zM8.500 9.500l7 7M8 19h12" />,
  desfaz: <path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-4" />,
  refaz: <path d="M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h4" />,
  mao: <path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11V4a1.500 1.500 0 0 1 3 0v7-5a1.500 1.500 0 0 1 3 0v8c0 4-2 6.500-5.500 6.500S6.500 19 4.500 14.500c-.6-1.500 1.300-2.600 2.300-1.300z" />,
  busca: <path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21" />,
  marcador: <path d="M6 3h12v18l-6-4.500L6 21z" />,
  grade: <path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" />,
  corta: <path d="M4 12h16M8 6h8M9 18h6" />,
  lixo: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  ok: <path d="M5 12.500 10 17.500 19.500 7" />,
};
export function Icon({ n }: { n: keyof typeof P | string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[n]}
    </svg>
  );
}

export const Html = ({ h, className, as: T = 'div' }: { h: string; className?: string; as?: 'div' | 'span' }) => <T className={className} dangerouslySetInnerHTML={{ __html: h }} />;

export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Bar({ v, min, label }: { v: number; min?: number; label?: string }) {
  return (
    <div className="barra" role="img" aria-label={label ?? pct(v)}>
      <i style={{ width: pct(Math.max(0, Math.min(1, v))) }} />
      {min !== undefined && <u style={{ left: pct(min) }} />}
    </div>
  );
}

/** Carimbo de inutilização: data e nota sobre o selo. */
export function Carimbo({ a, b, ref2, novo }: { a: string; b: string; ref2?: boolean; novo?: boolean }) {
  return (
    <svg className={'carimbo' + (ref2 ? ' ref' : '') + (novo ? ' novo' : '')} viewBox="0 0 92 70" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="56" cy="35" r="31" />
        <circle cx="56" cy="35" r="26" strokeWidth="1" />
        <path d="M0 24c5-4 9 4 14 0s7 3 10 1M0 33c5-4 9 4 14 0s7 3 9 1M0 42c5-4 9 4 14 0s7 3 10 1" />
      </g>
      <text x="56" y="35" textAnchor="middle" fill="currentColor" style={{ font: '700 15px var(--slab)' }}>
        {a}
      </text>
      <text x="56" y="48" textAnchor="middle" fill="currentColor" style={{ font: '700 11px var(--sans)' }}>
        {b}
      </text>
    </svg>
  );
}

export function Selo({ x, atual, novo }: { x: LessonState; atual?: boolean; novo?: boolean }) {
  const s = subjectOf(x.l.s);
  const st = x.d.st;
  const label = st === 'feita' ? 'concluída' : st === 'reforco' ? 'precisa de reforço' : st === 'lendo' ? 'em andamento' : atual ? 'próxima aula' : 'ainda não feita';
  return (
    <a className={`selo ${s.ink}${atual ? ' atual' : ''}${st === 'feita' ? ' feito' : ''}`} href={`#/aula/${x.l.id}`} aria-label={`${x.l.t}, ${s.t}, ${x.l.m} minutos, ${label}`}>
      <span className="disc">{s.short}</span>
      <span className="tit">{x.l.t}</span>
      <span className="val num">
        {x.l.m}
        <small> min</small>
      </span>
      {st === 'feita' && <Carimbo a={x.d.jump ? 'Já sei' : pct(x.m ?? x.d.score ?? 1)} b={x.d.t1 ? brShort(iso(new Date(x.d.t1))) : ''} novo={novo} />}
      {st === 'reforco' && <Carimbo a="Refazer" b={pct(x.d.score ?? 0)} ref2 />}
    </a>
  );
}

export function Dialog({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="veu" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dlg stack" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export const Cab = ({ t, children, right }: { t: string; children?: ReactNode; right?: ReactNode }) => (
  <header className="cab">
    <div className="grow">
      <h1>{t}</h1>
      {children && <p>{children}</p>}
    </div>
    {right}
  </header>
);

export function useMedia(q: string) {
  const [v, set] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const f = () => set(m.matches);
    m.addEventListener('change', f);
    f();
    return () => m.removeEventListener('change', f);
  }, [q]);
  return v;
}
