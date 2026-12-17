import { useState } from 'react';
import { bancaName } from '../content';
import { Cab, Card, Chips, LevelTag, Meter, MixBar, MixKey, pct } from '../components/ui';
import { remedy } from '../lib/coach';
import { examList, examState, model, type ExamState, type SubjectState } from '../lib/engine';
import { chance } from '../lib/report';
import { put, useVersion } from '../lib/store';

type View = 'edital' | 'ganho';
type Show = 'tudo' | 'falta' | 'reforco';
const dec = (x: number) => (x * 100).toFixed(1).replace('.', ',') + '%';

export default function Edital({ id }: { id?: string }) {
  useVersion();
  const m = model();
  const [ex, setEx] = useState(id ?? m.exams[0]?.id);
  const [view, setView] = useState<View>('edital');
  const [show, setShow] = useState<Show>('tudo');
  const e = examList(m).find((x) => x.id === ex) ?? m.exams[0];
  if (!e) return <div className="vazio">Nenhum edital cadastrado.</div>;
  const st = examState(e, m);
  return (
    <main className="main">
      <Cab t="Edital">Estudado é o que você já leu e fechou com questões. Dominado é o que você prova saber, em questões diferentes e dias diferentes. As duas contas seguem o peso de cada assunto na prova.</Cab>
      <div style={{ marginBottom: 16 }}>
        <Chips label="Concurso" v={e.id} set={setEx} items={examList(m).map((x) => [x.id, x.curto])} />
      </div>
      <div className="dois">
        <Card t={e.nome}>
          <div className="par">
            <p>
              <span className="grande num">{pct(st.all.cover)}</span>
              <span className="dim sm">do edital estudado</span>
            </p>
            <p>
              <span className="grande num">{pct(st.all.dom)}</span>
              <span className="dim sm">do edital dominado</span>
            </p>
          </div>
          <MixBar mix={st.all.mix} />
          <MixKey mix={st.all.mix} />
          {st.all.m !== null && <p className="sm dim">Domínio médio no que você já testou: {pct(st.all.m)}.</p>}
        </Card>
        <Card t="Situação do concurso">
          <p>{e.situacao}</p>
          <p className="sm dim">
            Base do conteúdo: {e.base} Banca: {bancaName(e.banca)}.{' '}
            {e.fonte.startsWith('http') && (
              <a href={e.fonte} target="_blank" rel="noreferrer">
                Fonte
              </a>
            )}
          </p>
        </Card>
      </div>
      <div className="row wrap" style={{ margin: '22px 0 14px' }}>
        <div className="grow">
          <Chips
            label="Organização"
            v={view}
            set={setView}
            items={[
              ['edital', 'Ordem do edital'],
              ['ganho', 'Maior ganho primeiro'],
            ]}
          />
        </div>
        {view === 'edital' && (
          <select className="mini" aria-label="Mostrar" value={show} onChange={(ev) => setShow(ev.target.value as Show)}>
            <option value="tudo">Todos os itens</option>
            <option value="falta">Só o que falta estudar</option>
            <option value="reforco">Só o que pede reforço</option>
          </select>
        )}
      </div>
      {view === 'ganho' ? <Gain st={st} /> : <Parts st={st} show={show} />}
    </main>
  );
}

const worth = (s: SubjectState) => `${s.d.q ? `${s.d.q} ${s.d.q === 1 ? 'questão' : 'questões'}${s.d.p !== 1 ? `, peso ${s.d.p}` : ''}: ` : ''}${pct(s.share)} da prova`;

function Parts({ st, show }: { st: ExamState; show: Show }) {
  const keep = (t: SubjectState['topics'][number]) => show === 'tudo' || (show === 'falta' ? t.lvl === 'novo' || t.lvl === 'lendo' : t.l.some((x) => x.lvl === 'reforcar'));
  return st.e.parts.map((part) => {
    const subjects = st.subjects.filter((s) => s.d.part === part.id && s.topics.some(keep));
    if (!subjects.length) return null;
    return (
      <section key={part.id} style={{ marginBottom: 26 }}>
        <h2 style={{ marginBottom: 10 }}>
          {part.t} <span className="dim sm">{part.min ? `(mínimo de ${part.min}%)` : ''}</span>
        </h2>
        {subjects.map((s) => (
          <details className="disc" key={s.d.t} open={show !== 'tudo'}>
            <summary className="ed-s">
              <span className="grow">
                <b>{s.d.t}</b>
                <span className="dim sm">{worth(s)}</span>
              </span>
              <span className="ed-n">
                <span className="row sm num">
                  <span className="grow">{pct(s.c.cover)} estudado</span>
                  <b>{pct(s.c.dom)} dominado</b>
                </span>
                <MixBar mix={s.c.mix} />
              </span>
            </summary>
            {s.topics.filter(keep).map((t) => (
              <div className="top-l" key={t.t}>
                <input
                  type="checkbox"
                  aria-label={`Estudado por fora: ${t.t}`}
                  title="Marque se estudou por fora"
                  checked={t.manual || (t.l.length > 0 && t.l.every((x) => x.studied))}
                  onChange={(ev) => put(t.key, { ok: ev.target.checked ? 1 : 0 })}
                />
                <div className="grow">
                  <p>
                    {t.t} <span className="dim sm num">{dec(t.share)}</span>
                  </p>
                  {t.l.map((x) => (
                    <a key={x.l.id} className="sm ed-a" href={`#/aula/${x.l.id}`}>
                      <LevelTag l={t.manual && (x.lvl === 'novo' || x.lvl === 'lendo') ? 'consolidar' : x.lvl} />
                      <span>
                        {x.l.t}
                        {x.m !== null ? `, domínio de ${pct(x.m)}` : ''}
                      </span>
                    </a>
                  ))}
                  {!t.l.length && <span className="dim sm">Ainda sem aula no sistema</span>}
                </div>
              </div>
            ))}
          </details>
        ))}
      </section>
    );
  });
}

/** Pontos que ainda dá para ganhar: peso na prova vezes o que falta dominar. */
function Gain({ st }: { st: ExamState }) {
  const subjects = [...st.subjects].filter((s) => s.max).sort((a, b) => b.max - b.pts - (a.max - a.pts));
  const top = Math.max(...subjects.map((s) => s.max - s.pts), 1);
  const total = st.subjects.reduce((a, s) => a + s.max, 0);
  const seen = new Map<string, { x: SubjectState['topics'][number]['l'][number]; w: number }>();
  for (const s of st.subjects) for (const t of s.topics) for (const x of t.l) seen.set(x.l.id, { x, w: (seen.get(x.l.id)?.w ?? 0) + t.share / t.l.length });
  const rows = [...seen.values()]
    .map(({ x, w }) => ({ x, w, gain: w * total * (1 - chance(x.m)) }))
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 20);
  return (
    <div className="dois solto">
      <Card t="Disciplinas">
        <p className="sm dim">Pontos que você ainda pode ganhar, de um total de {total}.</p>
        {subjects.map((s) => (
          <Meter key={s.d.t + s.d.part} t={s.d.t} v={(s.max - s.pts) / top} val={Math.round(s.max - s.pts)} sub={`de ${s.max}`} tone="neutro" />
        ))}
      </Card>
      <section className="stack">
        <div className="form">
          {rows.map(({ x, w, gain }) => {
            const go = x.studied ? remedy(x) : { act: x.d.st === 'lendo' ? 'Continuar' : 'Estudar', href: `/aula/${x.l.id}` };
            return (
              <div className="ln" key={x.l.id}>
                <span className="grow">
                  <b>{x.l.t}</b>
                  <span className="sm ed-a">
                    <LevelTag l={x.lvl} />
                    <span className="dim num">
                      {dec(w)} da prova, {gain.toFixed(1).replace('.', ',')} pontos a ganhar
                    </span>
                  </span>
                </span>
                <a className="btn mini" href={'#' + go.href}>
                  {go.act}
                </a>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
