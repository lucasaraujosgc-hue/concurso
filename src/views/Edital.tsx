import { useState } from 'react';
import { bancaName, subjectOf } from '../content';
import { MiniArte, Roseta, Vinheta } from '../components/art';
import { Escolha, countdown, face } from '../components/Foco';
import { Cab, Card, Chips, LevelTag, Meter, MixBar, MixKey, pct } from '../components/ui';
import { remedy } from '../lib/coach';
import { br } from '../lib/dates';
import { leiExam, leiModel } from '../lib/lei';
import { alsoIn, dateKind, examDate, examList, examState, markTopic, model, type ExamState, type SubjectState } from '../lib/engine';
import { chance } from '../lib/report';
import { useVersion } from '../lib/store';

type View = 'edital' | 'ganho';
type Show = 'tudo' | 'falta' | 'reforco';
const dec = (x: number) => (x * 100).toFixed(1).replace('.', ',') + '%';

export default function Edital({ id }: { id?: string }) {
  useVersion();
  const m = model();
  const [ex, setEx] = useState(id ?? m.exams[0]?.id);
  const [view, setView] = useState<View>('edital');
  const [show, setShow] = useState<Show>('tudo');
  const [pick, setPick] = useState(false);
  const e = examList(m).find((x) => x.id === ex) ?? m.exams[0];
  if (!e) return <div className="vazio">Nenhum edital cadastrado.</div>;
  const st = examState(e, m);
  const letra = leiExam(e, leiModel(m));
  return (
    <main className="main">
      <Cab t="Edital">Estudado é o que você leu e fechou com questões. Dominado é o que você provou saber, em questões e dias diferentes.</Cab>
      {examList(m).length > 1 && (
        <div style={{ marginBottom: 16 }}>
          <Chips label="Concurso" v={e.id} set={setEx} items={examList(m).map((x) => [x.id, x.curto])} />
        </div>
      )}
      <div className="painel-g">
        <section className={'agora-c bloco-cor ' + face(e.id)[1]}>
          <Roseta />
          <div>
            <h2>{e.nome}</h2>
            <p className="que">
              {bancaName(e.banca)}. Prova em {br(examDate(e.id))}
              {{ sua: '', edital: ' (data provável do edital)', estimada: ' (estimada)' }[dateKind(e.id, m.s)]}, {countdown(examDate(e.id))}.
            </p>
            <div className="par" style={{ marginTop: 18, maxWidth: 330 }}>
              <p>
                <span className="grande num">{pct(st.all.cover)}</span>
                <span className="sm">estudado</span>
              </p>
              <p>
                <span className="grande num">{pct(st.all.dom)}</span>
                <span className="sm">dominado</span>
              </p>
            </div>
            {!m.exams.includes(e) && (
              <div className="acao">
                <button className="btn claro" onClick={() => setPick(true)}>
                  Priorizar este edital
                </button>
              </div>
            )}
          </div>
          <Vinheta s={face(e.id)[0]} />
        </section>
        <Card t="Situação do concurso">
          <p>{e.situacao}</p>
          <p className="sm dim">
            Base: {e.base}{' '}
            {e.fonte.startsWith('http') && (
              <a href={e.fonte} target="_blank" rel="noreferrer">
                Fonte
              </a>
            )}
          </p>
        </Card>
      </div>
      <Card className="espaco">
        <div className="duas-barras">
          <b>Assuntos</b>
          <MixBar mix={st.all.mix} />
          <span className="sm">
            <b className="num">{pct(st.all.dom)}</b> dominado
          </span>
          {letra.n > 0 && (
            <>
              <a href="#/lei">Letra da lei</a>
              <MixBar mix={letra.mix} />
              <span className="sm">
                <b className="num">{pct(letra.mix.dominado)}</b> dominado
              </span>
            </>
          )}
        </div>
        <MixKey mix={letra.n ? undefined : st.all.mix} />
      </Card>
      {pick && <Escolha first={e.id} onClose={() => setPick(false)} />}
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

/** O progresso é da aula: avança, ao mesmo tempo, em todo edital que cobra a disciplina. */
const also = (s: SubjectState, e: ExamState['e']) => {
  const xs = alsoIn(
    s.topics.flatMap((t) => t.l.map((x) => x.l.id)),
    e,
  ).map((x) => x.curto);
  return xs.length ? `. Conta também ${xs.length > 1 ? `para ${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : `para ${xs[0]}`}` : '. Só cai aqui';
};
/** Desenho da disciplina do edital: o da aula a que o primeiro item se liga. */
const art = (s: SubjectState) => {
  const id = s.topics.find((t) => t.l.length)?.l[0].l.s ?? 'met';
  return { s: id, ink: subjectOf(id).ink };
};

function Parts({ st, show }: { st: ExamState; show: Show }) {
  const lei = leiModel();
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
              <MiniArte {...art(s)} />
              <span className="grow">
                <b>{s.d.t}</b>
                <span className="dim sm">
                  {worth(s)}
                  {also(s, st.e)}
                </span>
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
                  onChange={(ev) => markTopic(st.e.id, s.d, s.d.topics.find((x) => x.t === t.t)!, ev.target.checked)}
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
                        {lei.lessons.get(x.l.id)?.score != null ? `, letra da lei ${pct(lei.lessons.get(x.l.id)!.score!)}` : ''}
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
