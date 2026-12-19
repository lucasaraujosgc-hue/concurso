// Treino de discursiva: escolher a proposta, escrever à mão (ou digitar) na folha de 30 linhas, no tempo da prova,
// e corrigir pelo espelho, item a item, com a resposta-modelo e os artigos citados ao lado.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { InkBar, InkPage, Sheets } from '../components/Ink';
import { Citados } from '../components/Lei';
import { Bar, Cab, Card, Dialog, Html, Icon, useMedia } from '../components/ui';
import { DISCURSIVAS, discById, lessonById, subjectOf } from '../content';
import { PONTOS } from '../content/discursiva';
import type { Discursiva } from '../content/types';
import { useClock } from '../lib/clock';
import { br, iso } from '../lib/dates';
import * as D from '../lib/discursiva';
import { go, toast } from '../lib/router';
import { useVersion } from '../lib/store';

const fmt = D.fmt;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LINHAS = Array.from({ length: D.MAX_LINHAS }, (_, i) => i + 1);
/**
 * Largura da folha. A linha útil (largura menos a margem dos números) é uns 20 vezes a altura da linha, como na folha
 * de papel (uns 17 cm por 0,8 cm): assim cabe na linha mais ou menos o mesmo tanto de letra que na prova.
 */
const FOLHA_LW = 900;
const NIVEIS: [string, string][] = [
  ['Faltou', 'f'],
  ['Parcial', 'p'],
  ['Completo', 'c'],
];
const EXPO: [string, string][] = [
  ['Fraca', 'Tópicos soltos, texto confuso ou fora do que se perguntou'],
  ['Regular', 'Respondeu tudo, mas com repetição, divagação ou trechos copiados do enunciado'],
  ['Boa', 'Texto corrido, na ordem dos quesitos, direto e com conclusão'],
];
const LINE_MSG: Record<D.LineState, string> = {
  vazia: 'Folha em branco',
  curta: `Abaixo de ${D.MIN_LINHAS} linhas`,
  ok: `Entre ${D.MIN_LINHAS} e ${D.MAX_LINHAS} linhas`,
  longa: `Passou de ${D.MAX_LINHAS} linhas`,
};

// ---------- lista ----------
export default function Discursivas() {
  useVersion();
  const sum = D.summary();
  const media = sum.every((x) => x.media !== null) ? sum.reduce((a, x) => a + x.media!, 0) : null;
  const abertas = D.attempts().filter(([, d]) => d.st !== 'feita');
  return (
    <main className="main">
      <Cab t="Discursiva">Duas questões de 30 pontos, uma de Direito Tributário e uma de Legislação Aduaneira, de 20 a 30 linhas, escritas à mão. Escreva no tempo da prova e corrija pelo espelho.</Cab>
      <div className="dois solto">
        <Card t="Como a banca corrige">
          <ul className="disc-regras">
            <li>
              <b>Vale:</b> acerto das respostas, grau de conhecimento do tema, fluência e coerência da exposição.
            </li>
            <li>
              <b>Perde nota:</b> abordagem tangencial, parcial ou diluída em divagações, e cópia de trechos da prova.
            </li>
            <li>
              <b>Zera a questão:</b> resposta em branco, letra ilegível ou escrita fora das regras (só caneta azul ou preta, de corpo transparente).
            </li>
            <li>
              <b>Elimina:</b> assinar, rubricar ou marcar a folha definitiva, e somar menos de 30 dos 60 pontos.
            </li>
          </ul>
          <p className="sm dim">Edital nº 1/2026, itens 9.7.1 a 9.7.11. Só a folha definitiva conta; o rascunho não vale.</p>
        </Card>
        <Card t="Seu desempenho">
          {sum.map((x) => (
            <div key={x.s} className="stack" style={{ gap: 4 }}>
              <span className="row sm">
                <span className="grow">{subjectOf(x.s).t}</span>
                <span className="dim num">
                  {x.feitas} de {x.total} propostas
                </span>
                <b className="num">{x.media === null ? 'sem nota' : `${fmt(x.media)} de ${PONTOS}`}</b>
              </span>
              <Bar v={(x.media ?? 0) / PONTOS} min={0.5} tone={x.media === null ? 'neutro' : x.media >= 21 ? 'dominado' : x.media >= 15 ? 'consolidar' : 'reforcar'} label={x.media === null ? 'sem nota' : `${fmt(x.media)} de ${PONTOS}`} />
            </div>
          ))}
          <p className="sm dim">
            {media === null
              ? 'Média das três últimas notas de cada disciplina. A linha marca a metade: abaixo de 30 no total, o candidato é eliminado.'
              : `Somando as médias, você faria ${fmt(media)} de 60. ${media >= 30 ? 'Acima do mínimo de 30.' : 'Abaixo do mínimo de 30: é eliminatório.'}`}
          </p>
        </Card>
      </div>
      {abertas.length > 0 && (
        <section className="bloco espaco">
          <h2>Em andamento</h2>
          <div className="form">
            {abertas.map(([id, d]) => {
              const p = discById.get(d.p)!;
              return (
                <a key={id} className="ln" href={`#/discursiva/${p.id}/${id}`}>
                  <span className="grow">
                    <b>{p.t}</b>
                    <span className="dim sm">
                      {subjectOf(p.s).t}, {d.st === 'escrevendo' ? `começada em ${br(iso(new Date(d.t0)))}` : 'entregue, falta corrigir'}
                    </span>
                  </span>
                  <span className="btn mini">{d.st === 'escrevendo' ? 'Continuar' : 'Corrigir'}</span>
                </a>
              );
            })}
          </div>
        </section>
      )}
      {(['tri', 'adu'] as const).map((s) => (
        <section key={s} className="bloco espaco">
          <h2>{subjectOf(s).t}</h2>
          <div className="form">
            {DISCURSIVAS.filter((d) => d.s === s).map((d) => (
              <Linha key={d.id} d={d} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

function Linha({ d }: { d: Discursiva }) {
  const feitas = D.done(d.id);
  const last = feitas[0]?.[1];
  const falta = D.isReady(d) ? [] : D.aulasFaltando(d);
  return (
    <a className="ln" href={`#/discursiva/${d.id}`}>
      <span className="grow">
        <b>{d.t}</b>
        <span className="dim sm">
          {falta.length ? `Antes, estude: ${falta.map((l) => l.t).join('; ')}` : `${d.q.length} quesitos, ${d.min} minutos`}
          {last ? `. Última nota: ${fmt(last.nota!)} de ${PONTOS}, em ${br(iso(new Date(last.t1 ?? last.t0)))}` : ''}
        </span>
      </span>
      {last && (
        <span className="so-tab" style={{ width: 110 }}>
          <Bar v={last.nota! / PONTOS} min={0.5} />
        </span>
      )}
      <span className="btn mini">{feitas.length ? 'Refazer' : 'Escrever'}</span>
    </a>
  );
}

// ---------- antes de começar ----------
export function Comecar({ p }: { p: string }) {
  useVersion();
  const d = discById.get(p);
  const aberta = d ? D.unfinished(d.id) : undefined;
  // no celular, digitando; no tablet (mesmo em pé) e no computador, à mão
  const narrow = useMedia('(max-width: 599px)');
  const [modo, setModo] = useState<D.DiscDoc['modo']>(narrow ? 'texto' : 'tinta');
  useEffect(() => {
    if (aberta) go(`/discursiva/${p}/${aberta}`);
  }, [aberta]);
  if (!d) return <div className="vazio">Proposta não encontrada. <a href="#/discursiva">Ver as propostas</a></div>;
  const falta = D.aulasFaltando(d);
  const feitas = D.done(d.id);
  return (
    <main className="main">
      <p className="sm">
        <a href="#/discursiva">Discursiva</a> / {subjectOf(d.s).t}
      </p>
      <Cab t={d.t}>
        {d.q.length} quesitos, resposta entre {D.MIN_LINHAS} e {D.MAX_LINHAS} linhas. Tempo sugerido: {d.min} minutos, com o rascunho.
      </Cab>
      <div className="dois solto">
        <Card t="Como escrever">
          <ol className="disc-regras">
            <li>Leia o caso inteiro e sublinhe o que cada quesito pergunta.</li>
            <li>No rascunho, anote a resposta e o artigo de cada quesito, em uma linha.</li>
            <li>Na folha, responda na ordem dos quesitos, em texto corrido: tese, fundamento e conclusão.</li>
            <li>Não copie o enunciado nem escreva fora do que se perguntou: a banca desconta.</li>
          </ol>
          {falta.length > 0 && (
            <p className="aviso-l sm">
              <Icon n="alerta" /> Você ainda não estudou {falta.length === 1 ? 'a aula' : 'as aulas'} {falta.map((l) => `"${l.t}"`).join(' e ')}. Dá para treinar assim mesmo, mas a nota vai medir mais a matéria do que a escrita.
            </p>
          )}
        </Card>
        <Card t="Começar">
          <div className="chips" role="group" aria-label="Como vai escrever">
            <button className="chip" aria-pressed={modo === 'tinta'} onClick={() => setModo('tinta')}>
              <Icon n="caneta" /> À mão, com a caneta
            </button>
            <button className="chip" aria-pressed={modo === 'texto'} onClick={() => setModo('texto')}>
              Digitando
            </button>
          </div>
          <p className="sm dim">{modo === 'tinta' ? 'Como na prova: a folha tem 30 linhas numeradas, e o app conta as linhas que você usou.' : 'Bom para treinar o conteúdo fora do tablet. As linhas são estimadas pela letra à mão: umas 72 letras por linha.'}</p>
          <div className="acao">
            <button className="btn p" onClick={() => go(`/discursiva/${d.id}/${D.startAttempt(d.id, modo)}`)}>
              Começar a escrever
            </button>
          </div>
          {feitas.length > 0 && (
            <div className="form">
              {feitas.map(([id, x]) => (
                <a key={id} className="ln" href={`#/discursiva/${d.id}/${id}`}>
                  <span className="grow sm">{br(iso(new Date(x.t1 ?? x.t0)))}</span>
                  <b className="num">
                    {fmt(x.nota!)} de {PONTOS}
                  </b>
                </a>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}

// ---------- a tentativa ----------
export function Tentativa({ id }: { id: string }) {
  useVersion();
  const doc = D.discDoc(id);
  const d = doc ? discById.get(doc.p) : undefined;
  if (!doc || !d) return <div className="vazio">Tentativa não encontrada. <a href="#/discursiva">Ver as propostas</a></div>;
  if (doc.st === 'descartada') return <div className="vazio">Esta resposta foi descartada. <a href={`#/discursiva/${d.id}`}>Começar de novo</a></div>;
  return doc.st === 'escrevendo' ? <Escrever key={id} id={id} doc={doc} d={d} /> : <Corrigir key={id} id={id} doc={doc} d={d} />;
}

function Enunciado({ d, children }: { d: Discursiva; children?: ReactNode }) {
  return (
    <div className="disc-enun-in">
      <p className="sm dim">
        {subjectOf(d.s).t}, {PONTOS} pontos
      </p>
      <h2>{d.t}</h2>
      <div className="enun">
        {d.h.map((h, i) => (
          <Html key={i} as="p" h={h} />
        ))}
      </div>
      <ol className="quesitos">
        {d.q.map(([l, h]) => (
          <li key={l}>
            <b>{l})</b> <Html as="span" h={h} />
          </li>
        ))}
      </ol>
      {children}
    </div>
  );
}

/** A folha de textos definitivos: 30 linhas numeradas, presas à tinta linha a linha. */
function Folha({ id, d, scroller, readOnly, onLines }: { id: string; d: Discursiva; scroller: RefObject<HTMLElement | null>; readOnly?: boolean; onLines?: (n: number) => void }) {
  return (
    <InkPage id={D.inkKey(id)} lw={FOLHA_LW} scroller={scroller} maxScale={1.2} readOnly={readOnly} onDoc={(x) => onLines?.(D.inkLines(x))}>
      <div className="folha">
        <div className="folha-cab" data-b="cab">
          Folha de textos definitivos, {subjectOf(d.s).t}
        </div>
        {LINHAS.map((n) => (
          <div key={n} className={'folha-l' + (n === D.MIN_LINHAS ? ' min' : '')} data-b={`l${n}`}>
            <span className="folha-n num">{n}</span>
          </div>
        ))}
      </div>
    </InkPage>
  );
}

function Escrever({ id, doc, d }: { id: string; doc: D.DiscDoc; d: Discursiva }) {
  const wide = useMedia('(min-width: 1000px)');
  const [aba, setAba] = useState<'folha' | 'rascunho'>('folha');
  const [enun, setEnun] = useState(true);
  const [lin, setLin] = useState(doc.lin);
  const [txt, setTxt] = useState(doc.txt ?? '');
  const [rs, setRs] = useState(doc.rs ?? '');
  const [sec, setSec] = useState(doc.sec);
  const [ask, setAsk] = useState(false);
  const [drop, setDrop] = useState(false);
  const folha = useRef<HTMLDivElement>(null);
  const tinta = doc.modo === 'tinta';
  useClock('p', () => ({ s: d.s }));

  // cronômetro: só corre com a tela aberta; grava a cada 10 segundos
  const acc = useRef(doc.sec);
  useEffect(() => {
    let mark = Date.now();
    const t = window.setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === 'visible') acc.current += Math.min(5, (now - mark) / 1000);
      mark = now;
      setSec(acc.current);
      if (Math.floor(acc.current) % 10 === 0) D.saveDisc(id, { sec: Math.round(acc.current) });
    }, 1000);
    return () => {
      clearInterval(t);
      D.saveDisc(id, { sec: Math.round(acc.current) });
    };
  }, [id]);
  // texto digitado: grava pouco depois de parar de digitar
  useEffect(() => {
    if (tinta || (txt === (doc.txt ?? '') && rs === (doc.rs ?? ''))) return;
    const t = window.setTimeout(() => {
      const n = D.textLines(txt);
      setLin(n);
      D.saveDisc(id, { txt, rs, lin: n });
    }, 500);
    return () => clearTimeout(t);
  }, [txt, rs]);

  const lines = (n: number) => {
    setLin(n);
    if (n !== D.discDoc(id)?.lin) D.saveDisc(id, { lin: n });
  };
  const entregar = () => {
    D.saveDisc(id, { st: 'corrigindo', t1: Date.now(), sec: Math.round(acc.current), lin, ...(tinta ? {} : { txt, rs }) });
    toast('Entregue. Agora, a correção pelo espelho.');
  };
  const state = D.lineState(lin);
  const over = sec > d.min * 60;
  const lado = wide && enun;
  return (
    <div className={'disc' + (lado ? ' lado' : '')}>
      <div className="ses-top">
        <button className="ico" aria-label="Sair (a resposta fica salva)" onClick={() => go('/discursiva')}>
          <Icon n="x" />
        </button>
        <b className="grow disc-tit">{d.t}</b>
        {wide && (
          <button className="btn mini" aria-pressed={enun} onClick={() => setEnun(!enun)}>
            {enun ? 'Esconder o enunciado' : 'Ver o enunciado'}
          </button>
        )}
        {tinta && <InkBar />}
        <b className={'num disc-tempo' + (over ? ' passou' : '')} aria-label="Tempo de escrita">
          {mmss(sec)} <span className="dim">/ {d.min}:00</span>
        </b>
      </div>
      <div className="disc-corpo">
        {wide ? (
          enun && (
            <div className="disc-enun">
              <Enunciado d={d} />
            </div>
          )
        ) : (
          <div className={'disc-enun-c' + (enun ? '' : ' fechado')}>
            <button className="disc-enun-b" aria-expanded={enun} onClick={() => setEnun(!enun)}>
              <span className="grow">Enunciado e quesitos</span>
              <span className="sm dim">{enun ? 'Esconder' : 'Mostrar'}</span>
            </button>
            {enun && (
              <div className="disc-enun">
                <Enunciado d={d} />
              </div>
            )}
          </div>
        )}
        <div className="disc-lado">
          <div className="abas" role="tablist">
            <button role="tab" aria-selected={aba === 'folha'} onClick={() => setAba('folha')}>
              Folha definitiva
            </button>
            <button role="tab" aria-selected={aba === 'rascunho'} onClick={() => setAba('rascunho')}>
              Rascunho
            </button>
          </div>
          <div className="disc-folha rolo" ref={folha}>
            {aba === 'folha' ? (
              tinta ? (
                <Folha id={id} d={d} scroller={folha} onLines={lines} />
              ) : (
                <div className="folha-txt">
                  <textarea value={txt} onChange={(e) => setTxt(e.target.value)} lang="pt-BR" spellCheck aria-label="Resposta" placeholder="Escreva aqui a resposta, em parágrafos." />
                </div>
              )
            ) : tinta ? (
              <Sheets id={D.rascKey(id)} scroller={folha} />
            ) : (
              <div className="folha-txt">
                <textarea value={rs} onChange={(e) => setRs(e.target.value)} lang="pt-BR" aria-label="Rascunho" placeholder="Rascunho: a resposta e o artigo de cada quesito. Não vale nota." />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="ses-pe disc-pe">
        <span className={'disc-lin ' + state} role="status">
          <b className="num">{lin}</b> {lin === 1 ? 'linha' : 'linhas'}
          <span className="sm">{LINE_MSG[state]}</span>
        </span>
        <span className="grow" />
        <button className="btn" onClick={() => setDrop(true)}>
          Descartar
        </button>
        <button className="btn p" disabled={state === 'vazia'} onClick={() => (state === 'ok' ? entregar() : setAsk(true))}>
          Entregar
        </button>
      </div>
      {drop && (
        <Dialog label="Descartar a resposta" onClose={() => setDrop(false)}>
          <h2>Descartar esta resposta?</h2>
          <p>Ela sai da lista e do plano, e a proposta fica livre para começar do zero.</p>
          <div className="row wrap">
            <button className="btn p" onClick={() => setDrop(false)}>
              Continuar escrevendo
            </button>
            <button
              className="btn"
              onClick={() => {
                D.discard(id);
                go('/discursiva');
              }}
            >
              Descartar
            </button>
          </div>
        </Dialog>
      )}
      {ask && (
        <Dialog label="Entregar fora do tamanho" onClose={() => setAsk(false)}>
          <h2>{state === 'curta' ? `Só ${lin} linhas` : `${lin} linhas`}</h2>
          <p>
            {state === 'curta'
              ? `O edital pede de ${D.MIN_LINHAS} a ${D.MAX_LINHAS} linhas. Resposta curta costuma ser parcial, e a banca desconta abordagem parcial.`
              : `A folha definitiva tem ${D.MAX_LINHAS} linhas: o que passar disso não existe na prova. Corte antes de entregar.`}
          </p>
          <div className="row wrap">
            <button className="btn p" onClick={() => setAsk(false)}>
              Continuar escrevendo
            </button>
            <button className="btn" onClick={entregar}>
              Entregar assim
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function Corrigir({ id, doc, d }: { id: string; doc: D.DiscDoc; d: Discursiva }) {
  const wide = useMedia('(min-width: 1000px)');
  const [m, setM] = useState<(number | null)[]>(doc.m ?? d.e.map(() => null));
  const [ex, setEx] = useState<number | null>(doc.ex ?? null);
  const [ver, setVer] = useState<'resposta' | 'espelho'>('espelho');
  const folha = useRef<HTMLDivElement>(null);
  const esp = useRef<HTMLDivElement>(null);
  const feita = doc.st === 'feita';
  const nota = D.score(d, m, ex);
  const marked = m.every((x) => x !== null) && ex !== null;
  const save = () => {
    D.saveDisc(id, { m, ex, nota, st: 'feita', ok: Date.now() });
    toast(`Correção salva: ${fmt(nota)} de ${PONTOS}.`);
    setVer('espelho');
    requestAnimationFrame(() => esp.current?.scrollTo({ top: 0, behavior: 'smooth' }));
  };
  const state = D.lineState(doc.lin);
  const all = [...d.e.map((x) => x[2]), ...d.m].join(' ');
  const resposta = (
    <div className="disc-folha rolo" ref={folha}>
      {doc.modo === 'tinta' ? (
        <Folha id={id} d={d} scroller={folha} readOnly />
      ) : (
        <div className="folha-lida">{doc.txt?.trim() ? doc.txt.split(/\n+/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>) : <p className="dim">Sem texto.</p>}</div>
      )}
    </div>
  );
  const espelho = (
    <div className="disc-esp rolo" ref={esp}>
      {feita && <Resultado d={d} doc={doc} />}
      <p className={'disc-lin ' + state}>
        <b className="num">{doc.lin}</b> linhas, em {mmss(doc.sec)} de escrita. <span className="sm">{LINE_MSG[state]}{state === 'curta' ? ': marque com rigor os itens que ficaram de fora' : ''}</span>
      </p>
      {d.q.map(([l, q]) => (
        <section key={l} className="esp-q">
          <h3>
            {l}) <Html as="span" h={q} />
          </h3>
          {d.e.map(([ql, pts, h], i) =>
            ql !== l ? null : (
              <div key={i} className="esp-item">
                <Html className="esp-t" h={h} />
                <div className="chips" role="group" aria-label={`Item de ${fmt(pts)} pontos`}>
                  {NIVEIS.map(([t, k], v) => (
                    <button key={k} className={'chip sm nv-' + k} aria-pressed={m[i] === v} onClick={() => setM(m.map((x, j) => (j === i ? v : x)))}>
                      {t} <span className="num">{fmt(pts * D.LEVEL[v])}</span>
                    </button>
                  ))}
                </div>
              </div>
            ),
          )}
        </section>
      ))}
      <section className="esp-q">
        <h3>Exposição: fluência e coerência ({D.EXPOSICAO} pontos)</h3>
        <p className="sm dim">O edital manda considerar a fluência e a coerência; o peso de {D.EXPOSICAO} pontos é uma estimativa do app.</p>
        <div className="esp-expo">
          {EXPO.map(([t, h], v) => (
            <button key={t} className="chip" aria-pressed={ex === v} onClick={() => setEx(v)}>
              <b>
                {t} <span className="num">{fmt(D.EXPOSICAO * D.LEVEL[v])}</span>
              </b>
              <span className="sm">{h}</span>
            </button>
          ))}
        </div>
      </section>
      <details className="esp-mod" open={feita}>
        <summary>Resposta-modelo</summary>
        <div className="enun">
          {d.m.map((p, i) => (
            <Html key={i} as="p" h={p} />
          ))}
        </div>
      </details>
      <details className="esp-mod">
        <summary>Erros comuns</summary>
        <ul>
          {d.x.map((x, i) => (
            <li key={i}>
              <Html as="span" h={x} />
            </li>
          ))}
        </ul>
      </details>
      <section className="esp-q">
        <h3>Os artigos do espelho</h3>
        <Citados h={all} max={12} />
      </section>
    </div>
  );
  return (
    <div className={'disc corr' + (wide ? ' lado' : '')}>
      <div className="ses-top">
        <button className="ico" aria-label="Voltar às propostas" onClick={() => go('/discursiva')}>
          <Icon n="x" />
        </button>
        <b className="grow disc-tit">{feita ? 'Correção' : 'Corrija pelo espelho'}: {d.t}</b>
      </div>
      <div className="disc-corpo">
        {wide ? (
          <>
            <div className="disc-lado">{resposta}</div>
            <div className="disc-lado">{espelho}</div>
          </>
        ) : (
          <div className="disc-lado">
            <div className="abas" role="tablist">
              <button role="tab" aria-selected={ver === 'espelho'} onClick={() => setVer('espelho')}>
                Espelho
              </button>
              <button role="tab" aria-selected={ver === 'resposta'} onClick={() => setVer('resposta')}>
                Sua resposta
              </button>
            </div>
            {ver === 'espelho' ? espelho : resposta}
          </div>
        )}
      </div>
      <div className="ses-pe disc-pe">
        <span className="disc-nota" role="status">
          <b className="num">
            {fmt(nota)} <span className="dim">de {PONTOS}</span>
          </b>
          <span className="sm">{marked ? (nota >= PONTOS / 2 ? 'Acima da metade da questão' : 'Abaixo da metade da questão') : 'Marque todos os itens'}</span>
        </span>
        <span className="grow" />
        {feita ? (
          <a className="btn" href="#/discursiva">
            Outras propostas
          </a>
        ) : null}
        <button className="btn p" disabled={!marked} onClick={save}>
          {feita ? 'Salvar de novo' : 'Salvar correção'}
        </button>
      </div>
    </div>
  );
}

function Resultado({ d, doc }: { d: Discursiva; doc: D.DiscDoc }) {
  const gaps = d.e.map((x, i) => [x, doc.m?.[i] ?? 0] as const).filter(([, v]) => v < 2);
  return (
    <section className="disc-res">
      <p className="disc-res-n">
        <b className="num">{fmt(doc.nota!)}</b> de {PONTOS}
      </p>
      <Bar v={doc.nota! / PONTOS} min={0.5} tone={doc.nota! >= 21 ? 'dominado' : doc.nota! >= 15 ? 'consolidar' : 'reforcar'} />
      {gaps.length ? (
        <>
          <p className="sm">
            <b>O que rever</b> ({gaps.length} {gaps.length === 1 ? 'item' : 'itens'} sem a nota cheia):
          </p>
          <ul className="sm">
            {gaps.map(([[l, pts, h], v], i) => (
              <li key={i}>
                <b>
                  {l}) {v === 1 ? 'parcial' : 'faltou'}, {fmt(pts * (1 - D.LEVEL[v]))} {pts * (1 - D.LEVEL[v]) === 1 ? 'ponto' : 'pontos'}:
                </b>{' '}
                <Html as="span" h={h} />
              </li>
            ))}
          </ul>
          <p className="sm">
            Aulas: {d.aulas.map((a, i) => (
              <span key={a}>
                {i > 0 && ', '}
                <a href={`#/aula/${a}`}>{lessonById.get(a)?.t ?? a}</a>
              </span>
            ))}
            . Refaça a proposta daqui a uns dez dias, sem olhar o espelho: o plano avisa quando.
          </p>
        </>
      ) : (
        <p className="sm">Nota cheia no conteúdo. Treine outra proposta da mesma disciplina.</p>
      )}
    </section>
  );
}
