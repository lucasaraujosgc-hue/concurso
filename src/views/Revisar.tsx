import { useState } from 'react';
import { lessonById, subjectOf } from '../content';
import { Cab, Html } from '../components/ui';
import { useClock } from '../lib/clock';
import { count, dueReviews, finishReview, model } from '../lib/engine';
import { relative } from '../lib/dates';
import { go } from '../lib/router';
import { useVersion } from '../lib/store';
import { BlockView } from './Aula';

export function RevisarLista() {
  useVersion();
  const m = model();
  const due = dueReviews(m);
  const later = m.order.filter((x) => x.d.st === 'feita' && !due.includes(x)).sort((a, b) => (a.due! < b.due! ? -1 : 1));
  return (
    <main className="main">
      <Cab t="Revisão">Cada aula concluída volta em 1, 3, 7, 15, 30 e 60 dias. Quem acerta espaça mais; quem erra vê de novo antes.</Cab>
      {!due.length && !later.length && <p className="vazio">Conclua a primeira aula para começar as revisões.</p>}
      {[
        ['Para hoje', due],
        ['Agendadas', later.slice(0, 40)],
      ].map(([t, xs]) =>
        (xs as typeof due).length ? (
          <section key={t as string} style={{ marginBottom: 24 }}>
            <h2 style={{ marginBottom: 10 }}>{t as string}</h2>
            <div className="form">
              {(xs as typeof due).map((x) => (
                <a className="ln" key={x.l.id} href={`#/revisar/${x.l.id}`}>
                  <i className={'cor ' + subjectOf(x.l.s).ink} />
                  <span className="grow">
                    <b>{x.l.t}</b>
                    <span className="dim sm">{subjectOf(x.l.s).t}</span>
                  </span>
                  <span className="min">{relative(x.due!)}</span>
                </a>
              ))}
            </div>
          </section>
        ) : null,
      )}
    </main>
  );
}

/** Revisão de uma aula: lembretes → flashcards → questões. */
export default function Revisar({ id }: { id: string }) {
  const l = lessonById.get(id);
  const [step, setStep] = useState<'lembretes' | 'cards'>('cards');
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [pts, setPts] = useState(0);
  useClock(id);
  if (!l) return <div className="vazio">Aula não encontrada.</div>;
  const tips = l.blocks.filter((b) => b.t === 'trap' || b.t === 'tip' || b.t === 'law' || b.t === 'formula');
  const grade = (v: number) => {
    const sum = pts + v;
    count({ card: 1 });
    if (i < l.cards.length - 1) {
      setPts(sum);
      setI(i + 1);
      setOpen(false);
      return;
    }
    const c = sum / l.cards.length;
    if (model().byLesson.get(id)?.length) go(`/sessao/revisao/${id}?c=${c.toFixed(2)}&novo=${Date.now().toString(36)}`);
    else {
      finishReview(id, c, c);
      go('/');
    }
  };
  return (
    <main className="main" style={{ maxWidth: 760 }}>
      <Cab t={l.t}>
        {step === 'cards' ? `Flashcard ${i + 1} de ${l.cards.length}. Responda de cabeça antes de virar.` : 'Pegadinhas, macetes e súmulas desta aula.'}
      </Cab>
      {step === 'lembretes' ? (
        <div className="stack">
          <div className="caixa txt" style={{ padding: 18 }}>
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
            <div className="row">
              <button className="btn grow" onClick={() => grade(0)}>
                Errei
              </button>
              <button className="btn grow" onClick={() => grade(0.5)}>
                Mais ou menos
              </button>
              <button className="btn p grow" onClick={() => grade(1)}>
                Lembrei
              </button>
            </div>
          ) : (
            <button className="btn p" onClick={() => setOpen(true)}>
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
