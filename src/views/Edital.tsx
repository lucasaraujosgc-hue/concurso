import { useState } from 'react';
import { bancaName, lessonById } from '../content';
import { Bar, Cab, pct } from '../components/ui';
import { examList, model, projection } from '../lib/engine';
import { hash } from '../content/parse';
import { get, put, useVersion } from '../lib/store';

export default function Edital({ id }: { id?: string }) {
  useVersion();
  const m = model();
  const [ex, setEx] = useState(id ?? m.exams[0]?.id);
  const e = examList(m).find((x) => x.id === ex) ?? m.exams[0];
  if (!e) return <div className="vazio">Nenhum edital cadastrado.</div>;
  const p = projection(e, m);
  const key = (s: string, t: string) => `top:${e.id}:${hash(s + t)}`;
  const doneTopic = (s: string, t: { t: string; l: string[] }) => !!get(key(s, t.t))?.ok || (t.l.length > 0 && t.l.every((l) => m.by.get(l)?.done));
  return (
    <main className="main">
      <Cab t="Edital verticalizado">Cada item do edital, ligado à aula que o cobre. O item é marcado sozinho quando você conclui as aulas; marque à mão o que estudou por fora.</Cab>
      <div className="chips" style={{ marginBottom: 16 }}>
        {examList(m).map((x) => (
          <button key={x.id} className="chip" aria-pressed={x.id === e.id} onClick={() => setEx(x.id)}>
            {x.curto}
          </button>
        ))}
      </div>
      <div className="caixa stack" style={{ marginBottom: 18 }}>
        <h2>{e.nome}</h2>
        <p>{e.situacao}</p>
        <p className="sm dim">
          Base do conteúdo: {e.base} Banca: {bancaName(e.banca)}.{' '}
          {e.fonte.startsWith('http') && (
            <a href={e.fonte} target="_blank" rel="noreferrer">
              Fonte
            </a>
          )}
        </p>
      </div>
      {e.parts.map((part) => (
        <section key={part.id} style={{ marginBottom: 26 }}>
          <h2 style={{ marginBottom: 10 }}>
            {part.t} <span className="dim sm">{part.min ? `(mínimo de ${part.min}%)` : ''}</span>
          </h2>
          {p.subjects
            .filter((s) => s.d.part === part.id)
            .map((s) => {
              const ok = s.d.topics.filter((t) => doneTopic(s.d.t, t)).length;
              return (
                <details className="disc" key={s.d.t}>
                  <summary>
                    <span className="grow">
                      <b style={{ fontFamily: 'var(--slab)', fontSize: '1.08rem' }}>{s.d.t}</b>
                      <br />
                      <span className="dim sm">
                        {s.d.q ? `${s.d.q} questões${s.d.p !== 1 ? `, peso ${s.d.p}` : ''}. ` : ''}
                        {ok} de {s.d.topics.length} itens
                      </span>
                    </span>
                    <span style={{ width: 130 }}>
                      <Bar v={ok / s.d.topics.length} />
                    </span>
                  </summary>
                  {s.d.topics.map((t) => (
                    <div className="top-l" key={t.t}>
                      <input
                        type="checkbox"
                        aria-label={`Estudado: ${t.t}`}
                        checked={doneTopic(s.d.t, t)}
                        onChange={(ev) => put(key(s.d.t, t.t), { ok: ev.target.checked ? 1 : 0 })}
                        style={{ width: 24, height: 24, accentColor: 'var(--fiscal)', flex: 'none', marginTop: 2 }}
                      />
                      <div className="grow">
                        {t.t}
                        <div className="sm">
                          {t.l.map((l) => {
                            const x = m.by.get(l);
                            return x ? (
                              <a key={l} href={`#/aula/${l}`} style={{ marginRight: 16 }}>
                                {lessonById.get(l)!.t}
                                {x.m !== null ? ` (${pct(x.m)})` : ''}
                              </a>
                            ) : null;
                          })}
                          {!t.l.some((l) => m.by.has(l)) && <span className="dim">Ainda sem aula no sistema</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </details>
              );
            })}
        </section>
      ))}
    </main>
  );
}
