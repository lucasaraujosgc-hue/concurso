import { useMemo, useState } from 'react';
import { ORIGENS, bancaName, subjectOf } from '../content';
import type { Origin } from '../content/types';
import { Cab, Card, Chips, Meter, SubNav } from '../components/ui';
import { ERROR_RULE, trainLesson } from '../lib/coach';
import { dueErrors, model, openErrors, pick, qDoc, subjOf, weakLessons } from '../lib/engine';
import { go } from '../lib/router';
import { useVersion } from '../lib/store';

const start = (ids: string[]) => {
  sessionStorage.setItem('tf.livre', ids.join(','));
  go('/sessao/livre/' + Date.now().toString(36));
};

export default function Questoes() {
  const v = useVersion();
  const m = model();
  const [n, setN] = useState(15);
  const [s, setS] = useState('');
  const [l, setL] = useState('');
  const [b, setB] = useState('');
  const [o, setO] = useState<'' | 'real' | Origin>('');
  const [st, setSt] = useState<'' | 'inedita' | 'vista' | 'errada' | 'sorte' | 'marcada'>('');
  const due = dueErrors(m).length;
  const open = openErrors(m).length;
  const subjects = useMemo(() => [...new Set(m.questions.map(subjOf).filter((x): x is string => !!x))].sort((a, z) => subjectOf(a).t.localeCompare(subjectOf(z).t)), [v]);
  const match = m.questions.filter((q) => {
    const d = qDoc(q.id);
    const last = d.h?.at(-1);
    return (
      (!s || subjOf(q) === s) &&
      (!l || q.l === l) &&
      (!b || q.b === b) &&
      (!o || (o === 'real' ? q.o !== 'autoral' : q.o === o)) &&
      (!st || { inedita: !last, vista: !!last, errada: !!d.due, sorte: !!last?.[1] && last[4] === 0, marcada: !!d.flag }[st])
    );
  });
  const run = () => {
    const ok = new Set(match.map((q) => q.id));
    start(pick(n, { filter: (q) => ok.has(q.id) }, m));
  };
  const answered = m.questions.filter((q) => qDoc(q.id).h).length;
  const weak = weakLessons(m).slice(0, 5);

  return (
    <main className="main">
      <SubNav at="/questoes" />
      <Cab t="Questões">
        {m.questions.length} questões em uso, {answered} já respondidas, {m.questions.length - answered} inéditas.
      </Cab>
      <div className="dois solto">
        <div className="col">
          <Card t="Treino inteligente">
            <p className="dim">Escolhe o que rende mais pontos: assuntos de maior peso em que seu acerto é menor, misturando o que você já estudou.</p>
            <Chips label="Quantidade" v={n} set={setN} items={[10, 15, 25, 40].map((x) => [x, x])} />
            <a className="btn p" href={`#/sessao/treino/${Date.now().toString(36)}?n=${n}`}>
              Começar com {n} questões
            </a>
          </Card>
          <Card t="Caderno de erros">
            <p className="dim">
              {open ? `${open} ${open === 1 ? 'questão aberta' : 'questões abertas'}, ${due} para refazer hoje. ` : 'Nada aberto por enquanto. '}
              {ERROR_RULE}
            </p>
            {open > 0 && (
              <a className="btn p" href="#/sessao/erros">
                Refazer {due ? `${Math.min(20, due)} de hoje` : 'as abertas'}
              </a>
            )}
          </Card>
          {weak.length > 0 && (
            <Card t="Seus pontos fracos">
              {weak.map((x) => (
                <Meter key={x.l.id} t={x.l.t} v={x.m!} min={0.8} href={trainLesson(x.l.id)} tone="reforcar" />
              ))}
              <p className="sm dim">Toque para treinar 10 questões do assunto.</p>
            </Card>
          )}
        </div>

        <section className="caixa stack">
          <h2>Montar um treino</h2>
          <div className="stack">
            <label className="campo">
              <span>Disciplina</span>
              <select value={s} onChange={(e) => (setS(e.target.value), setL(''))}>
                <option value="">Todas</option>
                {subjects.map((x) => (
                  <option key={x} value={x}>
                    {subjectOf(x).t}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Assunto</span>
              <select value={l} onChange={(e) => setL(e.target.value)} disabled={!s}>
                <option value="">Todos</option>
                {[...m.by.values()]
                  .filter((x) => x.l.s === s)
                  .map((x) => (
                    <option key={x.l.id} value={x.l.id}>
                      {x.l.t}
                    </option>
                  ))}
              </select>
            </label>
            <label className="campo">
              <span>Origem</span>
              <select value={o} onChange={(e) => setO(e.target.value as typeof o)}>
                <option value="">Todas</option>
                <option value="real">Só provas reais</option>
                {(Object.keys(ORIGENS) as Origin[])
                  .filter((x) => m.questions.some((q) => q.o === x))
                  .map((x) => (
                    <option key={x} value={x}>
                      {ORIGENS[x]}
                    </option>
                  ))}
              </select>
            </label>
            <label className="campo">
              <span>Banca</span>
              <select value={b} onChange={(e) => setB(e.target.value)}>
                <option value="">Todas</option>
                {[...new Set(m.questions.map((q) => q.b))].map((x) => (
                  <option key={x} value={x}>
                    {bancaName(x)}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Situação</span>
              <select value={st} onChange={(e) => setSt(e.target.value as typeof st)}>
                <option value="">Todas</option>
                <option value="inedita">Inéditas</option>
                <option value="vista">Já respondidas</option>
                <option value="errada">No caderno de erros</option>
                <option value="sorte">Acertadas no chute</option>
                <option value="marcada">Marcadas por mim</option>
              </select>
            </label>
          </div>
          <Chips label="Quantidade" v={n} set={setN} items={[10, 15, 25, 40].map((x) => [x, x])} />
          <button className="btn p" disabled={!match.length} onClick={run}>
            Resolver {Math.min(n, match.length)} de {match.length}
          </button>
        </section>
      </div>
    </main>
  );
}
