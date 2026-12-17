import { useEffect, useMemo, useRef, useState } from 'react';
import { TRECHOS, leiById, subjectOf } from '../content';
import { CATS, artOf, cite, find, keyOf, type Cat, type Trecho } from '../content/leis';
import { Roseta, Vinheta } from '../components/art';
import { InkBar, InkPage } from '../components/Ink';
import { ArtigoDialog, CatKey, Dispositivo, SemTexto, levelOfArt, useLei } from '../components/Lei';
import { Chips, Icon, MixBar, MixKey } from '../components/ui';
import { autoTrechos } from '../lib/autotrecho';
import { useClock } from '../lib/clock';
import { br } from '../lib/dates';
import { settings } from '../lib/engine';
import { curated, isRead, leiModel, lessonsOf, markRead, normaState, prefs, savePrefs, trechoDoc, type LeiText } from '../lib/lei';
import { go } from '../lib/router';
import { useVersion } from '../lib/store';
import { spoken, useVoz } from '../lib/voz';

type Aba = 'cap' | Cat | 'erros';
/** Uma norma: versão do texto, capítulos e os quadros por tipo de troca. */
export default function Norma({ id }: { id: string }) {
  useVersion();
  const l = leiById.get(id);
  const [aba, setAba] = useState<Aba>('cap');
  if (!l) return <div className="vazio">Norma não encontrada. <a href="#/lei">Ver todas</a></div>;
  const lm = leiModel();
  const st = normaState(id, undefined, lm);
  const s = subjectOf(l.s);
  const own = TRECHOS.filter((t) => t.lei === id);
  const cats = (Object.keys(CATS) as Cat[]).filter((c) => own.some((t) => t.c === c));
  const bad = own.filter((t) => trechoDoc(t.id)?.e);
  const groups = new Map<string, typeof l.pages>();
  for (const p of l.pages) groups.set(p[2], [...(groups.get(p[2]) ?? []), p]);
  return (
    <main className={'main ' + s.ink}>
      <section className={'agora-c bloco-cor ' + s.ink} style={{ marginBottom: 16 }}>
        <Roseta />
        <div>
          <p className="que">
            <a href="#/lei" className="volta-l">
              Lei seca
            </a>
          </p>
          <h1>{l.nome}</h1>
          <p className="que">{l.norma}</p>
          {st.trechos > 0 && (
            <div className="acao">
              <a className="btn claro" href={`#/letra/treino?lei=${id}&n=15&novo=1`}>
                Treinar 15 trechos
              </a>
              <a className="btn claro" href={`#/letra/prova?lei=${id}&n=8&novo=1`}>
                Estilo prova
              </a>
            </div>
          )}
        </div>
        <Vinheta s={l.s} />
      </section>
      <div className="caixa stack versao">
        <p>
          <b>{l.ultima === 'texto original' ? 'Texto original, sem alterações posteriores.' : `Com as alterações até a ${l.ultima}.`}</b> Texto de {br(l.texto)}.{' '}
          <a href={l.fonte} target="_blank" rel="noreferrer">
            Conferir na fonte oficial
          </a>
        </p>
        {l.aviso && <p className="sm">{l.aviso}</p>}
        {st.trechos > 0 && (
          <>
            <MixBar mix={st.mix} />
            <MixKey mix={st.mix} />
          </>
        )}
      </div>
      {own.length > 0 && (
        <div style={{ margin: '18px 0 14px' }}>
          <Chips label="Ver" v={aba} set={setAba} items={[['cap', 'Capítulos'], ...cats.map((c): [Aba, string] => [c, CATS[c]]), ...(bad.length ? [['erros', `Meus erros (${bad.length})`] as [Aba, string]] : [])]} />
        </div>
      )}
      {aba === 'cap' ? (
        <div className="caps">
          {[...groups].map(([h, ps]) => (
            <section key={h} className="bloco">
              {h && <h2>{h}</h2>}
              <div className="form">
                {ps.map((p) => {
                  const x = normaState(id, p[0], lm);
                  const arts = p[3];
                  return (
                    <a key={p[0]} className="ln" href={`#/lei/${id}/${p[0]}`}>
                      <span className="grow">
                        <b>{p[1]}</b>
                        <span className="dim sm num">
                          {arts.length === 1 ? cite(arts[0]) : `arts. ${cite(arts[0]).slice(5)} a ${cite(arts.at(-1)!).slice(5)}`}
                          {x.trechos > 0 && `, ${x.trechos} ${x.trechos === 1 ? 'trecho' : 'trechos'}`}
                        </span>
                      </span>
                      <span className="cap-n">{x.trechos > 0 ? <MixBar mix={x.mix} /> : null}</span>
                      {x.read === x.arts && (
                        <span className="lido-i" title="Todos os artigos lidos">
                          <Icon n="ok" />
                        </span>
                      )}
                    </a>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Quadro id={id} ts={aba === 'erros' ? bad : own.filter((t) => t.c === aba)} cat={aba === 'erros' ? undefined : aba} />
      )}
    </main>
  );
}

/** Todos os prazos (ou exceções, ou erros) da norma numa página só, com as palavras cobertas para testar. */
function Quadro({ id, ts, cat }: { id: string; ts: Trecho[]; cat?: Cat }) {
  const text = useLei(id);
  const [cover, setCover] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [see, setSee] = useState<Trecho | null>(null);
  if (!text || text === 'erro') return <SemTexto t={text} />;
  return (
    <section className="stack">
      <div className="row wrap">
        <button className="btn mini" aria-pressed={cover} onClick={() => (setCover(!cover), setSeen([]))}>
          <Icon n="olho" /> {cover ? 'Descobrir as palavras' : 'Cobrir para testar'}
        </button>
        <a className="btn mini" href={`#/letra/treino?lei=${id}${cat ? `&cat=${cat}` : '&erros=1'}&n=15&novo=1`}>
          Treinar estes
        </a>
        <span className="dim sm num">{ts.length} trechos</span>
      </div>
      <div className="form quadro">
        {ts.map((t) => {
          const d = text.disp.get(t.p);
          const at = d ? find(d[1], t.w, t.k ?? 0) : -1;
          if (!d || at < 0) return null;
          const a = at > 110 ? d[1].indexOf(' ', at - 110) + 1 : 0;
          const end = at + t.w.length;
          const b = d[1].length > end + 130 ? d[1].lastIndexOf(' ', end + 130) : d[1].length;
          return (
            <div className="ln" key={t.id}>
              <button className="liga ref num" onClick={() => setSee(t)}>
                {cite(t.p)}
              </button>
              <p className="grow lei-l">
                {a > 0 && '…'}
                {d[1].slice(a, at)}
                {cover && !seen.includes(t.id) ? (
                  <button className={'cobre c-' + t.c} aria-label="Mostrar a palavra coberta" onClick={() => setSeen((x) => [...x, t.id])}>
                    {t.w}
                  </button>
                ) : (
                  <mark className={'mt c-' + t.c}>{t.w}</mark>
                )}
                {d[1].slice(end, b)}
                {b < d[1].length && '…'}
              </p>
            </div>
          );
        })}
      </div>
      {see && <ArtigoDialog lei={id} a={artOf(see.p)} p={see.p} onClose={() => setSee(null)} />}
    </section>
  );
}

/** Leitor: uma página da lei, com caneta, marcas, cobertura e leitura em voz alta. */
export function Leitor({ id, a, p }: { id: string; a: string; p?: string | null }) {
  const l = leiById.get(id);
  const text = useLei(id);
  const at = l?.pages.findIndex((x) => x[3].includes(a)) ?? -1;
  if (!l || at < 0)
    return (
      <div className="vazio">
        Artigo não encontrado. <a href={`#/lei/${l?.id ?? ''}`}>Ver os capítulos</a>
      </div>
    );
  if (!text || text === 'erro') return <main className="main"><SemTexto t={text} /></main>;
  return <Pagina key={l.pages[at][0]} id={id} at={at} text={text} to={p ?? a} />;
}

function Pagina({ id, at, text, to }: { id: string; at: number; text: LeiText; to: string }) {
  useVersion();
  const l = leiById.get(id)!;
  const [k, title, group, arts] = l.pages[at];
  const s = subjectOf(l.s);
  const rolo = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState(prefs);
  const change = (x: Partial<typeof mode>) => (savePrefs(x), setMode({ ...mode, ...x }));
  useClock('l', () => ({ s: l.s }));
  const list = useMemo(() => arts.map((a) => text.arts.get(a)!), [k]);
  const marks = useMemo(() => new Map(list.map((a) => [a.a, { own: curated(id, a.a), auto: autoTrechos(id, a, curated(id, a.a)) }])), [k]);
  const lines = useMemo(() => list.flatMap((a) => a.d.filter((d) => !/^\((revogad|vetad)/i.test(d[1])).map((d) => ({ p: d[0], s: spoken(d[0]) + d[1] }))), [k]);
  const voz = useVoz(useMemo(() => lines.map((x) => x.s), [lines]));
  const now = voz.at === null ? null : lines[voz.at]?.p;
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (to !== k) document.getElementById('d-' + keyOf(to))?.scrollIntoView({ block: 'start' });
    }, 260);
    return () => clearTimeout(t);
  }, [to]);
  useEffect(() => {
    if (now) document.getElementById('d-' + keyOf(now))?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [now]);
  const lessons = [...new Map(arts.flatMap((a) => lessonsOf(id, a)).map((x) => [x.id, x])).values()];
  const unread = arts.filter((a) => !isRead(id, a));
  const n = list.reduce((x, a) => x + marks.get(a.a)!.own.length, 0);
  const prev = l.pages[at - 1];
  const next = l.pages[at + 1];
  /** começa do artigo que está no alto da tela */
  const talk = () => {
    if (voz.at !== null) return voz.stop();
    const top = rolo.current!.getBoundingClientRect().top;
    const i = lines.findIndex((x) => (document.getElementById('d-' + keyOf(x.p))?.getBoundingClientRect().bottom ?? 0) > top + 60);
    voz.play(Math.max(0, i));
  };
  return (
    <div className={'aula ' + s.ink}>
      <div className="aula-top">
        <button className="ico" aria-label="Voltar aos capítulos" onClick={() => go(`/lei/${id}`)}>
          <Icon n="volta" />
        </button>
        <span className="nome">
          {l.curto}: {title}
        </span>
        <InkBar />
        {voz.on && (
          <button className="ico" aria-label={now ? 'Parar a leitura' : 'Ouvir a partir daqui'} title={now ? 'Parar a leitura' : 'Ouvir a partir daqui'} aria-pressed={!!now} onClick={talk}>
            <Icon n={now ? 'para' : 'som'} />
          </button>
        )}
        <button className="ico" aria-label="Destacar as palavras cobradas" title="Destacar as palavras cobradas" aria-pressed={mode.marks} onClick={() => change({ marks: !mode.marks })}>
          <Icon n="alvo" />
        </button>
        {n > 0 && (
          <button className="ico" aria-label="Cobrir as palavras cobradas, para testar" title="Cobrir as palavras cobradas, para testar" aria-pressed={mode.cover} onClick={() => change({ cover: !mode.cover })}>
            <Icon n="olho" />
          </button>
        )}
      </div>
      <div className="rolo" ref={rolo}>
        <InkPage key={k} id={`ink:lei:${id}:${k}`} lw={settings().size} scroller={rolo}>
          <article className={'txt lei-t pagina' + (window.innerWidth < 500 ? ' pq' : '')}>
            <header data-b="topo" className="topo-lei">
              {group && <p className="dim">{group}</p>}
              <h1>{title}</h1>
              <p className="ficha-t">
                {l.nome}, texto de {br(l.texto)}.{' '}
                {lessons.length > 0 && (
                  <>
                    Aulas:{' '}
                    {lessons.slice(0, 4).map((x, i) => (
                      <span key={x.id}>
                        {i > 0 && '; '}
                        <a href={`#/aula/${x.id}`}>{x.t}</a>
                      </span>
                    ))}
                    .
                  </>
                )}
              </p>
              {mode.marks && n > 0 && <CatKey />}
            </header>
            {list.map((a) => {
              const m = marks.get(a.a)!;
              const lv = levelOfArt(id, a.a);
              const read = isRead(id, a.a);
              return (
                <section key={a.a} className="artigo">
                  {a.d.map((d) => (
                    <Dispositivo key={d[0]} lei={id} d={d} own={m.own.filter((t) => t.p === d[0])} auto={mode.marks ? m.auto.filter((t) => t.p === d[0]) : []} mode={mode} hot={d[0] === now || (d[0] === to && to !== k)} anchor />
                  ))}
                  <p className="art-pe">
                    <button className="chip sm" aria-pressed={read} onClick={() => markRead(id, [a.a], !read)}>
                      {read ? 'Lido' : 'Marcar como lido'}
                    </button>
                    {m.own.length + m.auto.length > 0 && (
                      <a className="chip sm" href={`#/letra/treino?lei=${id}&art=${a.a}&novo=1`}>
                        Treinar
                      </a>
                    )}
                    {lv.seen > 0 && (
                      <span className="dim sm num">
                        {lv.firm} de {lv.n} dominados{lv.bad ? `, ${lv.bad} a reforçar` : ''}
                      </span>
                    )}
                  </p>
                </section>
              );
            })}
          </article>
        </InkPage>
        <div className="fim stack">
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            {unread.length > 0 && (
              <button className="btn p" onClick={() => markRead(id, unread)}>
                {unread.length === arts.length ? 'Marcar a página como lida' : `Marcar os outros ${unread.length} como lidos`}
              </button>
            )}
            <a className={'btn' + (unread.length ? '' : ' p')} href={`#/letra/treino?lei=${id}&pg=${k}&novo=1`}>
              Treinar esta página
            </a>
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            {prev ? (
              <a className="btn g" href={`#/lei/${id}/${prev[0]}`}>
                <Icon n="volta" /> {prev[1]}
              </a>
            ) : (
              <span />
            )}
            {next && (
              <a className="btn g" href={`#/lei/${id}/${next[0]}`}>
                {next[1]} <Icon n="vai" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
