import { useEffect, useRef } from 'react';
import { Bar, Cab, Carimbo, Selo, pct } from '../components/ui';
import { br, hm } from '../lib/dates';
import { byWeight, forecast, model } from '../lib/engine';
import { useVersion } from '../lib/store';

export default function Trilha() {
  useVersion();
  const m = model();
  const f = forecast(m);
  const here = useRef<HTMLElement>(null);
  const done = m.order.filter((x) => x.done).length;
  const cur = m.current;
  const at = m.units.findIndex((u) => u.lessons.some((x) => x === cur));
  useEffect(() => {
    if (at > 0) here.current?.scrollIntoView({ block: 'start' });
  }, []);
  return (
    <main className="main">
      <Cab t="Trilha">
        {done} de {m.order.length} aulas carimbadas, {hm(f.rest)} de estudo pela frente, contando questões e revisões.{f.end ? ` Previsão de término: ${br(f.end)}.` : ''} A ordem mistura as disciplinas e dá prioridade ao que
        vale mais nos concursos escolhidos. {done > 0 && byWeight(m) ? 'Como o tempo até a prova não cobre tudo, o Painel passa na frente as aulas que mais pesam. ' : ''}Você pode abrir qualquer selo, em qualquer ordem.
      </Cab>
      <div style={{ marginBottom: 26 }}>
        <Bar v={m.order.length ? done / m.order.length : 0} label="Trilha concluída" />
      </div>
      {m.units.map((u, i) => (
        <section className="cartela" key={u.n} ref={i === at ? here : undefined} style={{ scrollMarginTop: 16 }}>
          <header>
            <h2>Etapa {u.n}</h2>
            <span className="dim sm num">
              {u.done} de {u.lessons.length} aulas, {hm(u.min)}
            </span>
          </header>
          <div className="selos">
            {u.lessons.map((x) => (
              <Selo key={x.l.id} x={x} atual={x === cur} novo={!!x.d.t1 && Date.now() - x.d.t1 < 8000} />
            ))}
            <a className={'selo prova' + (u.exam !== null ? ' feito' : '')} href={`#/sessao/etapa/${u.n}`}>
              <span className="disc">Avaliação</span>
              <span className="tit">
                Etapa {u.n}: 20 questões sobre estas aulas
                {u.done < u.lessons.length && <span className="dim sm" style={{ display: 'block', font: '400 0.85rem var(--sans)', marginTop: 6 }}>Melhor fazer depois de carimbar as {u.lessons.length} aulas.</span>}
              </span>
              <span className="val num">
                20<small> questões</small>
              </span>
              {u.exam !== null && <Carimbo a={pct(u.exam)} b={u.exam >= 0.7 ? 'Aprovado' : 'Rever'} ref2={u.exam < 0.7} />}
            </a>
          </div>
        </section>
      ))}
    </main>
  );
}
