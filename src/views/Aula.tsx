import { useEffect, useRef, useState } from 'react';
import { lessonById, subjectOf } from '../content';
import { EDITAIS } from '../content';
import type { Block } from '../content/types';
import { Fundo, Vinheta } from '../components/art';
import { InkBar, InkPage, Sheets } from '../components/Ink';
import { Html, Icon, useMedia, pct } from '../components/ui';
import { useClock } from '../lib/clock';
import { relative, brShort } from '../lib/dates';
import { lesDoc, model, reopenLesson, settings, skipLesson } from '../lib/engine';
import { go, toast } from '../lib/router';
import { get, patch, put, useVersion } from '../lib/store';
import { LeiDaAula } from './Lei';

const ROT: Record<string, string> = { trap: 'Pegadinha de prova', tip: 'Para a prova', law: 'Súmula, lei e jurisprudência' };

export function BlockView({ b, aula }: { b: Block; aula?: boolean }) {
  const a = aula ? { 'data-b': b.id } : {};
  switch (b.t) {
    case 'h2':
      return <h2 {...a} id={'b-' + b.id} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'h3':
      return <h3 {...a} id={'b-' + b.id} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'p':
      return <p {...a} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'quote':
      return <blockquote {...a} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'formula':
      return <div {...a} className="formula" dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'code':
      return <pre {...a} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case 'trap':
    case 'tip':
    case 'law':
      return (
        <div {...a} className={'via ' + b.t}>
          <b className="rot">{ROT[b.t]}</b>
          <Html as="span" h={b.html} />
        </div>
      );
    default:
      return <div {...a} dangerouslySetInnerHTML={{ __html: b.html }} />;
  }
}

export default function Aula({ id, bloco }: { id: string; bloco: string | null }) {
  useVersion();
  const l = lessonById.get(id);
  const d = lesDoc(id);
  const wide = useMedia('(min-width: 860px)');
  const [panel, setPanel] = useState<'' | 'notas' | 'caderno' | 'indice'>('');
  const [read, setRead] = useState(0);
  const rolo = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const m = model();
  useClock('a', () => ({ lesson: l?.id, s: l?.s }));

  useEffect(() => {
    if (!l) return;
    if (!lesDoc(id).st) patch(`les:${id}`, { st: 'lendo', t0: Date.now() });
    const el = rolo.current!;
    // volta para onde parou (ou vai para o trecho pedido pela busca)
    const t = window.setTimeout(() => {
      if (bloco) document.getElementById('b-' + bloco)?.scrollIntoView({ block: 'start' });
      else if (lesDoc(id).pos) el.scrollTop = lesDoc(id).pos! * (el.scrollHeight - el.clientHeight);
    }, 250);
    let save = 0;
    const onScroll = () => {
      const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
      setRead(p);
      clearTimeout(save);
      save = window.setTimeout(() => patch(`les:${id}`, { pos: Math.round(p * 1000) / 1000 }), 1500);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      clearTimeout(save);
      el.removeEventListener('scroll', onScroll);
    };
  }, [id, bloco]);

  if (!l)
    return (
      <div className="vazio">
        Esta aula não existe. <a href="#/trilha">Ver a trilha</a>
      </div>
    );
  const s = subjectOf(l.s);
  const exams = EDITAIS.filter((e) => e.oculto !== 'sim' && e.subjects.some((x) => x.topics.some((t) => t.l.includes(id)))).map((e) => e.curto);
  const qn = Math.min(6, m.byLesson.get(id)?.length ?? 0);
  const toggle = (p: typeof panel) => setPanel((x) => (x === p ? '' : p));

  return (
    <div className={'aula ' + s.ink + (panel ? (wide ? ' lado' : ' embaixo') : '')}>
      <div className="aula-top">
        <button className="ico" aria-label="Voltar" onClick={() => go('/trilha')}>
          <Icon n="volta" />
        </button>
        <span className="nome">{l.t}</span>
        <InkBar />
        <button className="ico" aria-label="Notas e caderno" title="Notas e caderno" aria-pressed={panel === 'notas' || panel === 'caderno'} onClick={() => setPanel(panel ? '' : 'notas')}>
          <Icon n="notas" />
        </button>
        <button className="ico" aria-label="Índice da aula" title="Índice da aula" aria-pressed={panel === 'indice'} onClick={() => toggle('indice')}>
          <Icon n="mais" />
        </button>
        <i className="aula-lido" style={{ width: pct(read) }} />
      </div>

      <div className="rolo" ref={rolo}>
        <InkPage key={id} id={`ink:${id}`} lw={settings().size} scroller={rolo}>
          {(old) => (
          <article className={'txt' + (window.innerWidth < 500 ? ' pq' : '')}>
            {old ? (
              <div data-b="topo">
                <h1>{l.t}</h1>
                <p className="dim sm">
                  {s.t}, {l.m} minutos. Fontes: {l.f}
                  {exams.length > 0 && <>. Cai em: {exams.join(', ')}</>}
                </p>
              </div>
            ) : (
              <div data-b="topo">
                <div className="topo-cor bloco-cor">
                  <Fundo id={id} />
                  <div>
                    <h1>{l.t}</h1>
                    <p>
                      {s.t}, {l.m} minutos
                    </p>
                  </div>
                  <Vinheta s={l.s} />
                </div>
                <p className="ficha-t">
                  {exams.length > 0 && <>Cai em {exams.length > 1 ? `${exams.slice(0, -1).join(', ')} e ${exams.at(-1)}` : exams[0]}. </>}
                  Fontes: {l.f}
                </p>
              </div>
            )}
            {l.blocks.map((b) => (
              <BlockView key={b.id} b={b} aula />
            ))}
            <div data-b="resumo">
              <h2>Seu resumo</h2>
              <p className="dim sm">Escreva de memória, sem olhar a aula: é o que mais ajuda a fixar.</p>
              <div className="pauta" style={{ height: 480, marginInline: -10 }} />
            </div>
          </article>
          )}
        </InkPage>
        <div className="fim stack">
          {d.st === 'feita' ? (
            <div className="caixa stack">
              <h2>Aula concluída</h2>
              <p className="dim">
                {d.due && <>Próxima revisão {relative(d.due)} ({brShort(d.due)}). </>}
                {d.score !== undefined && <>Você fechou com {pct(d.score)}.</>}
              </p>
              <div className="row wrap">
                <a className="btn p" href={`#/revisar/${id}`}>
                  Revisar agora
                </a>
                <a className="btn" href={`#/sessao/aula/${id}`}>
                  Refazer as questões
                </a>
                <button className="btn g" onClick={() => (reopenLesson(id), toast('A aula voltou para a trilha.'))}>
                  Estudar de novo
                </button>
              </div>
            </div>
          ) : (
            <div className="caixa stack">
              <h2>{d.st === 'reforco' ? 'Reforço' : 'Fechar a aula'}</h2>
              <p className="dim">
                {d.st === 'reforco'
                  ? 'Releia os trechos que você errou e tente de novo. Com 70% de acertos, sem contar a sorte, a aula é carimbada.'
                  : `Responda ${qn} questões e diga se foi chute, dúvida ou certeza. Com 70% de acertos, sem contar a sorte, a aula é carimbada e entra na revisão; abaixo disso, ela volta amanhã como reforço.`}
              </p>
              <div className="row wrap">
                <a className="btn p" href={`#/sessao/aula/${id}`}>
                  Responder {qn} questões
                </a>
                <button
                  className="btn g"
                  onClick={() => {
                    skipLesson(id);
                    toast('Marcada como já sabida. Ela volta para conferência em 7 dias.');
                    go('/trilha');
                  }}
                >
                  Já sei este assunto
                </button>
              </div>
            </div>
          )}
          <LeiDaAula id={id} />
        </div>
      </div>

      {panel && (
        <div className="painel">
          {panel === 'indice' ? (
            <nav className="ind" aria-label="Índice da aula">
              {l.blocks
                .filter((b) => b.t === 'h2' || b.t === 'h3')
                .map((b) => (
                  <button
                    key={b.id}
                    className={b.t === 'h3' ? 'n3' : ''}
                    onClick={() => {
                      document.getElementById('b-' + b.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                      if (!wide) setPanel('');
                    }}
                    dangerouslySetInnerHTML={{ __html: b.html }}
                  />
                ))}
            </nav>
          ) : (
            <>
              <div className="abas" role="tablist">
                <button role="tab" aria-selected={panel === 'notas'} onClick={() => setPanel('notas')}>
                  Notas digitadas
                </button>
                <button role="tab" aria-selected={panel === 'caderno'} onClick={() => setPanel('caderno')}>
                  Caderno à mão
                </button>
              </div>
              {panel === 'notas' ? (
                <Notes id={id} />
              ) : (
                <div className="rolo" ref={side}>
                  <Notebook id={id} scroller={side} />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function Notes({ id }: { id: string }) {
  const [v, set] = useState(() => get(`note:${id}`)?.t ?? '');
  const t = useRef(0);
  const last = useRef(v);
  last.current = v;
  const save = () => {
    if (!t.current) return;
    clearTimeout(t.current);
    t.current = 0;
    put(`note:${id}`, { t: last.current });
  };
  useEffect(() => save, [id]);
  return (
    <textarea
      value={v}
      aria-label="Notas desta aula"
      placeholder="Escreva aqui. Tudo fica salvo e aparece em Anotações."
      onChange={(e) => {
        set(e.target.value);
        clearTimeout(t.current);
        t.current = window.setTimeout(save, 700);
      }}
      onBlur={save}
    />
  );
}

function Notebook({ id, scroller }: { id: string; scroller: React.RefObject<HTMLDivElement | null> }) {
  const key = `ink:folha.${id}`;
  const [n, setN] = useState<number>(get(`cad:${id}`)?.n ?? 1);
  return (
    <Sheets
      id={key}
      scroller={scroller}
      pages={n}
      onAdd={() => {
        setN(n + 1);
        put(`cad:${id}`, { n: n + 1 });
      }}
    />
  );
}
