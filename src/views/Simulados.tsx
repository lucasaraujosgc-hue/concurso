import { useState } from 'react';
import { bancaName } from '../content';
import { Bar, Cab, pct } from '../components/ui';
import { br, hm, iso } from '../lib/dates';
import { examList, model } from '../lib/engine';
import { go } from '../lib/router';
import type { SimDoc } from '../lib/session';
import { list, useVersion } from '../lib/store';

export default function Simulados() {
  useVersion();
  const m = model();
  const exams = examList(m);
  const [id, setId] = useState(exams[0]?.id ?? '');
  const e = exams.find((x) => x.id === id) ?? exams[0];
  const total = e?.subjects.reduce((a, d) => a + d.q, 0) ?? 0;
  const [n, setN] = useState(30);
  const [so, setSo] = useState(false);
  const size = Math.min(n || total, total);
  const time = e ? (e.parts.reduce((a, p) => a + p.time, 0) || total * 3) * (size / (total || 1)) : 0;
  const past = list<SimDoc>('sim:').sort((a, b) => b[1].end - a[1].end);
  return (
    <main className="main">
      <Cab t="Simulados">Prova cronometrada, sem correção no meio, na proporção de questões e nos mínimos do edital. A nota sai no fim, por disciplina.</Cab>
      <div className="dois">
        <section className="caixa stack">
          <h2>Novo simulado</h2>
          <div className="chips" role="group" aria-label="Concurso">
            {exams.map((x) => (
              <button key={x.id} className="chip" aria-pressed={x.id === e.id} onClick={() => setId(x.id)}>
                {x.curto}
              </button>
            ))}
          </div>
          {e && (
            <>
              <p className="sm dim">
                Modelo: {e.base} Banca: {bancaName(e.banca)}.
              </p>
              <div className="chips" role="group" aria-label="Tamanho">
                {[30, 60, 0].map((x) => (
                  <button key={x} className="chip num" aria-pressed={n === x} onClick={() => setN(x)}>
                    {x ? `${x} questões` : `Completo (${total})`}
                  </button>
                ))}
              </div>
              <label className="check">
                <input type="checkbox" checked={so} onChange={(ev) => setSo(ev.target.checked)} />
                Só assuntos que já estudei
              </label>
              <button className="btn p" onClick={() => go(`/sessao/prova/${e.id}?n=${size}${so ? '&so=1' : ''}&novo=${Date.now().toString(36)}`)}>
                Começar: {size} questões em {hm(time)}
              </button>
            </>
          )}
        </section>
        <section className="caixa stack">
          <h2>Teste de nivelamento</h2>
          <p className="dim">Três questões por disciplina, para medir o ponto de partida. O resultado calibra o treino e mostra quais aulas você pode marcar como já sabidas.</p>
          <a className="btn" href="#/sessao/nivel">
            Fazer o nivelamento
          </a>
        </section>
      </div>
      <h2 style={{ margin: '28px 0 12px' }}>Resultados</h2>
      {past.length ? (
        <div className="form">
          {past.map(([k, d]) => (
            <a className="ln" key={k} href={`#/resultado/${k.slice(4)}`}>
              <span className="grow">
                <b>{d.t}</b>
                <span className="dim sm">
                  {br(iso(new Date(d.end)))}, {d.ids.length} questões em {hm(d.used / 60)}
                </span>
              </span>
              <span style={{ width: 120 }}>
                <Bar v={d.score} />
              </span>
              <b className="num" style={{ width: 52, textAlign: 'right' }}>
                {pct(d.score)}
              </b>
            </a>
          ))}
        </div>
      ) : (
        <p className="dim">Seus simulados e avaliações de etapa aparecem aqui.</p>
      )}
    </main>
  );
}
