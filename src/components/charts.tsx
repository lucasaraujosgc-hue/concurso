import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Mix } from '../lib/engine';
import { NIVEL } from './ui';

export interface Point {
  k: string;
  /** rótulo do eixo e texto completo do ponto */
  x: string;
  tip: string;
}
export interface Series {
  t: string;
  v: (number | null)[];
  /** série de apoio: em cinza, atrás da principal */
  soft?: boolean;
}

/** Linha (uma ou duas séries) ou colunas, com leitura por toque e, se pedida, a tabela dos números. */
export function Chart({
  data,
  series,
  kind,
  fmt,
  label,
  max,
  goal,
  hint,
  table = true,
  h: H = 180,
}: {
  data: Point[];
  series: Series[];
  kind: 'bar' | 'line';
  fmt: (v: number) => string;
  label: string;
  max: number;
  goal?: { v: number; t: string };
  hint: string;
  table?: boolean;
  h?: number;
}) {
  const [on, setOn] = useState<number | null>(null);
  // desenha na largura real do cartão: letras e traços têm o mesmo tamanho em qualquer tela
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(400);
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => setW(Math.max(220, Math.round(el.clientWidth)));
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const L = 42;
  const B = 24;
  const T = 14;
  const iw = (W - L) / data.length;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const x = (i: number) => L + iw * (i + 0.5);
  const every = Math.max(1, Math.ceil(data.length / Math.max(3, Math.floor((W - L) / 72))));
  const sel = on === null ? null : data[on];
  const path = (v: (number | null)[]) => {
    let open = false;
    return v
      .map((p, i) => {
        if (p === null) return '';
        const c = `${open ? 'L' : 'M'}${x(i)} ${y(p)}`;
        open = true;
        return c;
      })
      .join('');
  };
  return (
    <div className="graf" ref={box}>
      {series.length > 1 && (
        <p className="legenda">
          {series.map((s) => (
            <span className="nivel" key={s.t}>
              <i className={s.soft ? 'linha soft' : 'linha'} />
              {s.t}
            </span>
          ))}
        </p>
      )}
      <svg className="grafico" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onPointerLeave={() => setOn(null)}>
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--regua)" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {kind === 'bar' &&
          data.map((d, i) => {
            const v = series[0].v[i] ?? 0;
            const hh = H - B - y(v);
            const w = Math.min(26, iw - 4);
            return hh > 0 ? (
              <path key={d.k} d={`M${x(i) - w / 2} ${H - B}v${-Math.max(0, hh - 4)}q0 -4 4 -4h${w - 8}q4 0 4 4v${Math.max(0, hh - 4)}z`} fill="var(--fiscal)" opacity={on === null || on === i ? 1 : 0.45} />
            ) : null;
          })}
        {goal && (
          <>
            <line x1={L} x2={W} y1={y(goal.v)} y2={y(goal.v)} stroke="var(--tinta2)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={L + 4} y={y(goal.v) + 13} className="meta">
              {goal.t}
            </text>
          </>
        )}
        {kind === 'line' &&
          [...series]
            .sort((a, b) => Number(!!b.soft) - Number(!!a.soft))
            .map((s) => (
              <g key={s.t} stroke={s.soft ? 'var(--apoio)' : 'var(--fiscal)'} fill={s.soft ? 'var(--apoio)' : 'var(--fiscal)'}>
                <path d={path(s.v)} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {s.v.map((p, i) => p !== null && <circle key={i} cx={x(i)} cy={y(p)} r={on === i ? 6 : 4} stroke="var(--folha)" strokeWidth={2} />)}
              </g>
            ))}
        {data.map((d, i) => (
          <g key={d.k}>
            {i % every === (data.length - 1) % every && (
              <text x={x(i)} y={H - 6} textAnchor="middle">
                {d.x}
              </text>
            )}
            <rect x={L + iw * i} y={0} width={iw} height={H} fill="transparent" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} />
          </g>
        ))}
      </svg>
      <p className="sm dim" style={{ minHeight: 22 }} aria-live="polite">
        {sel ? sel.tip : hint}
      </p>
      {table && (
        <details className="sm">
          <summary>Ver em tabela</summary>
          <ul className="lidos">
            {data.map((d) => (
              <li key={d.k}>{d.tip}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Quanto da meta já foi feito. */
export function Anel({ v, children, label }: { v: number; children: ReactNode; label: string }) {
  const r = 46.5;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, v));
  return (
    <div className="anel" role="img" aria-label={label}>
      <svg viewBox="0 0 106 106" aria-hidden="true">
        <circle className="trilho" cx="53" cy="53" r={r} />
        {p > 0 && <circle className="feito" cx="53" cy="53" r={r} strokeDasharray={`${c * p} ${c}`} />}
      </svg>
      <span>{children}</span>
    </div>
  );
}

/** Um tubo por dia: a altura é a meta, o preenchimento é o que foi estudado. */
export function Semana({ days }: { days: { k: string; t: string; goal: number; done: number; now: boolean; tip: string }[] }) {
  const top = Math.max(60, ...days.map((d) => Math.max(d.goal, d.done)));
  return (
    <div className="semana" role="img" aria-label={days.map((d) => d.tip).join('. ')}>
      {days.map((d) => {
        const h = Math.max(d.goal, d.done, top * 0.1);
        return (
          <span key={d.k} className={d.now ? 'agora' : ''} title={d.tip}>
            <i className="tubo" style={{ height: `${(h / top) * 100}%` }}>
              <i className={d.goal && d.done >= d.goal ? 'cheio' : ''} style={{ height: `${(d.done / h) * 100}%` }} />
            </i>
            {d.t}
          </span>
        );
      })}
    </div>
  );
}

/** O edital em meia-volta: dominado, em consolidação e a reforçar; o resto é o que falta estudar. */
export function Arco({ mix, children }: { mix: Mix; children: ReactNode }) {
  const d = 'M16 106a94 94 0 0 1 188 0';
  const parts = (['dominado', 'consolidar', 'reforcar'] as const).map((k) => ({ k, v: mix[k] * 100 }));
  let at = 0;
  return (
    <div className="arco">
      <svg viewBox="0 0 220 118" role="img" aria-label={parts.map((p) => `${NIVEL[p.k]}: ${Math.round(p.v)}%`).join(', ')}>
        <path className="trilho" d={d} pathLength={100} />
        {parts.map(({ k, v }) => {
          const from = at;
          at += v;
          return v > 0.3 ? <path key={k} className={k} d={d} pathLength={100} strokeDasharray={`0 ${from} ${Math.max(0.3, v - 0.5)} 200`} /> : null;
        })}
      </svg>
      <span>{children}</span>
    </div>
  );
}
