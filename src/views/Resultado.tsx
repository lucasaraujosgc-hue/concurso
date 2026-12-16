import { useState } from 'react';
import { editalById } from '../content';
import { Bar, Cab, Html, Icon, pct } from '../components/ui';
import { br, hm, iso } from '../lib/dates';
import { model } from '../lib/engine';
import type { SimDoc } from '../lib/session';
import { get, useVersion } from '../lib/store';
import { Alternatives, Origin } from './Sessao';

export default function Resultado({ id }: { id: string }) {
  useVersion();
  const d = get<SimDoc>(`sim:${id}`);
  const [only, setOnly] = useState(true);
  const m = model();
  if (!d) return <div className="vazio">Resultado não encontrado.</div>;
  const e = d.e ? editalById.get(d.e) : undefined;
  const parts = e
    ? e.parts
        .map((p) => {
          const xs = d.secs.filter((s) => s.part === p.id);
          const max = xs.reduce((a, s) => a + s.n * s.p, 0);
          const pts = xs.reduce((a, s) => a + s.ok * s.p, 0);
          return { p, v: max ? pts / max : 0, max };
        })
        .filter((x) => x.max)
    : [];
  const miss = d.secs.filter((s) => s.miss > 0);
  const ok = d.ans.filter((a) => a === 0).length;
  const blank = d.ans.filter((a) => a === null).length;
  const rows = d.ids.map((q, i) => ({ q: m.qById.get(q), a: d.ans[i], i })).filter((x) => x.q && (!only || x.a !== 0));
  return (
    <main className="main">
      <Cab t={d.t}>
        {br(iso(new Date(d.end)))}. {ok} certas de {d.ids.length}
        {blank ? `, ${blank} em branco` : ''}, em {hm(d.used / 60)}.
      </Cab>
      <div className="dois">
        <section className="caixa stack">
          <div className="row">
            <span className="grande num">{pct(d.score)}</span>
            <span className="dim">de acertos</span>
          </div>
          {parts.map(({ p, v }) => (
            <div key={p.id}>
              <div className="row sm">
                <span className="grow">{p.t}</span>
                <b className="num">{pct(v)}</b>
              </div>
              <Bar v={v} min={p.min / 100} />
              <p className="sm" style={{ color: v * 100 >= p.min ? 'var(--fiscal)' : 'var(--carimbo)' }}>
                {v * 100 >= p.min ? `Acima do mínimo de ${p.min}%.` : `Abaixo do mínimo de ${p.min}%: aqui você seria eliminado.`}
              </p>
            </div>
          ))}
          {miss.length > 0 && <p className="sm dim">O banco ainda não tinha questões suficientes de: {miss.map((s) => `${s.t} (faltaram ${s.miss})`).join(', ')}. Importe provas para completar.</p>}
        </section>
        <section className="caixa">
          <table className="lista-d">
            <thead>
              <tr>
                <th>{d.kind === 'etapa' ? 'Aula' : 'Disciplina'}</th>
                <th className="n">Acertos</th>
                <th style={{ width: '34%' }} />
              </tr>
            </thead>
            <tbody>
              {d.secs
                .filter((s) => s.n)
                .map((s) => (
                  <tr key={s.t + s.part} style={{ background: 'none' }}>
                    <td>{s.t}</td>
                    <td className="n">
                      {s.ok} de {s.n}
                    </td>
                    <td>
                      <Bar v={s.ok / s.n} />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      </div>
      <div className="row wrap" style={{ margin: '28px 0 12px' }}>
        <h2 className="grow">Correção</h2>
        <label className="check">
          <input type="checkbox" checked={only} onChange={(ev) => setOnly(ev.target.checked)} />
          Só as que errei
        </label>
      </div>
      {rows.map(({ q, a, i }) => (
        <details className="disc" key={q!.id}>
          <summary>
            <span className="bolha" style={{ color: a === 0 ? 'var(--fiscal)' : 'var(--carimbo)', borderColor: 'currentColor' }}>
              {i + 1}
            </span>
            <span className="grow sm">{q!.q.replace(/<table[\s\S]*<\/table>/g, '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').slice(0, 150)}…</span>
            <Icon n="vai" />
          </summary>
          <div style={{ padding: '4px 16px 18px' }}>
            <Origin q={q!} />
            <Html className="enun" h={q!.q} />
            <Alternatives q={q!} ord={q!.a.map((_, k) => k)} chosen={a} shown cut={[]} />
            {q!.x && (
              <div className="expl">
                <Html h={q!.x} />
              </div>
            )}
            {q!.l && (
              <p style={{ marginTop: 10 }}>
                <a href={`#/aula/${q!.l}`}>Abrir a aula</a>
              </p>
            )}
          </div>
        </details>
      ))}
    </main>
  );
}
