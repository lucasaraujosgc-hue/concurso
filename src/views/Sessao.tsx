import { useEffect, useRef, useState } from 'react';
import { ORIGENS, SITUACAO, bancaName, lessonById, subjectOf } from '../content';
import type { Question } from '../content/types';
import { InkBar, Sheets } from '../components/Ink';
import { Dialog, Html, Icon, pct } from '../components/ui';
import { gist } from '../lib/bank';
import { useClock } from '../lib/clock';
import { relative } from '../lib/dates';
import { answer, model, PASS, qDoc, report, subjOf, type Conf } from '../lib/engine';
import { calibration } from '../lib/report';
import { go, toast } from '../lib/router';
import { build, correct, finish, isExam, loadSession, saveSession, solid, withCards, type Kind, type Session } from '../lib/session';
import { patch } from '../lib/store';

const L = 'ABCDEFGH';
export const WHY: [string, string][] = [
  ['conteudo', 'Não sabia o conteúdo'],
  ['confusao', 'Confundi conceitos'],
  ['leitura', 'Li errado'],
  ['conta', 'Errei a conta'],
  ['chute', 'Chutei'],
];
export const CONF: [Conf, string][] = [
  [0, 'Chute'],
  [1, 'Dúvida'],
  [2, 'Certeza'],
];
export const BAD: Record<string, string> = { gabarito: 'Gabarito errado', velha: 'Desatualizada', texto: 'Texto incompleto', repetida: 'Repetida' };
export const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.floor(s % 60);
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(x).padStart(2, '0')}`;
};

export function Origin({ q }: { q: Question }) {
  const l = q.l ? lessonById.get(q.l) : undefined;
  const real = q.src ? [q.o === 'oab' ? '' : bancaName(q.b), q.src, q.year && !q.src.includes(String(q.year)) ? String(q.year) : ''].filter(Boolean).join(', ') : `Questão autoral, no estilo ${bancaName(q.b)}`;
  return (
    <p className="dim sm origem">
      {(q.o === 'fiscal' || q.o === 'concurso') && <span className="tag">{ORIGENS[q.o].replace('Outros concursos', 'Outro concurso')}</span>}
      {q.v === 'pendente' && <span className="tag alerta">{SITUACAO.pendente}</span>}
      {real}
      {l ? <>. {l.t}</> : q.s ? <>. {subjectOf(q.s).t}</> : null}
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
  useClock(exam ? 'p' : s.kind === 'revisao' ? 'r' : 't', () => ({ lesson: s.kind === 'aula' || s.kind === 'revisao' ? s.arg : undefined, s: subjOf(qById.get(ref.current.ids[ref.current.i])) }));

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
      x.at = Date.now();
      x.i = Math.max(0, Math.min(x.ids.length - 1, i));
    });
    body.current?.scrollTo(0, 0);
  };
  const confirm = (c: Conf) => {
    if (s.ans[s.i] === null) return;
    up((x) => {
      lap();
      x.at = Date.now();
      x.conf[x.i] = c;
      x.ok[x.i] = true;
    });
    answer(q.id, s.ans[s.i] === 0, s.ans[s.i]!, s.sec[s.i], c);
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
      else if (!exam && !shown && /^[123]$/.test(e.key)) confirm((Number(e.key) - 1) as Conf);
      else if (e.key === 'Enter' && !exam && !(e.target as HTMLElement).closest('button, a')) shown ? next() : confirm(2);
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
            toast('Sessão salva. Continue pelo Painel.');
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
          {exam && s.ans[s.i] !== null && (
            <div className="confia">
              <span className="sm dim">Confiança, se quiser marcar:</span>
              {CONF.map(([k, t]) => (
                <button key={k} className="chip sm" aria-pressed={s.conf[s.i] === k} onClick={() => up((x) => void (x.conf[x.i] = x.conf[x.i] === k ? null : k))}>
                  {t}
                </button>
              ))}
            </div>
          )}
          {shown && <Feedback key={q.id} q={q} right={s.ans[s.i] === 0} c={s.conf[s.i]} letter={L[s.ord[s.i].indexOf(0)]} />}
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
        {(exam || shown) && <span className="grow" />}
        {exam ? (
          <button className="btn p" onClick={next}>
            {s.i === s.ids.length - 1 ? 'Conferir e entregar' : 'Próxima'}
          </button>
        ) : shown ? (
          <button className="btn p" onClick={next}>
            {s.i === s.ids.length - 1 ? 'Ver resultado' : 'Próxima questão'}
          </button>
        ) : (
          <div className="responder" role="group" aria-label="Responder com que confiança">
            <span className="sm dim">Responder com</span>
            {CONF.map(([k, t]) => (
              <button key={k} className={'btn' + (k === 2 ? ' p' : '')} disabled={s.ans[s.i] === null} onClick={() => confirm(k)}>
                {t}
              </button>
            ))}
          </div>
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

/** Motivo do erro: alimenta os padrões de erro e as recomendações. */
export function Reason({ id }: { id: string }) {
  const [why, setWhy] = useState(qDoc(id).why ?? '');
  return (
    <div className="stack">
      <p className="sm">Por que você errou? É isso que define o que fazer depois.</p>
      <div className="chips">
        {WHY.map(([k, t]) => (
          <button key={k} className="chip sm" aria-pressed={why === k} onClick={() => (setWhy(k), patch(`q:${id}`, { why: k }))}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
/** Questão com defeito sai do treino e das contas de domínio até você resolver. */
export function Problem({ id }: { id: string }) {
  const [bad, setBad] = useState(qDoc(id).bad ?? '');
  return (
    <details className="problema sm">
      <summary>{bad ? `Fora do banco: ${BAD[bad] ?? bad}` : 'Questão com problema?'}</summary>
      <div className="chips">
        {Object.entries(BAD).map(([k, t]) => (
          <button
            key={k}
            className="chip sm"
            aria-pressed={bad === k}
            onClick={() => {
              const v = bad === k ? '' : k;
              setBad(v);
              report(id, v);
              toast(v ? 'A questão saiu do banco. Você pode rever em Banco de questões.' : 'A questão voltou ao banco.');
            }}
          >
            {t}
          </button>
        ))}
      </div>
    </details>
  );
}

export function Feedback({ q, right, c, letter }: { q: Question; right: boolean; c: Conf | null; letter: string }) {
  const d = qDoc(q.id);
  const times = d.n ?? d.h?.length ?? 1;
  const note = right
    ? c === 0
      ? 'Acerto no chute quase não conta como domínio: a questão volta daqui a alguns dias para confirmar.'
      : ''
    : c === 2
      ? 'Você tinha certeza. É o erro que mais vale corrigir: leia com calma o porquê.'
      : '';
  return (
    <div className="expl">
      <h3 style={{ marginBottom: 6 }}>
        {right ? 'Certo' : `Errado. A correta é a ${letter}`}
        <span className="dim sm vez">{times === 1 ? 'Inédita' : `${times}ª vez que você responde`}</span>
      </h3>
      {note && <p className="conf-n">{note}</p>}
      {q.x ? <Html h={q.x} /> : <p>Esta prova não traz comentário. Confira na aula ligada ao assunto.</p>}
      {!right && (
        <div style={{ marginTop: 12 }}>
          <Reason id={q.id} />
        </div>
      )}
      {q.l && (
        <p style={{ marginTop: 10 }}>
          <a href={`#/aula/${q.l}`}>Abrir a aula: {lessonById.get(q.l)?.t}</a>
        </p>
      )}
      <Problem id={q.id} />
    </div>
  );
}

/** Confiança × resultado: mostra o que é conhecimento, o que é sorte e o que é engano. */
export function ConfTable({ hits }: { hits: { ok: 0 | 1 | boolean; c?: Conf | null }[] }) {
  const { n, t } = calibration(hits);
  if (!n) return null;
  const todo = ['Acerto foi sorte: trate como erro.', 'Falta firmeza: rever antes de avançar.', 'Acerto é domínio. Erro é engano: corrija primeiro.'];
  return (
    <table className="lista-d sm matriz">
      <thead>
        <tr>
          <th>Você marcou</th>
          <th className="n">Acertos</th>
          <th className="n">Erros</th>
          <th>Como ler</th>
        </tr>
      </thead>
      <tbody>
        {[2, 1, 0].map((k) => (
          <tr key={k}>
            <td>{CONF[k][1]}</td>
            <td className="n">{t[k].ok}</td>
            <td className="n">{t[k].no}</td>
            <td className="dim">{todo[k]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Fim({ s }: { s: Session }) {
  const ok = correct(s);
  const score = s.ids.length ? ok / s.ids.length : 0;
  const g = withCards(s, solid(s));
  const total = withCards(s, score);
  const pass = g >= PASS;
  const { qById, by } = model();
  const wrong = s.ids.filter((_, i) => s.ans[i] !== 0);
  const luck = s.ids.filter((_, i) => s.ans[i] === 0 && s.conf[i] === 0).length;
  const sure = s.ids.filter((_, i) => s.ans[i] !== 0 && s.conf[i] === 2).length;
  const topics = [...new Set(wrong.map((id) => qById.get(id)?.l).filter((x): x is string => !!x))];
  const lesson = s.kind === 'aula' || s.kind === 'revisao' ? by.get(s.arg) : undefined;
  const when = lesson?.due ? relative(lesson.due) : 'em breve';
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
        {total - g >= 0.03 && (
          <p>
            {luck === 1 ? 'Um acerto foi no chute. ' : luck ? `${luck} acertos foram no chute. ` : ''}Contado o que foi no chute ou na dúvida, o aproveitamento firme é de {pct(g)}.
          </p>
        )}
        {sure > 0 && <p>{sure === 1 ? 'Um erro foi marcado com certeza' : `${sure} erros foram marcados com certeza`}: comece a correção por {sure === 1 ? 'ele' : 'eles'}.</p>}
        {lesson && s.kind === 'aula' && (
          <p>
            {pass
              ? `Aula carimbada. A primeira revisão é ${when}, quando a memória mais precisa.`
              : score >= PASS
                ? `Você passou de 70%, mas parte foi no chute ou na dúvida. A aula volta ${when} como reforço, para confirmar.`
                : `Ainda não deu 70%. A aula volta ${when} como reforço: releia os trechos abaixo e tente de novo.`}
          </p>
        )}
        {lesson && s.kind === 'revisao' && <p>{g < 0.5 ? 'Este assunto voltou para reforço.' : `Próxima revisão ${when}${lesson.due ? `, em ${lesson.due.split('-').reverse().join('/')}` : ''}.`}</p>}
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
              Voltar ao Painel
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
                  <span className="grow sm">{gist(q.q, 170)}</span>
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
