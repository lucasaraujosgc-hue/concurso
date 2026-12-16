import { useEffect, useRef, useState } from 'react';
import { bancaName, lessonById, subjectOf } from '../content';
import type { Question } from '../content/types';
import { InkBar, Sheets } from '../components/Ink';
import { Dialog, Html, Icon, pct } from '../components/ui';
import { useClock } from '../lib/clock';
import { answer, model, PASS, qDoc } from '../lib/engine';
import { go, toast } from '../lib/router';
import { build, correct, finish, isExam, loadSession, saveSession, type Kind, type Session } from '../lib/session';
import { patch } from '../lib/store';

const L = 'ABCDEFGH';
const WHY: [string, string][] = [
  ['conteudo', 'Não sabia o conteúdo'],
  ['confusao', 'Confundi conceitos'],
  ['leitura', 'Li errado'],
  ['conta', 'Errei a conta'],
  ['chute', 'Chutei'],
];
export const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.floor(s % 60);
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(x).padStart(2, '0')}`;
};

export function Origin({ q }: { q: Question }) {
  const l = q.l ? lessonById.get(q.l) : undefined;
  return (
    <p className="dim sm">
      {q.src ? `${q.src}${q.year && !q.src.includes(String(q.year)) ? `, ${q.year}` : ''}` : `Questão própria, estilo ${bancaName(q.b)}`}
      {l && <>. {l.t}</>}
      {!l && q.s && <>. {subjectOf(q.s).t}</>}
    </p>
  );
}

export function Alternatives({ q, ord, chosen, shown, cut, onPick, onCut }: { q: Question; ord: number[]; chosen: number | null; shown: boolean; cut: number[]; onPick?: (o: number) => void; onCut?: (o: number) => void }) {
  return (
    <div className="alts" role="radiogroup" aria-label="Alternativas">
      {ord.map((o, i) => (
        <div className="alt-l" key={o}>
          <button
            className={'alt' + (shown && o === 0 ? ' certa' : '') + (shown && o === chosen && o !== 0 ? ' errada' : '') + (!shown && cut.includes(o) ? ' corte' : '')}
            role="radio"
            aria-checked={chosen === o}
            disabled={shown || !onPick}
            onClick={() => onPick?.(o)}
            style={{ color: 'inherit' }}
          >
            <span className="bolha">{L[i]}</span>
            <Html as="span" h={q.a[o]} />
          </button>
          {!shown && onCut && (
            <button className="ico" aria-label={`Eliminar alternativa ${L[i]}`} title="Eliminar" aria-pressed={cut.includes(o)} onClick={() => onCut(o)}>
              <Icon n="corta" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Sessao({ kind, arg, params }: { kind: string; arg: string; params: URLSearchParams }) {
  const [s, set] = useState<Session | null>(null);
  const [msg, setMsg] = useState('');
  const [other, setOther] = useState<Session | null>(null);
  const key = kind + '/' + arg + '?' + params.toString();
  useEffect(() => {
    const cur = loadSession();
    if (cur && (kind === 'atual' || (cur.kind === kind && cur.arg === arg && !params.has('novo')))) return set(cur);
    if (kind === 'atual') return setMsg('Nenhuma sessão em andamento.');
    if (cur && isExam(cur.kind) && cur.ans.some((a) => a !== null)) return setOther(cur);
    start();
  }, [key]);
  function start() {
    setOther(null);
    const r = build(kind as Kind, arg, params);
    if (typeof r === 'string') setMsg(r);
    else if (!r.ids.length) setMsg('Ainda não há questões para este assunto.');
    else {
      saveSession(r);
      set(r);
    }
  }
  if (other)
    return (
      <Dialog label="Simulado em andamento" onClose={() => go('/')}>
        <h2>{other.t} está em andamento</h2>
        <p>Você parou na questão {other.i + 1} de {other.ids.length}. Começar outra sessão descarta essas respostas.</p>
        <div className="row wrap">
          <button className="btn p" onClick={() => (setOther(null), set(other))}>
            Continuar o simulado
          </button>
          <button className="btn" onClick={start}>
            Descartar e começar
          </button>
        </div>
      </Dialog>
    );
  if (msg)
    return (
      <main className="main">
        <div className="vazio stack">
          <p>{msg}</p>
          <a className="btn" href="#/questoes">
            Ir para Questões
          </a>
        </div>
      </main>
    );
  return s ? <Runner key={s.id} init={s} /> : null;
}

function Runner({ init }: { init: Session }) {
  const ref = useRef(init);
  const [, tick] = useState(0);
  const [grid, setGrid] = useState(false);
  const [pad, setPad] = useState(false);
  const [done, setDone] = useState<Session | null>(null);
  const t0 = useRef(Date.now());
  const body = useRef<HTMLDivElement>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const s = ref.current;
  const exam = isExam(s.kind);
  const { qById } = model();
  const q = qById.get(s.ids[s.i])!;
  const shown = !exam && s.ok[s.i];
  const left = s.limit ? Math.max(0, s.limit - s.used) : 0;
  useClock(s.kind === 'aula' || s.kind === 'revisao' ? s.arg : undefined);

  const up = (f: (s: Session) => void) => {
    f(ref.current);
    saveSession(ref.current);
    tick((x) => x + 1);
  };
  /** soma o tempo gasto na questão aberta */
  const lap = () => {
    const now = Date.now();
    const d = Math.min(60, (now - t0.current) / 1000);
    t0.current = now;
    if (document.visibilityState !== 'visible') return;
    ref.current.sec[ref.current.i] += d;
    ref.current.used += d;
  };
  useEffect(() => {
    t0.current = Date.now();
    const i = window.setInterval(() => {
      if (ref.current.end) return;
      up(lap);
      if (ref.current.limit && ref.current.used >= ref.current.limit) close();
    }, 1000);
    return () => clearInterval(i);
  }, []);

  const move = (i: number) => {
    up((x) => {
      lap();
      x.i = Math.max(0, Math.min(x.ids.length - 1, i));
    });
    body.current?.scrollTo(0, 0);
  };
  const confirm = () => {
    if (s.ans[s.i] === null) return;
    up((x) => {
      lap();
      x.ok[x.i] = true;
    });
    answer(q.id, s.ans[s.i] === 0, s.ans[s.i]!, s.sec[s.i]);
    if (s.ans[s.i] !== 0) window.setTimeout(() => body.current?.scrollTo({ top: 1e6, behavior: 'smooth' }), 60);
  };
  function close() {
    if (ref.current.end) return;
    lap();
    const id = finish(ref.current);
    if (id) go(`/resultado/${id}`);
    else setDone({ ...ref.current });
  }
  const next = () => (s.i === s.ids.length - 1 ? (exam ? setGrid(true) : close()) : move(s.i + 1));

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea') || done) return;
      const i = L.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0 && i < q.a.length && !shown) up((x) => void (x.ans[x.i] = x.ord[x.i][i]));
      else if (e.key === 'ArrowRight' && exam) next();
      else if (e.key === 'ArrowLeft' && exam) move(s.i - 1);
      else if (e.key === 'Enter' && !exam && !(e.target as HTMLElement).closest('button, a')) shown ? next() : confirm();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  if (done) return <Fim s={done} />;
  const flag = !!qDoc(q.id).flag;
  const missing = s.ans.filter((a) => a === null).length;
  return (
    <div className={'ses' + (pad ? ' rasc' : '')}>
      <div className="ses-top">
        <button
          className="ico"
          aria-label="Sair (a sessão fica salva)"
          onClick={() => {
            saveSession(s);
            toast('Sessão salva. Continue pela tela Hoje.');
            go('/');
          }}
        >
          <Icon n="x" />
        </button>
        <span className="grow num" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <b>
            {s.i + 1} de {s.ids.length}
          </b>{' '}
          <span className="dim sm">{s.t}</span>
        </span>
        {pad && <InkBar />}
        {s.limit ? (
          <b className="num" style={{ color: left < 300 ? 'var(--carimbo)' : undefined, padding: '0 8px' }} aria-label="Tempo restante">
            {clock(left)}
          </b>
        ) : null}
        <button className="ico" aria-pressed={pad} aria-label="Rascunho para contas" title="Rascunho" onClick={() => setPad(!pad)}>
          <Icon n="caneta" />
        </button>
        <button className="ico" aria-pressed={flag} aria-label="Marcar questão" title="Marcar questão" onClick={() => (patch(`q:${q.id}`, { flag: flag ? 0 : 1 }), tick((x) => x + 1))}>
          <Icon n="marcador" />
        </button>
        <button className="ico" aria-label="Cartão-resposta" title="Cartão-resposta" onClick={() => setGrid(true)}>
          <Icon n="grade" />
        </button>
      </div>
      <div className="ses-corpo" ref={body}>
        <div className="ses-in">
          <Origin q={q} />
          <Html className="enun" h={q.q} />
          <Alternatives
            q={q}
            ord={s.ord[s.i]}
            chosen={s.ans[s.i]}
            shown={shown}
            cut={s.cut[s.i]}
            onPick={(o) => up((x) => void (x.ans[x.i] = exam && x.ans[x.i] === o ? null : o))}
            onCut={(o) =>
              up((x) => {
                x.cut[x.i] = x.cut[x.i].includes(o) ? x.cut[x.i].filter((c) => c !== o) : [...x.cut[x.i], o];
                if (x.ans[x.i] === o) x.ans[x.i] = null;
              })
            }
          />
          {shown && <Feedback q={q} right={s.ans[s.i] === 0} letter={L[s.ord[s.i].indexOf(0)]} />}
        </div>
      </div>
      {pad && (
        <div className="painel">
          <div className="rolo" ref={padRef}>
            <Sheets key={s.i} scroller={padRef} />
          </div>
        </div>
      )}
      <div className="ses-pe">
        {exam && (
          <button className="btn" disabled={s.i === 0} onClick={() => move(s.i - 1)}>
            Anterior
          </button>
        )}
        <span className="grow" />
        {exam ? (
          <button className="btn p" onClick={next}>
            {s.i === s.ids.length - 1 ? 'Conferir e entregar' : 'Próxima'}
          </button>
        ) : shown ? (
          <button className="btn p" onClick={next}>
            {s.i === s.ids.length - 1 ? 'Ver resultado' : 'Próxima questão'}
          </button>
        ) : (
          <button className="btn p" disabled={s.ans[s.i] === null} onClick={confirm}>
            Responder
          </button>
        )}
      </div>
      {grid && (
        <Dialog label="Cartão-resposta" onClose={() => setGrid(false)}>
          <h2>Cartão-resposta</h2>
          <div className="cartao">
            {s.ids.map((id, i) => (
              <button
                key={id}
                className={(!exam && s.ok[i] ? (s.ans[i] === 0 ? 'c' : 'e') : s.ans[i] !== null ? 'resp' : '') + (i === s.i ? ' aqui' : '') + (qDoc(id).flag ? ' flag' : '')}
                onClick={() => {
                  if (exam || s.ok[i] || i === s.ok.indexOf(false)) {
                    move(i);
                    setGrid(false);
                  }
                }}
              >
                {i + 1}
                {exam && s.ans[i] !== null ? <span className="sm"> {L[s.ord[i].indexOf(s.ans[i]!)]}</span> : null}
              </button>
            ))}
          </div>
          <p className="dim sm">{exam ? (missing ? `${missing} em branco.` : 'Todas respondidas.') : `${correct(s)} acertos até aqui.`} Faixa amarela: questão marcada.</p>
          <div className="row wrap">
            {exam && (
              <button className="btn p" onClick={close}>
                Entregar {missing ? `com ${missing} em branco` : 'a prova'}
              </button>
            )}
            {!exam && s.ok.some(Boolean) && (s.kind === 'treino' || s.kind === 'livre' || s.kind === 'erros') && (
              <button className="btn" onClick={() => (saveSession(null), go('/'))}>
                Encerrar o treino
              </button>
            )}
            <button className="btn" onClick={() => setGrid(false)}>
              Voltar às questões
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function Feedback({ q, right, letter }: { q: Question; right: boolean; letter: string }) {
  const [why, setWhy] = useState(qDoc(q.id).why ?? '');
  return (
    <div className="expl">
      <h3 style={{ marginBottom: 6 }}>{right ? 'Certo' : `Errado. A correta é a ${letter}`}</h3>
      {q.x ? <Html h={q.x} /> : <p>Esta prova não traz comentário. Confira na aula ligada ao assunto.</p>}
      {!right && (
        <div style={{ marginTop: 12 }}>
          <p className="sm" style={{ marginBottom: 6 }}>
            Por que você errou? Isso aparece no seu desempenho.
          </p>
          <div className="chips">
            {WHY.map(([k, t]) => (
              <button key={k} className="chip sm" aria-pressed={why === k} onClick={() => (setWhy(k), patch(`q:${q.id}`, { why: k }))}>
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
      {q.l && (
        <p style={{ marginTop: 10 }}>
          <a href={`#/aula/${q.l}`}>Abrir a aula: {lessonById.get(q.l)?.t}</a>
        </p>
      )}
    </div>
  );
}

function Fim({ s }: { s: Session }) {
  const ok = correct(s);
  const score = s.ids.length ? ok / s.ids.length : 0;
  const total = s.kind === 'revisao' && s.cards !== undefined ? 0.4 * s.cards + 0.6 * score : score;
  const pass = total >= PASS;
  const { qById, by } = model();
  const wrong = s.ids.filter((_, i) => s.ans[i] !== 0);
  const topics = [...new Set(wrong.map((id) => qById.get(id)?.l).filter((x): x is string => !!x))];
  const lesson = s.kind === 'aula' || s.kind === 'revisao' ? by.get(s.arg) : undefined;
  return (
    <main className="main" style={{ maxWidth: 760 }}>
      <div className="caixa stack">
        <div className="row">
          <span className="grande num">{pct(total)}</span>
          <span className="dim">
            {ok} de {s.ids.length} questões certas
            {s.cards !== undefined && <>, {pct(s.cards)} nos flashcards</>}
          </span>
        </div>
        {lesson && s.kind === 'aula' && (
          <p>{pass ? 'Aula carimbada. A primeira revisão é amanhã, quando a memória mais precisa.' : 'Ainda não deu 70%. A aula volta amanhã como reforço: releia os trechos abaixo e tente de novo.'}</p>
        )}
        {lesson && s.kind === 'revisao' && <p>{total < 0.5 ? 'Este assunto voltou para reforço.' : `Próxima revisão em ${lesson.due ? lesson.due.split('-').reverse().join('/') : 'breve'}.`}</p>}
        {!lesson && topics.length > 0 && (
          <div>
            <h3>Vale rever</h3>
            <ul>
              {topics.slice(0, 5).map((t) => (
                <li key={t}>
                  <a href={`#/aula/${t}`}>{by.get(t)?.l.t}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="row wrap">
          {lesson && !pass && s.kind === 'aula' ? (
            <a className="btn p" href={`#/aula/${s.arg}`}>
              Reler a aula
            </a>
          ) : (
            <a className="btn p" href="#/">
              Voltar ao guia de hoje
            </a>
          )}
          {s.kind === 'aula' && pass && (
            <a className="btn" href="#/trilha">
              Ver o carimbo na trilha
            </a>
          )}
          {(s.kind === 'treino' || s.kind === 'livre') && (
            <a className="btn" href="#/questoes">
              Outro treino
            </a>
          )}
        </div>
      </div>
      {wrong.length > 0 && (
        <section style={{ marginTop: 24 }} className="stack">
          <h2>O que você errou</h2>
          {wrong.map((id) => {
            const q = qById.get(id)!;
            return (
              <details className="disc" key={id}>
                <summary>
                  <Icon n="vai" />
                  <Html as="span" className="grow sm" h={q.q.replace(/<table[\s\S]*<\/table>/g, '').replace(/<[^>]+>/g, ' ').slice(0, 170) + '…'} />
                </summary>
                <div style={{ padding: '0 16px 16px' }}>
                  <Html className="enun" h={q.q} />
                  <Alternatives q={q} ord={s.ord[s.ids.indexOf(id)]} chosen={s.ans[s.ids.indexOf(id)]} shown cut={[]} />
                  <div className="expl">
                    <Html h={q.x ?? ''} />
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      )}
    </main>
  );
}
