import { useEffect, useRef, useState, type ReactNode } from 'react';
import { leiById, subjectOf } from '../content';
import { CATS, artOf, bare, cite, type Trecho } from '../content/leis';
import { Roseta, Vinheta } from '../components/art';
import { face } from '../components/Foco';
import { Artigo, ArtigoDialog, SemTexto } from '../components/Lei';
import { Icon, pct } from '../components/ui';
import { useClock } from '../lib/clock';
import { relative } from '../lib/dates';
import { model } from '../lib/engine';
import { exercise, hitSwap, wordsOf, type Exercise } from '../lib/exercicio';
import { answerTrecho, leiModel, leiNow, loadLei, markRead, nextPart, pageOf, pendingArts, trechoDoc, trechoOf } from '../lib/lei';
import { FORMS, sameWords, type Form, type TrechoDoc } from '../lib/letra';
import { go, toast } from '../lib/router';
import { buildLei, itemOf, leisOf, openLei, retry, saveLei, type LeiKind, type LeiSession, type Step } from '../lib/sessaolei';

export default function Letra({ kind, arg, params }: { kind: string; arg: string; params: URLSearchParams }) {
  const [s, set] = useState<LeiSession | null>(null);
  const [msg, setMsg] = useState('');
  const key = `${kind}/${arg}?${params}`;
  useEffect(() => {
    let on = true;
    const run = async () => {
      const cur = openLei();
      const same = cur && (kind === 'atual' || (cur.kind === kind && cur.arg === arg && cur.q === params.toString() && !params.has('novo')));
      const x = same ? cur : kind === 'atual' ? 'Nenhum treino de lei em andamento.' : await buildLei(kind as LeiKind, arg, params);
      if (typeof x === 'string') return on && setMsg(x);
      await Promise.all(leisOf(x).map(loadLei));
      // o texto pode ter mudado desde que a sessão foi guardada: passo sem trecho sai
      x.steps = x.steps.filter((y, i) => i < x.i || (y.k === 'x' ? !!trechoOf(y.id) : y.k === 'ler' ? !!leiNow(y.lei)?.arts.get(y.a) : !!itemOf(y)));
      if (!on) return;
      if (!x.steps.length) return setMsg('Não há o que treinar neste recorte.');
      saveLei(x);
      set(x);
    };
    run().catch(() => on && setMsg('erro'));
    return () => {
      on = false;
    };
  }, [key]);
  if (msg)
    return (
      <main className="main">
        {msg === 'erro' ? (
          <SemTexto t="erro" />
        ) : (
          <div className="vazio stack">
            <p>{msg}</p>
            <a className="btn" href="#/lei">
              Ir para Lei seca
            </a>
          </div>
        )}
      </main>
    );
  return s ? <Runner key={s.id} init={s} /> : <main className="main"><SemTexto t={null} /></main>;
}

function Runner({ init }: { init: LeiSession }) {
  const ref = useRef(init);
  const [, tick] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const s = ref.current;
  const step = s.steps[s.i] as Step | undefined;
  const subj = () => {
    const x = ref.current.steps[Math.min(ref.current.i, ref.current.steps.length - 1)];
    return ref.current.s ?? leiById.get(x.k === 'ler' ? x.lei : (x.k === 'x' ? x.id : x.ids[0]).split(':')[0])?.s;
  };
  useClock('l', () => ({ s: subj() }));
  const next = () => {
    s.i++;
    s.at = Date.now();
    if (s.i >= s.steps.length) s.end = Date.now();
    saveLei(s.end ? null : s);
    tick((x) => x + 1);
    body.current?.scrollTo(0, 0);
  };
  const reply = (r: { id: string; ok: boolean; f: Form }, again?: boolean) => {
    s.done.push({ ...r, ...(again ? { again: true } : {}) });
    if (step?.k === 'x' && !r.ok) retry(s, step);
    s.at = Date.now();
    saveLei(s);
  };
  /** corrige a última resposta ("foi no chute", "conte como certa") */
  const amend = (id: string, ok: boolean) => {
    const last = s.done.findLast((x) => x.id === id);
    if (last) last.ok = ok;
    if (ok) {
      // a repetição marcada para daqui a pouco deixa de fazer sentido
      const i = s.steps.findIndex((x, k) => k > s.i && x.k === 'x' && x.id === id && x.again);
      if (i > 0) s.steps.splice(i, 1);
    }
    saveLei(s);
  };
  if (!step) return <Fim s={s} />;
  const tests = s.steps.filter((x) => x.k !== 'ler').length;
  const at = s.steps.slice(0, s.i).filter((x) => x.k !== 'ler').length;
  const props = { s, next, reply, amend, body };
  return (
    <div className="ses da-lei">
      <div className="ses-top">
        <button
          className="ico"
          aria-label="Sair (o treino fica salvo)"
          onClick={() => {
            toast('Treino salvo. Continue pela Lei seca.');
            go('/lei');
          }}
        >
          <Icon n="x" />
        </button>
        <div className={'segs' + (s.steps.length > 45 ? ' muitas' : '')} role="progressbar" aria-label="Andamento" aria-valuemin={0} aria-valuemax={tests} aria-valuenow={at}>
          {s.steps.map((x, i) => {
            const r = x.k === 'ler' ? null : s.done[s.steps.slice(0, i).filter((y) => y.k !== 'ler').length];
            return <i key={i} className={(x.k === 'ler' ? 'le ' + (i < s.i ? 'dada' : '') : r ? (r.ok ? 'c' : 'e') : '') + (i === s.i ? ' vez' : '')} />;
          })}
        </div>
      </div>
      {step.k === 'ler' ? <Ler key={s.i} step={step} {...props} /> : step.k === 'x' ? <Um key={s.i} step={step} {...props} /> : <Prova key={s.i} step={step} {...props} />}
    </div>
  );
}
interface P {
  s: LeiSession;
  next: () => void;
  reply: (r: { id: string; ok: boolean; f: Form }, again?: boolean) => void;
  amend: (id: string, ok: boolean) => void;
  body: React.RefObject<HTMLDivElement | null>;
}
const Frame = ({ body, children, foot, tone }: { body: P['body']; children: ReactNode; foot: ReactNode; tone?: string }) => (
  <>
    <div className="ses-corpo" ref={body}>
      <div className="ses-in">{children}</div>
    </div>
    <div className={'ses-pe' + (tone ? ' ' + tone : '')}>{foot}</div>
  </>
);

// ---------- ler ----------
function Ler({ step, s, next, body }: P & { step: Extract<Step, { k: 'ler' }> }) {
  const l = leiById.get(step.lei)!;
  const art = leiNow(step.lei)!.arts.get(step.a)!;
  const f = leiModel().lessons.get(s.arg)?.faixas.find((x) => x.lei === step.lei && x.arts.includes(step.a));
  const only = f?.only?.filter((p) => artOf(p) === step.a);
  const follow = s.steps.slice(s.i + 1).findIndex((x) => x.k === 'ler');
  const n = (follow < 0 ? s.steps.length - s.i - 1 : follow) || 0;
  const done = () => {
    markRead(step.lei, [step.a]);
    next();
  };
  useEnter(done);
  return (
    <Frame
      body={body}
      foot={
        <button className="btn p largo-b" onClick={done}>
          {n ? 'Li. Testar sem olhar' : 'Li. Continuar'}
        </button>
      }
    >
      <p className="onde">
        <b>
          {l.curto}, {cite(step.a)}
        </b>
        <span className="dim">{pageOf(step.lei, step.a)?.[1]}</span>
      </p>
      <div className="lei-t folga">
        <Artigo lei={step.lei} art={art} mode={{ marks: true, cover: false }} short only={only} />
      </div>
      <p className="dim sm" style={{ marginTop: 12 }}>
        As palavras marcadas são as que a banca troca. Toque em uma para ver a troca.
      </p>
    </Frame>
  );
}
function useEnter(f: () => void, on = true) {
  const r = useRef(f);
  r.current = f;
  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || (e.target as HTMLElement).closest('button, a, input, summary')) return;
      e.preventDefault();
      r.current();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [on]);
}

// ---------- um trecho ----------
const ASK: Record<Form, string> = {
  0: 'Como está na lei?',
  1: 'Há uma troca neste texto? Toque na palavra errada.',
  2: 'Escreva como está na lei.',
  3: '',
};
function Um({ step, next, reply, amend, body }: P & { step: Extract<Step, { k: 'x' }> }) {
  const t = trechoOf(step.id)!;
  const [ex] = useState(() => exercise(t, leiNow(t.lei)!.disp, step.f, step.s));
  const [from] = useState<TrechoDoc | undefined>(() => trechoDoc(t.id));
  const [t0] = useState(Date.now);
  const [pick, setPick] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [res, setRes] = useState<{ ok: boolean; near?: boolean; gave?: string; sure?: boolean; sec: number } | null>(null);
  const [see, setSee] = useState(false);
  const done = (ok: boolean, extra: { near?: boolean; gave?: string } = {}) => {
    if (res) return;
    const sec = (Date.now() - t0) / 1000;
    answerTrecho(t.id, from, ok, step.f, sec);
    reply({ id: t.id, ok, f: step.f }, !!step.again);
    setRes({ ok, ...extra, sec });
    window.setTimeout(() => body.current?.scrollTo({ top: 1e6, behavior: 'smooth' }), 80);
  };
  useEnter(next, !!res);
  useEffect(() => {
    if (!ex) next();
  }, []);
  useEffect(() => {
    if (step.f !== 0 || res || !ex) return;
    const k = (e: KeyboardEvent) => {
      const o = ex.opts[Number(e.key) - 1];
      if (o) done(o === t.w, { gave: o });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (!ex) return null;
  const l = leiById.get(t.lei)!;
  const tap = wordsOf(ex.shown);
  const check = () => {
    const r = sameWords(typed, t);
    done(r > 0, { near: r === 1, gave: typed.trim() });
  };
  const guess = () => {
    answerTrecho(t.id, from, true, step.f, res!.sec, 0, true);
    setRes({ ...res!, sure: false });
    toast('Anotado: o trecho volta amanhã.');
  };
  const accept = () => {
    answerTrecho(t.id, from, true, step.f, res!.sec, 1, false);
    amend(t.id, true);
    setRes({ ...res!, ok: true, near: true });
  };
  return (
    <Frame
      body={body}
      tone={res ? (res.ok ? 'c' : 'e') : undefined}
      foot={
        res ? (
          <div className="veredito">
            <span className="sinal">
              <Icon n={res.ok ? 'ok' : 'x'} />
            </span>
            <span className="grow" role="status">
              <b>{res.ok ? (res.near ? 'Certo, com outra grafia' : 'Certo!') : step.f === 1 && !ex.swap ? 'O texto estava igual à lei' : 'Não é assim na lei'}</b>
              <span className="sm">{res.ok ? (res.sure === false ? 'Contado como sorte: volta amanhã.' : back(t.id)) : step.again ? 'Volta amanhã, para você confirmar.' : 'Volta daqui a pouco, de outro jeito, e de novo amanhã.'}</span>
            </span>
            {res.ok && step.f < 2 && res.sure === undefined && !step.again && (
              <button className="btn" onClick={guess}>
                Foi no chute
              </button>
            )}
            {!res.ok && step.f === 2 && !!res.gave && (
              <button className="btn" onClick={accept}>
                Contar como certa
              </button>
            )}
            <button className="btn p" onClick={next} autoFocus>
              Próxima
            </button>
          </div>
        ) : step.f === 1 ? (
          <div className="dupla">
            <button className="btn" onClick={() => done(!ex.swap, { gave: '' })}>
              Está igual à lei
            </button>
            <button className="btn p" disabled={pick === null} onClick={() => done(hitSwap(ex, tap[pick!][1], tap[pick!][2]), { gave: tap[pick!][0] })}>
              {pick === null ? 'Toque na troca' : `A troca é “${tap[pick][0].replace(/[.,;:]$/, '')}”`}
            </button>
          </div>
        ) : step.f === 2 ? (
          <div className="dupla">
            <button className="btn" onClick={() => done(false)}>
              Não lembro
            </button>
            <button className="btn p" disabled={!typed.trim()} onClick={check}>
              Conferir
            </button>
          </div>
        ) : (
          <span className="dim">Toque na resposta.</span>
        )
      }
    >
      <p className="onde">
        <b>{FORMS[step.f]}</b>
        <span className="dim">
          {l.curto}, {cite(t.p)}
        </span>
      </p>
      {!res && <p className="pede">{ASK[step.f]}</p>}
      <div className="lei-t folga">
        {ex.lead.map((x) => (
          <p key={x.p} className="lead">
            <span className="rotulo">{x.m}</span> {x.t}
          </p>
        ))}
        <p className={'alvo' + (step.f === 1 && !res ? ' toca' : '')}>
          {ex.cutL && '[…] '}
          {res ? (
            <Corrigido ex={ex} gave={res.ok ? undefined : step.f === 0 || step.f === 2 ? res.gave : undefined} />
          ) : step.f === 1 ? (
            tap.map(([w, a, b], i) => (
              <span key={a}>
                <button className={'pal' + (pick === i ? ' sel' : '')} aria-pressed={pick === i} onClick={() => setPick(pick === i ? null : i)}>
                  {w}
                </button>
                {ex.shown.slice(b, tap[i + 1]?.[1] ?? b)}
              </span>
            ))
          ) : (
            <>
              {ex.text.slice(0, ex.at)}
              <span className="lacuna">{step.f === 2 ? typed || dots(t) : '          '}</span>
              {ex.text.slice(ex.at + t.w.length)}
            </>
          )}
          {ex.cutR && ' […]'}
        </p>
      </div>
      {!res && step.f === 0 && (
        <div className={'opcoes' + (ex.opts.some((o) => o.length > 40) ? ' longas' : ex.opts.length === 3 && ex.opts.every((o) => o.length < 24) ? ' tres' : '')}>
          {ex.opts.map((o, i) => (
            <button key={o} className="opcao" onClick={() => done(o === t.w, { gave: o })}>
              <span className="bolha">{i + 1}</span>
              {bare(o)}
            </button>
          ))}
        </div>
      )}
      {!res && step.f === 2 && (
        <form
          className="escreve"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) check();
          }}
        >
          <input type="text" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Palavra da lei" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Escreva com a caneta ou o teclado" />
          <span className="dim sm">{hint(t)} Acento e maiúscula não contam; número pode ser em algarismo.</span>
        </form>
      )}
      {res && (
        <div className={`nota-t c-${t.c}`}>
          <b>{CATS[t.c]}</b>
          {t.n ? <p>{t.n}</p> : null}
          <p className="dim">
            Trocas comuns: {t.x.map(bare).join('; ')}.{' '}
            <button className="liga" onClick={() => setSee(true)}>
              Ver o artigo inteiro
            </button>
          </p>
        </div>
      )}
      {see && <ArtigoDialog lei={t.lei} a={artOf(t.p)} p={t.p} onClose={() => setSee(false)} />}
    </Frame>
  );
}
const back = (id: string) => {
  const d = trechoDoc(id)?.due;
  return d ? `Volta ${relative(d)}.` : '';
};
const dots = (t: Trecho) => t.w.split(/\s+/).map((w) => '·'.repeat(Math.min(9, w.length))).join(' ');
const hint = (t: Trecho) => {
  const n = t.w.replace(/\s*\([^)]*\)/g, '').split(/\s+/).length;
  return n === 1 ? 'Uma palavra.' : `${n} palavras.`;
};
/** A frase como está na lei, com a palavra errada riscada e a certa no lugar. */
function Corrigido({ ex, gave }: { ex: Exercise; gave?: string }) {
  const bad = ex.wrong ?? gave;
  return (
    <>
      {ex.text.slice(0, ex.at)}
      {bad && bad !== ex.t.w && <s className="errada">{bad}</s>}
      {bad && ' '}
      <mark className={`mt c-${ex.t.c} certa`}>{ex.t.w}</mark>
      {ex.text.slice(ex.at + ex.t.w.length)}
    </>
  );
}

// ---------- estilo prova ----------
const L = 'ABCDE';
function Prova({ step, next, reply, body }: P & { step: Extract<Step, { k: 'q' }> }) {
  const [it] = useState(() => itemOf(step)!);
  const [t0] = useState(Date.now);
  const [pick, setPick] = useState<number | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [see, setSee] = useState<string | null>(null);
  const laws = [...new Set(it.alts.map((a) => a.id.split(':')[0]))];
  const where = laws.length === 1 ? leiById.get(laws[0])!.de : 'da legislação indicada';
  const answer = () => {
    if (pick === null || ok !== null) return;
    const right = pick === it.right;
    const sec = (Date.now() - t0) / 1000;
    // conta para o que a resposta provou: reconhecer o texto certo ou deixar passar a troca
    const save = (i: number, y: boolean) => answerTrecho(it.alts[i].id, trechoDoc(it.alts[i].id), y, 3, sec / 5);
    if (right) save(it.right, true);
    else {
      save(pick, false);
      if (it.neg) save(it.right, false);
    }
    reply({ id: it.alts[right ? it.right : it.neg ? it.right : pick].id, ok: right, f: 3 });
    setOk(right);
  };
  useEnter(ok === null ? answer : next, pick !== null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const i = L.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0 && ok === null) setPick(i);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ok]);
  return (
    <Frame
      body={body}
      tone={ok === null ? undefined : ok ? 'c' : 'e'}
      foot={
        ok === null ? (
          <button className="btn p largo-b" disabled={pick === null} onClick={answer}>
            Responder
          </button>
        ) : (
          <div className="veredito">
            <span className="sinal">
              <Icon n={ok ? 'ok' : 'x'} />
            </span>
            <span className="grow" role="status">
              <b>{ok ? 'Certo!' : `A resposta é a ${L[it.right]}`}</b>
              <span className="sm">{it.neg ? 'As outras quatro estão iguais à lei.' : 'As outras quatro tinham uma troca: veja qual.'}</span>
            </span>
            <button className="btn p" onClick={next} autoFocus>
              Próxima
            </button>
          </div>
        )
      }
    >
      <p className="onde">
        <b>Estilo prova</b>
        <span className="dim">{[...new Set(it.alts.map((a) => leiById.get(a.id.split(':')[0])!.nome))].join(', ')}</span>
      </p>
      <div className="enun">
        <p>
          De acordo com o texto {where}, assinale a alternativa <b>{it.neg ? 'incorreta' : 'correta'}</b>.
        </p>
      </div>
      <div className="alts" role="radiogroup" aria-label="Alternativas">
        {it.alts.map((a, i) => {
          const t = trechoOf(a.id)!;
          const open = ok !== null;
          return (
            <div key={a.id}>
              <button className={'alt' + (open && i === it.right ? ' certa' : '') + (open && i === pick && !ok ? ' errada' : '')} role="radio" aria-checked={pick === i} disabled={open} onClick={() => setPick(i)} style={{ color: 'inherit', width: '100%' }}>
                <span className="bolha">{open && i === it.right ? <Icon n="ok" /> : L[i]}</span>
                <span>
                  {open && a.wrong ? (
                    <>
                      {a.s.slice(0, a.at)}
                      <s className="errada">{a.wrong}</s> <mark className={`mt c-${t.c} certa`}>{a.right}</mark>
                      {a.s.slice(a.at! + a.wrong.length)}
                    </>
                  ) : (
                    a.s
                  )}
                </span>
              </button>
              {open && (
                <p className="fonte-alt sm">
                  <button className="liga" onClick={() => setSee(a.id)}>
                    {leiById.get(t.lei)!.curto}, {cite(t.p)}
                  </button>
                  {a.wrong && t.n ? `. ${t.n}` : ''}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {see && <ArtigoDialog lei={see.split(':')[0]} a={artOf(trechoOf(see)!.p)} p={trechoOf(see)!.p} onClose={() => setSee(null)} />}
    </Frame>
  );
}

// ---------- fim ----------
function Fim({ s }: { s: LeiSession }) {
  const first = s.done.filter((r) => !r.again);
  const ok = first.filter((r) => r.ok).length;
  const v = first.length ? ok / first.length : 1;
  const bad = [...new Set(first.filter((r) => !r.ok).map((r) => r.id))];
  const m = model();
  const lm = leiModel(m);
  const x = s.kind === 'aula' ? lm.lessons.get(s.arg) : undefined;
  const left = x ? pendingArts(x).length : 0;
  const subj = s.s ?? undefined;
  const [see, setSee] = useState<string | null>(null);
  return (
    <main className="main estreita">
      <section className={'placar bloco-cor ' + (subj ? subjectOf(subj).ink : face(m.exams[0].id)[1])} style={{ marginBottom: 16 }}>
        <Roseta />
        <div>
          <p className="grande num">{first.length ? pct(v) : 'Lido'}</p>
          <h1 style={{ margin: '8px 0 4px', fontSize: '1.4rem' }}>{s.t}</h1>
          <p>
            {first.length ? `${ok} de ${first.length} ${first.length === 1 ? 'trecho certo' : 'trechos certos'} de primeira` : s.sub}
          </p>
        </div>
        <Vinheta s={subj ?? face(m.exams[0].id)[0]} />
      </section>
      <div className="caixa stack">
        <p>
          {bad.length
            ? `${bad.length === 1 ? 'O trecho errado volta' : 'Os trechos errados voltam'} amanhã. Os certos voltam em dias espaçados, e cada vez com menos ajuda: escolher, achar a troca e, por fim, escrever de memória.`
            : 'Tudo certo de primeira. Os trechos voltam em dias espaçados: só ficam firmes depois de acertos em três dias diferentes.'}
        </p>
        {x && <p>{left ? `Faltam ${left} ${left === 1 ? 'artigo' : 'artigos'} desta aula${nextPart(x).min ? `, uns ${nextPart(x).min} minutos` : ''}.` : 'Você leu todos os artigos cobrados nesta aula.'}</p>}
        <div className="row wrap">
          {x && left > 0 ? (
            <a className="btn p" href={`#/letra/aula/${s.arg}?novo=${Date.now().toString(36)}`}>
              Ler a próxima parte
            </a>
          ) : (
            <a className="btn p" href="#/">
              Voltar ao Painel
            </a>
          )}
          {x && !left && (
            <a className="btn" href={`#/sessao/treino/aula.${s.arg}?n=10&l=${s.arg}`}>
              Questões do assunto
            </a>
          )}
          {s.kind !== 'aula' && (
            <a className="btn" href="#/lei">
              Lei seca
            </a>
          )}
        </div>
      </div>
      {bad.length > 0 && (
        <section style={{ marginTop: 24 }} className="stack">
          <h2>O que você errou</h2>
          <div className="form">
            {bad.map((id) => {
              const t = trechoOf(id);
              const d = t && leiNow(t.lei)?.disp.get(t.p);
              if (!t || !d) return null;
              const i = d[1].indexOf(t.w);
              return (
                <button className="ln" key={id} onClick={() => setSee(id)}>
                  <span className="grow">
                    <b>
                      {leiById.get(t.lei)!.curto}, {cite(t.p)}
                    </b>
                    <span className="sm lei-l">
                      {i > 90 && '…'}
                      {d[1].slice(Math.max(0, i - 90), i)}
                      <mark className={`mt c-${t.c}`}>{t.w}</mark>
                      {d[1].slice(i + t.w.length, i + t.w.length + 90)}
                      {d[1].length > i + t.w.length + 90 && '…'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {see && <ArtigoDialog lei={see.split(':')[0]} a={artOf(trechoOf(see)!.p)} p={trechoOf(see)!.p} onClose={() => setSee(null)} />}
    </main>
  );
}
