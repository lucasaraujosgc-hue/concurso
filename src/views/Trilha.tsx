import { useEffect, useState } from 'react';
import { Roseta } from '../components/art';
import { Foco, da } from '../components/Foco';
import { Bar, Carimbo, Icon, Selo, pct } from '../components/ui';
import { br, hm } from '../lib/dates';
import { byWeight, forecast, model, type LessonState, type Unit } from '../lib/engine';
import { useVersion } from '../lib/store';

/** O álbum: uma etapa por vez, ou todas abertas. */
export default function Trilha() {
  useVersion();
  const m = model();
  const f = forecast(m);
  const done = m.order.filter((x) => x.done).length;
  const cur = m.current;
  const at = Math.max(0, m.units.findIndex((u) => u.lessons.some((x) => x === cur)));
  const [sel, setSel] = useState(at);
  const [all, setAll] = useState(false);
  const focus = m.s.focus.join();
  useEffect(() => setSel(at), [focus]);
  const i = Math.min(sel, m.units.length - 1);
  const u = m.units[i];
  const go = (n: number) => {
    setSel(n);
    if (all) document.getElementById(`etapa-${n + 1}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  return (
    <main className="main">
      <div className="so-barra" style={{ marginBottom: 14 }}>
        <Foco className="solta" />
      </div>
      <header className="capa bloco-cor">
        <Roseta />
        <div>
          <h1>Trilha {m.exams.length > 1 ? 'combinada' : da(m.exams[0])}</h1>
          <p>
            {hm(f.rest)} de estudo pela frente, com questões e revisões.{f.end ? ` No seu ritmo, termina em ${br(f.end)}.` : ''}
            {done > 0 && byWeight(m) && <span className="so-tab"> Como o tempo até a prova não cobre tudo, o Painel passa na frente as aulas que mais pesam.</span>}
          </p>
        </div>
        <p className="conta-g">
          <b className="num">{done}</b> de {m.order.length} aulas carimbadas
        </p>
        <div className="etapas" role="group" aria-label="Etapas da trilha">
          {m.units.map((x, n) => {
            const full = x.done === x.lessons.length;
            return (
              <button key={x.n} className={(n === i && !all ? 'aqui' : '') + (full ? ' cheia' : '')} aria-pressed={n === i && !all} style={{ ['--p' as string]: pct(x.done / x.lessons.length) }} aria-label={`Etapa ${x.n}: ${x.done} de ${x.lessons.length} aulas`} onClick={() => go(n)}>
                {full ? <Icon n="ok" /> : x.n}
              </button>
            );
          })}
        </div>
      </header>
      {(all ? m.units : [u]).map((x) => (
        <Etapa key={x.n} u={x} cur={cur} />
      ))}
      <div className="row wrap" style={{ justifyContent: 'center' }}>
        {!all && i > 0 && (
          <button className="btn" onClick={() => go(i - 1)}>
            <Icon n="volta" /> Etapa {i}
          </button>
        )}
        <button className="btn g" onClick={() => setAll(!all)}>
          {all ? 'Ver uma etapa por vez' : 'Abrir o álbum inteiro'}
        </button>
        {!all && i < m.units.length - 1 && (
          <button className="btn" onClick={() => (go(i + 1), window.scrollTo({ top: 0 }))}>
            Etapa {i + 2} <Icon n="vai" />
          </button>
        )}
      </div>
    </main>
  );
}

function Etapa({ u, cur }: { u: Unit; cur: LessonState | null }) {
  return (
    <section className="cartela" id={`etapa-${u.n}`}>
      <header>
        <h2>Etapa {u.n}</h2>
        <span className="dim num grow">
          {u.done} de {u.lessons.length} aulas, {hm(u.min)}
        </span>
        <Bar v={u.done / u.lessons.length} label={`Etapa ${u.n}: ${pct(u.done / u.lessons.length)}`} />
      </header>
      <div className="selos">
        {u.lessons.map((x) => (
          <Selo key={x.l.id} x={x} atual={x === cur} novo={!!x.d.t1 && Date.now() - x.d.t1 < 8000} />
        ))}
        <a className={'selo prova' + (u.exam !== null ? ' carimbado' : '')} href={`#/sessao/etapa/${u.n}`}>
          <Roseta />
          <span className="tit">Avaliação da etapa&nbsp;{u.n}</span>
          <span className="sm">{u.exam !== null ? 'Pode refazer: as questões mudam.' : u.done < u.lessons.length ? 'Melhor depois de carimbar todas as aulas.' : 'Tudo carimbado: confira o que ficou.'}</span>
          <span className="pe">20 questões</span>
          {u.exam !== null && <Carimbo a={pct(u.exam)} b={u.exam >= 0.7 ? 'Aprovado' : 'Rever'} ref2={u.exam < 0.7} />}
        </a>
      </div>
    </section>
  );
}
