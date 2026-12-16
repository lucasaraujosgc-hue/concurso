import { useState } from 'react';
import { subjectOf } from '../content';
import { Bar, Cab, pct } from '../components/ui';
import { addDays, brShort, br, hm, today } from '../lib/dates';
import { days, examList, model, projection, qDoc, weekKey, type Day, type QDoc } from '../lib/engine';
import { list, useVersion } from '../lib/store';

const WHY: Record<string, string> = { conteudo: 'Não sabia o conteúdo', confusao: 'Confundi conceitos', leitura: 'Li errado', conta: 'Errei a conta', chute: 'Chutei' };

/** Barras ou linha de uma série só, com leitura por toque e tabela. */
function Chart({ data, kind, fmt, label, max, ref: goal }: { data: { k: string; v: number | null; tip: string }[]; kind: 'bar' | 'line'; fmt: (v: number) => string; label: string; max: number; ref?: number }) {
  const [on, setOn] = useState<number | null>(null);
  const W = 400;
  const H = 180;
  const L = 42;
  const B = 24;
  const T = 14;
  const iw = (W - L) / data.length;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const x = (i: number) => L + iw * (i + 0.5);
  const pts = data.map((d, i) => (d.v === null ? null : ([x(i), y(d.v)] as const)));
  const ticks = [0, max / 2, max];
  const sel = on === null ? null : data[on];
  return (
    <div>
      <svg className="grafico" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onPointerLeave={() => setOn(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--regua)" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {goal !== undefined && <line x1={L} x2={W} y1={y(goal)} y2={y(goal)} stroke="var(--carimbo)" strokeWidth={1.5} strokeDasharray="5 4" />}
        {kind === 'bar' &&
          data.map((d, i) => {
            const h = H - B - y(d.v ?? 0);
            const w = Math.min(22, iw - 4);
            return h > 0 ? <path key={d.k} d={`M${x(i) - w / 2} ${H - B}v${-Math.max(0, h - 4)}q0 -4 4 -4h${w - 8}q4 0 4 4v${Math.max(0, h - 4)}z`} fill="var(--fiscal)" opacity={on === null || on === i ? 1 : 0.45} /> : null;
          })}
        {kind === 'line' && (
          <>
            <path
              d={pts
                .map((p, i) => (p ? `${i && pts.slice(0, i).some(Boolean) ? 'L' : 'M'}${p[0]} ${p[1]}` : ''))
                .join('')}
              fill="none"
              stroke="var(--fiscal)"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={on === i ? 6 : 4} fill="var(--fiscal)" stroke="var(--folha)" strokeWidth={2} />)}
          </>
        )}
        {data.map((d, i) => (
          <g key={d.k}>
            {i % 3 === (data.length - 1) % 3 && (
              <text x={x(i)} y={H - 6} textAnchor="middle">
                {brShort(d.k)}
              </text>
            )}
            <rect x={L + iw * i} y={0} width={iw} height={H} fill="transparent" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} />
          </g>
        ))}
      </svg>
      <p className="sm dim" style={{ minHeight: 22 }} aria-live="polite">
        {sel ? `Semana de ${br(sel.k)}: ${sel.tip}` : 'Toque em uma semana para ver os números.'}
      </p>
      <details className="sm">
        <summary>Ver em tabela</summary>
        <table className="lista-d">
          <tbody>
            {data.map((d) => (
              <tr key={d.k} style={{ background: 'none' }}>
                <td>{br(d.k)}</td>
                <td className="n">{d.tip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export default function Desempenho() {
  useVersion();
  const m = model();
  const [ex, setEx] = useState(m.exams[0]?.id);
  const ds = days();
  const weeks: string[] = [];
  for (let i = 11; i >= 0; i--) weeks.push(addDays(weekKey(Date.now()), -7 * i));
  const agg = weeks.map((w) => {
    const t: Day = { sec: 0, q: 0, ok: 0, les: 0, rev: 0, card: 0 };
    for (let i = 0; i < 7; i++) {
      const d = ds.get(addDays(w, i));
      if (d) for (const k of Object.keys(t) as (keyof Day)[]) t[k] += d[k];
    }
    return { w, t };
  });
  const tot = [...ds.values()].reduce((a, d) => ({ sec: a.sec + d.sec, q: a.q + d.q, ok: a.ok + d.ok }), { sec: 0, q: 0, ok: 0 });
  const hMax = Math.max(2, Math.ceil(Math.max(...agg.map((a) => a.t.sec / 3600)) / 2) * 2);
  const e = examList(m).find((x) => x.id === ex);
  const p = e && projection(e, m);
  const why = new Map<string, number>();
  for (const [, d] of list<QDoc>('q:')) if (d.why) why.set(d.why, (why.get(d.why) ?? 0) + 1);
  const whyMax = Math.max(1, ...why.values());
  const subj = new Map<string, { ok: number; n: number }>();
  for (const q of m.questions) {
    const h = qDoc(q.id).h;
    const s = m.by.get(q.l ?? '')?.l.s ?? q.s;
    if (!h || !s) continue;
    const r = subj.get(s) ?? { ok: 0, n: 0 };
    r.n += h.length;
    r.ok += h.filter((a) => a[1]).length;
    subj.set(s, r);
  }
  const rows = [...subj].sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);

  return (
    <main className="main">
      <Cab t="Desempenho">
        {tot.q ? `${hm(tot.sec / 60)} de estudo, ${tot.q} respostas e ${pct(tot.ok / tot.q)} de acertos desde o começo.` : 'Responda as primeiras questões para ver seus números aqui.'}
      </Cab>
      <div className="dois">
        <section className="caixa stack">
          <h2>Acertos por semana</h2>
          <Chart kind="line" max={1} ref={0.7} label="Percentual de acertos por semana" fmt={pct} data={agg.map(({ w, t }) => ({ k: w, v: t.q ? t.ok / t.q : null, tip: t.q ? `${pct(t.ok / t.q)} de ${t.q} questões` : 'sem questões' }))} />
        </section>
        <section className="caixa stack">
          <h2>Horas por semana</h2>
          <Chart kind="bar" max={hMax} label="Horas de estudo por semana" fmt={(v) => `${v} h`} data={agg.map(({ w, t }) => ({ k: w, v: t.sec / 3600, tip: hm(t.sec / 60) }))} />
        </section>
      </div>

      {e && p && (
        <section className="caixa stack" style={{ marginTop: 18 }}>
          <div className="row wrap">
            <h2 className="grow">Nota projetada se a prova fosse hoje</h2>
            <div className="chips">
              {examList(m).map((x) => (
                <button key={x.id} className="chip sm" aria-pressed={x.id === ex} onClick={() => setEx(x.id)}>
                  {x.curto}
                </button>
              ))}
            </div>
          </div>
          <p className="sm dim">Usa o seu domínio nas aulas com questões respondidas e considera 20% (chute) no que você ainda não viu. A linha vermelha é o mínimo do edital.</p>
          {p.parts
            .filter((x) => x.max)
            .map((x) => (
              <div key={x.id}>
                <div className="row sm">
                  <span className="grow">{x.t}</span>
                  <b className="num">
                    {Math.round(x.pts)} de {x.max} pontos ({pct(x.pts / x.max)})
                  </b>
                </div>
                <Bar v={x.pts / x.max} min={x.min / 100} />
              </div>
            ))}
          <table className="lista-d sm">
            <thead>
              <tr>
                <th>Disciplina</th>
                <th className="n">Pontos</th>
                <th className="n">Aulas</th>
                <th style={{ width: '30%' }}>Domínio</th>
              </tr>
            </thead>
            <tbody>
              {[...p.subjects]
                .filter((s) => s.max)
                .sort((a, b) => b.max - b.pts - (a.max - a.pts))
                .map((s) => (
                  <tr key={s.d.t} style={{ background: 'none' }}>
                    <td>{s.d.t}</td>
                    <td className="n">
                      {Math.round(s.pts)} de {s.max}
                    </td>
                    <td className="n">
                      {s.done} de {s.total}
                    </td>
                    <td>
                      <Bar v={s.val} />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="sm dim">A lista começa pela disciplina em que você tem mais pontos a ganhar.</p>
        </section>
      )}

      <div className="dois" style={{ marginTop: 18 }}>
        <section className="caixa stack">
          <h2>Acertos por disciplina</h2>
          {rows.length ? (
            rows.map(([s, r]) => (
              <div key={s}>
                <div className="row sm">
                  <span className="grow">{subjectOf(s).t}</span>
                  <span className="num dim">{r.n} respostas</span>
                  <b className="num">{pct(r.ok / r.n)}</b>
                </div>
                <Bar v={r.ok / r.n} min={0.7} />
              </div>
            ))
          ) : (
            <p className="dim">Sem respostas ainda.</p>
          )}
        </section>
        <section className="caixa stack">
          <h2>Por que você erra</h2>
          {why.size ? (
            [...why]
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => (
                <div key={k}>
                  <div className="row sm">
                    <span className="grow">{WHY[k] ?? k}</span>
                    <b className="num">{n}</b>
                  </div>
                  <Bar v={n / whyMax} label={`${n}`} />
                </div>
              ))
          ) : (
            <p className="dim">Ao errar uma questão no treino, escolha o motivo. Falta de conteúdo pede releitura; erro de leitura ou de conta pede mais treino.</p>
          )}
        </section>
      </div>
      <p className="sm dim" style={{ marginTop: 14 }}>
        Dados até {br(today())}.
      </p>
    </main>
  );
}
