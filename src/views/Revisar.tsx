import { useState } from 'react';
import { lessonById, subjectOf } from '../content';
import { MiniArte } from '../components/art';
import { Chart } from '../components/charts';
import { Cab, Card, Html, Icon, pct } from '../components/ui';
import { useClock } from '../lib/clock';
import { ERROR_RULE, openReview, saveReview } from '../lib/coach';
import { addDays, brShort, longDate, relative, today } from '../lib/dates';
import { count, dueErrors, dueReviews, finishReview, hits, model, openErrors, paused, qDoc, reinforcements, spreadBacklog, waitingErrors, type LessonState } from '../lib/engine';
import { dueTrechos, leiModel } from '../lib/lei';
import { patterns } from '../lib/report';
import { go, toast } from '../lib/router';
import { useVersion } from '../lib/store';
import { BlockView } from './Aula';

export function RevisarLista() {
  useVersion();
  const m = model();
  const [more, setMore] = useState('');
  const t = today();
  const due = dueReviews(m);
  const late = due.filter((x) => x.late > 0);
  const now = due.filter((x) => !x.late);
  const reinf = reinforcements(m);
  const stop = paused(m);
  const next = m.order.filter((x) => x.done && x.due && x.due > t).sort((a, b) => (a.due! < b.due! ? -1 : 1));
  const soon = next.filter((x) => x.due! <= addDays(t, 7));
  const agenda = Array.from({ length: 14 }, (_, i) => addDays(t, i)).map((d, i) => ({ d, n: i ? next.filter((x) => x.due === d).length : due.length }));
  const row = (x: LessonState, href = `/revisar/${x.l.id}`) => (
    <a className="ln" key={x.l.id} href={'#' + href}>
      <MiniArte s={x.l.s} ink={subjectOf(x.l.s).ink} />
      <span className="grow">
        <b>{x.l.t}</b>
        <span className="dim sm">
          {subjectOf(x.l.s).t}
          {x.m !== null && <>, domínio de {pct(x.m)}</>}
        </span>
      </span>
      <span className={'min' + (x.late ? ' tarde' : '')}>{x.due ? (x.due > t ? relative(x.due) : x.late ? relative(addDays(t, -x.late)) : 'hoje') : ''}</span>
    </a>
  );
  return (
    <main className="main">
      <Cab t="Revisão">Cada aula volta pouco antes de você esquecer. Comece de cima: é o que mais pesa na prova e está mais perto de sumir da memória.</Cab>
      {!due.length && !next.length && !reinf.length ? (
        <p className="vazio">Conclua a primeira aula para começar as revisões.</p>
      ) : (
        <div className="painel-g">
          <div className="col">
            {late.length >= 3 && (
              <div className="aviso row">
                <Icon n="alerta" />
                <span className="grow">
                  <b>{late.length} atrasadas.</b> <span className="sm">Faça as primeiras da lista hoje e reparta o resto.</span>
                </span>
                <button
                  className="btn mini"
                  onClick={() => {
                    const x = spreadBacklog(m);
                    toast(x.moved ? `${x.moved} revisões repartidas pelos próximos ${x.days} dias.` : 'Tudo cabe hoje.');
                  }}
                >
                  Repartir
                </button>
              </div>
            )}
            {(stop.reviews > 0 || stop.errors > 0) && (
              <p className="aviso sm" style={{ background: 'var(--album)' }}>
                Em pausa, por serem só de outros editais: {[stop.reviews && `${stop.reviews} ${stop.reviews === 1 ? 'aula' : 'aulas'} em revisão`, stop.errors && `${stop.errors} ${stop.errors === 1 ? 'erro' : 'erros'}`].filter(Boolean).join(' e ')}. Voltam se você mudar a prioridade.
              </p>
            )}
            {!due.length && !reinf.length && <p className="caixa">Nada vencido hoje. {next[0] && `A próxima revisão é ${relative(next[0].due!)}: ${next[0].l.t}.`}</p>}
            {(
              [
                ['Em reforço', reinf, true],
                ['Atrasadas', late, false],
                ['Para hoje', now, false],
                ['Próximos 7 dias', soon, false],
              ] as [string, LessonState[], boolean][]
            ).map(([h, xs, aula]) =>
              xs.length ? (
                <section key={h} className="bloco">
                  <h2>
                    {h} <span className="dim sm num">{xs.length}</span>
                  </h2>
                  <div className="form">{(more === h ? xs : xs.slice(0, 5)).map((x) => row(x, aula ? `/aula/${x.l.id}` : undefined))}</div>
                  {xs.length > 5 && more !== h && (
                    <button className="btn g mini" onClick={() => setMore(h)}>
                      Ver mais {xs.length - 5}
                    </button>
                  )}
                </section>
              ) : null,
            )}
          </div>
          <div className="col">
            <Card t="Agenda de revisões">
              <Chart
                kind="bar"
                h={130}
                table={false}
                max={Math.max(4, Math.ceil(Math.max(...agenda.map((x) => x.n)) / 2) * 2)}
                label="Revisões marcadas para os próximos 14 dias"
                fmt={(v) => String(v)}
                hint="Toque em um dia. O sistema espalha as revisões para não vencerem todas juntas."
                series={[{ t: 'Revisões', v: agenda.map((x) => x.n) }]}
                data={agenda.map((x, i) => ({ k: x.d, x: i ? brShort(x.d) : 'hoje', tip: `${longDate(x.d)}: ${x.n} ${x.n === 1 ? 'revisão' : 'revisões'}` }))}
              />
            </Card>
            <Errors />
            <Letra />
          </div>
        </div>
      )}
    </main>
  );
}

/** Trechos de lei que vencem: a agenda deles é própria, por trecho e não por aula. */
function Letra() {
  const m = model();
  const lm = leiModel(m);
  const due = dueTrechos(m, lm).length;
  const t = today();
  const week = [...lm.ts.values()].filter((x) => x.w > 0 && x.due && x.due > t && x.due <= addDays(t, 7)).length;
  if (!due && !week) return null;
  return (
    <Card t="Lei seca" link={['Abrir', '/lei']}>
      <p>
        {due ? (
          <>
            <b className="num">{due}</b> {due === 1 ? 'trecho vence' : 'trechos vencem'} hoje.
          </>
        ) : (
          'Nenhum trecho vence hoje.'
        )}{' '}
        {week > 0 && <span className="dim">Mais {week} nos próximos 7 dias.</span>}
      </p>
      {due > 0 && (
        <a className="btn p" href="#/letra/revisao?n=18&novo=1">
          Revisar {Math.min(18, due)}
        </a>
      )}
    </Card>
  );
}

/** Caderno de erros: o que vence, por que você erra e o que fazer. */
function Errors() {
  const m = model();
  const due = dueErrors(m);
  const open = openErrors(m);
  const wait = waitingErrors(m).length;
  const last = (id: string) => qDoc(id).h?.findLast((a) => !a[1]);
  const sure = open.filter((id) => last(id)?.[4] === 2).length;
  const luck = open.filter((id) => qDoc(id).h?.at(-1)?.[1]).length;
  const hard = open.filter((id) => (qDoc(id).h?.filter((a) => !a[1]).length ?? 0) >= 3).length;
  const ps = patterns(hits(m), Date.now()).list.slice(0, 2);
  return (
    <Card t="Caderno de erros" link={['Padrões', '/desempenho?ver=erros']}>
      {open.length ? (
        <>
          <p>
            <b className="num">{open.length}</b> {open.length === 1 ? 'questão aberta' : 'questões abertas'}, <b className="num">{due.length}</b> para hoje.
          </p>
          <ul className="lidos sm">
            {sure > 0 && <li>{sure} com erro marcado como certeza: {sure === 1 ? 'vem' : 'vêm'} primeiro.</li>}
            {hard > 0 && <li>{hard} já {hard === 1 ? 'errada' : 'erradas'} três vezes ou mais: {hard === 1 ? 'precisa' : 'precisam'} de um acerto a mais para sair.</li>}
            {luck > 0 && <li>{luck} {luck === 1 ? 'acertada' : 'acertadas'} na última vez, à espera de confirmação.</li>}
          </ul>
          <a className="btn p" href="#/sessao/erros">
            Refazer {due.length ? `${Math.min(20, due.length)} de hoje` : 'as abertas'}
          </a>
          {ps.map((p) => (
            <p className="sm" key={p.id}>
              <b>
                {p.t} ({pct(p.share)}).
              </b>{' '}
              {p.act}
            </p>
          ))}
        </>
      ) : (
        <p className="dim">Nada aberto. {ERROR_RULE}</p>
      )}
      {wait > 0 && (
        <p className="sm dim">
          {wait === 1 ? 'Mais 1 erro é de assunto que você ainda não estudou. Ele espera' : `Mais ${wait} erros são de assuntos que você ainda não estudou. Eles esperam`} a aula: antes dela, refazer é decorar a resposta.
        </p>
      )}
    </Card>
  );
}

/** Revisão de uma aula: lembretes → flashcards → questões. */
export default function Revisar({ id }: { id: string }) {
  const l = lessonById.get(id);
  // retoma os flashcards de onde pararam
  const [saved] = useState(() => {
    const r = openReview();
    return r?.id === id && l && r.i < l.cards.length ? r : null;
  });
  const [step, setStep] = useState<'lembretes' | 'cards'>('cards');
  const [i, setI] = useState(saved?.i ?? 0);
  const [open, setOpen] = useState(false);
  const [pts, setPts] = useState(saved?.pts ?? 0);
  useClock('r', () => ({ lesson: id, s: l?.s }));
  if (!l) return <div className="vazio">Aula não encontrada.</div>;
  const tips = l.blocks.filter((b) => b.t === 'trap' || b.t === 'tip' || b.t === 'law' || b.t === 'formula');
  const grade = (v: number) => {
    const sum = pts + v;
    count({ card: 1 });
    if (i < l.cards.length - 1) {
      setPts(sum);
      setI(i + 1);
      setOpen(false);
      saveReview({ id, i: i + 1, pts: sum, at: Date.now() });
      return;
    }
    saveReview(null);
    const c = sum / l.cards.length;
    if (model().byLesson.get(id)?.length) go(`/sessao/revisao/${id}?c=${c.toFixed(2)}&novo=${Date.now().toString(36)}`);
    else {
      finishReview(id, c, c);
      go('/');
    }
  };
  return (
    <main className={'main estreita ' + subjectOf(l.s).ink}>
      <header className="cab" style={{ alignItems: 'center' }}>
        <MiniArte s={l.s} ink={subjectOf(l.s).ink} />
        <div className="grow">
          <h1 style={{ fontSize: '1.45rem' }}>{l.t}</h1>
          <p>{step === 'cards' ? `Flashcard ${i + 1} de ${l.cards.length}. Responda de cabeça antes de virar.` : 'Pegadinhas, macetes e súmulas desta aula.'}</p>
        </div>
      </header>
      {step === 'cards' && (
        <div className="passos" aria-hidden="true">
          {l.cards.map((c, n) => (
            <i key={c.id} className={n < i || (n === i && open) ? 'feito' : ''} />
          ))}
        </div>
      )}
      {step === 'lembretes' ? (
        <div className="stack">
          <div className="caixa txt">
            {tips.map((b) => (
              <BlockView key={b.id} b={b} />
            ))}
          </div>
          <button className="btn p" onClick={() => setStep('cards')}>
            Voltar aos flashcards
          </button>
        </div>
      ) : (
        <div className="stack">
          <button className="ficha" onClick={() => setOpen(true)} aria-label={open ? undefined : 'Virar o cartão'}>
            <Html as="span" h={l.cards[i].q} />
            {open ? <Html as="span" className="resp" h={l.cards[i].a} /> : <span className="dim sm">Toque para ver a resposta</span>}
          </button>
          {open ? (
            <div className="notas-3">
              <button className="btn" onClick={() => grade(0)}>
                Errei
              </button>
              <button className="btn k1" onClick={() => grade(0.5)}>
                Mais ou menos
              </button>
              <button className="btn k2" onClick={() => grade(1)}>
                Lembrei
              </button>
            </div>
          ) : (
            <button className="btn p" style={{ width: '100%', minHeight: 58 }} onClick={() => setOpen(true)}>
              Ver resposta
            </button>
          )}
          <div className="row wrap">
            {tips.length > 0 && (
              <button className="btn g" onClick={() => setStep('lembretes')}>
                Ver pegadinhas e macetes
              </button>
            )}
            <a className="btn g" href={`#/aula/${id}`}>
              Abrir a aula
            </a>
          </div>
        </div>
      )}
    </main>
  );
}
