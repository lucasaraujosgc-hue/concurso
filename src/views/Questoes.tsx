import { useMemo, useState } from 'react';
import { BANCO, bancaName, lessonById, subjectOf } from '../content';
import { Bar, Cab, Icon, pct } from '../components/ui';
import { dueErrors, model, openErrors, pick, qDoc, weakLessons } from '../lib/engine';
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
  const [st, setSt] = useState<'' | 'inedita' | 'errada' | 'marcada'>('');
  const [real, setReal] = useState(false);
  const due = dueErrors(m).length;
  const open = openErrors(m).length;
  const subjects = useMemo(() => [...new Set(m.questions.map((q) => (q.l ? lessonById.get(q.l)?.s : q.s)).filter((x): x is string => !!x))].sort((a, z) => subjectOf(a).t.localeCompare(subjectOf(z).t)), [v]);
  const match = m.questions.filter((q) => {
    const qs = q.l ? lessonById.get(q.l)?.s : q.s;
    const d = qDoc(q.id);
    return (!s || qs === s) && (!l || q.l === l) && (!b || q.b === b) && (!real || !!q.src) && (!st || (st === 'inedita' ? !d.h : st === 'errada' ? !!d.due : !!d.flag));
  });
  const run = () => {
    const ok = new Set(match.map((q) => q.id));
    start(pick(n, { filter: (q) => ok.has(q.id) }, m));
  };
  const answered = m.questions.filter((q) => qDoc(q.id).h).length;
  const weak = weakLessons(m).slice(0, 5);

  return (
    <main className="main">
      <Cab t="Questões">
        {m.questions.length} questões disponíveis, {answered} já respondidas. {BANCO.length > 0 && `${BANCO.length} são de provas reais da FGV (Exame da OAB). `}
        Importe provas das bancas para aumentar o banco.
      </Cab>
      <div className="dois">
        <section className="caixa stack">
          <h2>Treino inteligente</h2>
          <p className="dim">Escolhe o que rende mais pontos: assuntos de maior peso em que seu acerto é menor, misturando o que você já estudou.</p>
          <div className="chips" role="group" aria-label="Quantidade">
            {[10, 15, 25, 40].map((x) => (
              <button key={x} className="chip num" aria-pressed={n === x} onClick={() => setN(x)}>
                {x}
              </button>
            ))}
          </div>
          <a className="btn p" href={`#/sessao/treino/${Date.now().toString(36)}?n=${n}`}>
            Começar com {n} questões
          </a>
          {weak.length > 0 && (
            <div className="stack">
              <h3>Seus pontos fracos</h3>
              {weak.map((x) => (
                <button key={x.l.id} className="btn g" style={{ display: 'block', width: '100%', textAlign: 'left', padding: 0, fontWeight: 400 }} onClick={() => start(pick(10, { lessons: [x.l.id] }, m))}>
                  <span className="row sm">
                    <span className="grow">{x.l.t}</span>
                    <b className="num">{pct(x.m!)}</b>
                  </span>
                  <Bar v={x.m!} min={0.7} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="caixa stack">
          <h2>Caderno de erros</h2>
          <p className="dim">
            {open ? `${open} ${open === 1 ? 'questão aberta' : 'questões abertas'}, ${due} para refazer hoje. ` : 'Nada aberto por enquanto. '}
            Uma questão errada volta em 1, 3 e 8 dias e só sai depois de três acertos seguidos.
          </p>
          <a className="btn p" href="#/sessao/erros" aria-disabled={!open} style={open ? undefined : { pointerEvents: 'none', opacity: 0.45 }}>
            Refazer {due ? `${Math.min(20, due)} de hoje` : 'as abertas'}
          </a>
        </section>

        <section className="caixa stack" style={{ gridColumn: '1 / -1' }}>
          <h2>Montar um treino</h2>
          <div className="dois">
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
                <option value="inedita">Ainda não respondidas</option>
                <option value="errada">No caderno de erros</option>
                <option value="marcada">Marcadas por mim</option>
              </select>
            </label>
          </div>
          <label className="check">
            <input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} />
            Só questões de provas reais
          </label>
          <div className="row wrap">
            <button className="btn p" disabled={!match.length} onClick={run}>
              Resolver {Math.min(n, match.length)} de {match.length}
            </button>
            <a className="btn" href="#/importar">
              <Icon n="importar" /> Importar prova
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
