import { useLayoutEffect, useRef, useState } from 'react';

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
