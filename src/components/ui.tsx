import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { subjectOf } from '../content';
import type { LessonState, Level, Mix } from '../lib/engine';
import type { Kind } from '../lib/plan';
import { brShort, iso } from '../lib/dates';
import { Fundo, Vinheta } from './art';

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
  corta: <path d="M6.500 4.500a2.500 2.500 0 1 0 .01 0zM6.500 14.500a2.500 2.500 0 1 0 .01 0zM8.600 8.400 20 17M8.600 15.600 20 7" />,
  lixo: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  ok: <path d="M5 12.500 10 17.500 19.500 7" />,
  aula: <path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20" />,
  alvo: <path d="M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01" />,
  dado: <path d="M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" />,
  duvida: <path d="M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM9.500 9.700c.2-1.500 1.200-2.400 2.600-2.400 1.500 0 2.500.9 2.500 2.200 0 2-2.500 2-2.500 3.900M12.100 16.600h.01" />,
  troca: <path d="m8 9.500 4-4 4 4M8 14.500l4 4 4-4" />,
  fogo: <path d="M12.500 3c.5 3.500 5 5.800 5 10.800a5.500 5.500 0 0 1-11 0c0-2 1-3.600 2.200-4.600 0 1.600.7 2.600 1.700 3C10 9 10.500 5.500 12.500 3z" />,
  alerta: <path d="M12 4 21 20H3zM12 10v4.500M12 17.200h.01" />,
  cal: <path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7" />,
  lei: <path d="M12 4v16M8.500 20h7M5 7.500h14M12 4.500l-7 3M12 4.500l7 3M5 7.500l-2.500 6h5zM19 7.500l-2.500 6h5zM2.500 13.500a2.500 2.200 0 0 0 5 0M16.500 13.500a2.500 2.200 0 0 0 5 0" />,
  som: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11" />,
  para: <path d="M7 6h3.500v12H7zM13.500 6H17v12h-3.500z" />,
  olho: <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />,
  banco: <path d="M5 6c0-1.400 3.100-2.500 7-2.500s7 1.100 7 2.500-3.100 2.500-7 2.500S5 7.400 5 6zM5 6v12c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500V6M5 12c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500" />,
};
/** Ícone de cada tipo de atividade do plano. */
export const Marca = () => (
  <svg viewBox="0 0 34 34" aria-hidden="true">
    <path
      fill="#fff"
      d={`M3 3h28v28H3z${Array.from({ length: 5 }, (_, i) => 5.8 + i * 5.6)
        .flatMap((x) => [[x, 3], [x, 31], [3, x], [31, x]])
        .map(([x, y]) => `M${x - 1.6} ${y}a1.6 1.6 0 1 0 3.200 0a1.6 1.6 0 1 0-3.200 0z`)
        .join('')}`}
      fillRule="evenodd"
    />
    <path d="M7.500 7.500h19v19h-19z" fill="#0a7a58" />
    <path d="m11.500 17.500 4 4 7.500-9" fill="none" stroke="#fff" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const KIND_ICON: Record<Kind, string> = { reforco: 'alvo', revisao: 'refaz', erros: 'erros', aula: 'aula', treino: 'questoes', simulado: 'simulado', etapa: 'ok', nivel: 'ok', lei: 'lei', letra: 'lei', discursiva: 'caneta' };
export function Icon({ n }: { n: keyof typeof P | string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[n]}
    </svg>
  );
}

export const Html = ({ h, className, as: T = 'div' }: { h: string; className?: string; as?: 'div' | 'span' | 'p' }) => <T className={className} dangerouslySetInnerHTML={{ __html: h }} />;

export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Bar({ v, min, label, tone }: { v: number; min?: number; label?: string; tone?: Level | 'neutro' }) {
  return (
    <div className="barra" role="img" aria-label={label ?? pct(v)}>
      <i className={tone} style={{ width: pct(Math.max(0, Math.min(1, v))) }} />
      {min !== undefined && <u style={{ left: pct(min) }} />}
    </div>
  );
}

/** Cartão padrão: título, ligação opcional à direita e conteúdo. */
export const Card = ({ t, link, children, className = '' }: { t?: ReactNode; link?: [string, string]; children: ReactNode; className?: string }) => (
  <section className={'caixa stack ' + className}>
    {t && (
      <header className="caixa-t">
        <h2>{t}</h2>
        {link && <a href={'#' + link[1]}>{link[0]}</a>}
      </header>
    )}
    {children}
  </section>
);

/** Rótulo, valor e barra: a mesma linha em todas as telas. */
export function Meter({ t, v, val, min, sub, href, tone }: { t: ReactNode; v: number; val?: ReactNode; min?: number; sub?: ReactNode; href?: string; tone?: Level | 'neutro' }) {
  const body = (
    <>
      <span className="row sm">
        <span className="grow">{t}</span>
        {sub && <span className="dim num">{sub}</span>}
        <b className="num">{val ?? pct(v)}</b>
      </span>
      <Bar v={v} min={min} tone={tone} label={`${pct(v)}`} />
    </>
  );
  return href ? (
    <a className="medidor" href={'#' + href}>
      {body}
    </a>
  ) : (
    <div className="medidor">{body}</div>
  );
}

export const NIVEL: Record<Level, string> = { dominado: 'Dominado', consolidar: 'Em consolidação', reforcar: 'A reforçar', lendo: 'Em leitura', novo: 'Não estudado' };
export const LevelTag = ({ l }: { l: Level }) => (
  <span className="nivel">
    <i className={l} />
    {NIVEL[l]}
  </span>
);
const SHOWN: Level[] = ['dominado', 'consolidar', 'reforcar'];
/** Quanto do edital está dominado, em consolidação, a reforçar; o resto da barra é o que falta estudar. */
export function MixBar({ mix }: { mix: Mix }) {
  const label = [...SHOWN.map((k) => `${NIVEL[k]}: ${pct(mix[k])}`), `Não estudado: ${pct(mix.novo + mix.lendo)}`].join(', ');
  return (
    <div className="mix" role="img" aria-label={label} title={label}>
      {SHOWN.map((k) => mix[k] > 0.002 && <i key={k} className={k} style={{ width: `${mix[k] * 100}%` }} />)}
    </div>
  );
}
export const MixKey = ({ mix }: { mix?: Mix }) => (
  <p className="legenda">
    {SHOWN.map((k) => (
      <span className="nivel" key={k}>
        <i className={k} />
        {NIVEL[k]}
        {mix && <b className="num">{pct(mix[k])}</b>}
      </span>
    ))}
    <span className="nivel">
      <i className="novo" />
      Falta estudar
      {mix && <b className="num">{pct(mix.novo + mix.lendo)}</b>}
    </span>
  </p>
);

/** Diferença em pontos percentuais entre dois períodos. */
export const Delta = ({ d, children }: { d: number | null; children?: ReactNode }) => {
  if (d === null) return null;
  const p = Math.round(d * 100);
  return (
    <span className={'delta ' + (p > 0 ? 'sobe' : p < 0 ? 'cai' : '')}>
      {p > 0 ? `+${p}` : p} {Math.abs(p) === 1 ? 'ponto' : 'pontos'} {children}
    </span>
  );
};

/** Abas das telas de questões: no celular, é por aqui que se chega a Simulados e ao Banco. */
export const SubNav = ({ at }: { at: string }) => (
  <nav className="sub" aria-label="Questões">
    {[
      ['/questoes', 'Treino'],
      ['/simulados', 'Simulados'],
      ['/banco', 'Banco'],
      ['/importar', 'Importar'],
    ].map(([h, t]) => (
      <a key={h} href={'#' + h} aria-current={h === at ? 'page' : undefined}>
        {t}
      </a>
    ))}
  </nav>
);

/** Escolha entre poucas opções, sempre com a mesma aparência. */
export function Chips<T extends string | number>({ v, set, items, label, small }: { v: T; set: (v: T) => void; items: [T, ReactNode][]; label: string; small?: boolean }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map(([k, t]) => (
        <button key={k} className={'chip num' + (small ? ' sm' : '')} aria-pressed={v === k} onClick={() => set(k)}>
          {t}
        </button>
      ))}
    </div>
  );
}

/** Carimbo de inutilização: data e nota sobre o selo. */
export function Carimbo({ a, b, ref2, novo }: { a: string; b: string; ref2?: boolean; novo?: boolean }) {
  return (
    <svg className={'carimbo' + (ref2 ? ' ref' : '') + (novo ? ' novo' : '')} viewBox="11 0 81 70" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="56" cy="35" r="31" />
        <circle cx="56" cy="35" r="26" strokeWidth="1" />
        <path d="M12 26c4-4 7 3 12 0M11 34c4-4 7 3 12 0M12 42c4-4 7 3 12 0" />
      </g>
      <text x="56" y="35" textAnchor="middle" fill="currentColor" style={{ font: '700 15.5px var(--ui)' }}>
        {a}
      </text>
      <text x="56" y="48" textAnchor="middle" fill="currentColor" style={{ font: '650 11.5px var(--ui)' }}>
        {b}
      </text>
    </svg>
  );
}

export function Selo({ x, atual, novo }: { x: LessonState; atual?: boolean; novo?: boolean }) {
  const s = subjectOf(x.l.s);
  const st = x.d.st;
  const pos = x.d.pos ?? 0;
  const label = (st === 'feita' ? 'concluída' : st === 'reforco' ? 'precisa de reforço' : st === 'lendo' ? 'em andamento' : atual ? 'próxima aula' : 'ainda não feita') + (x.studied ? `, ${NIVEL[x.lvl].toLowerCase()}` : '');
  return (
    <a className={`selo ${s.ink}${atual ? ' atual' : ''}${st === 'feita' ? ' feito' : ''}${st === 'feita' || st === 'reforco' ? ' carimbado' : ''}`} href={`#/aula/${x.l.id}`} aria-label={`${x.l.t}, ${s.t}, ${x.l.m} minutos, ${label}`}>
      <span className="arte">
        <Fundo id={x.l.id} />
        <Vinheta s={x.l.s} />
      </span>
      <span className="tit">{x.l.t}</span>
      <span className="pe">
        <b>{s.short}</b>
        {(!st || st === 'lendo') && <span className="num">{st && pos > 0.02 ? `${pct(Math.min(0.99, pos))} lida` : `${x.l.m} min`}</span>}
      </span>
      {st === 'feita' && <Carimbo a={x.d.jump ? 'Já sei' : pct(x.m ?? x.d.score ?? 1)} b={x.d.t1 ? brShort(iso(new Date(x.d.t1))) : ''} novo={novo} />}
      {st === 'reforco' && <Carimbo a="Refazer" b={pct(x.d.score ?? 0)} ref2 />}
      {x.studied && <i className={'pino ' + x.lvl} title={NIVEL[x.lvl]} />}
    </a>
  );
}

export function Dialog({ onClose, children, label, larga }: { onClose: () => void; children: ReactNode; label: string; larga?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  // fora da árvore da tela: não herda cores nem medidas de onde foi aberto
  return createPortal(
    <div className="veu" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'dlg stack' + (larga ? ' larga' : '')} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>,
    document.body,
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
