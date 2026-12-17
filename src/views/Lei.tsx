import { useState } from 'react';
import { LEIS, subjectOf } from '../content';
import { CATS, artOf, cite, type Cat } from '../content/leis';
import { MiniArte, Roseta, Vinheta } from '../components/art';
import { da, face } from '../components/Foco';
import { ArtigoDialog, CatKey } from '../components/Lei';
import { Cab, Card, Icon, MixBar, MixKey, pct } from '../components/ui';
import { trainLesson } from '../lib/coach';
import { model, type Model } from '../lib/engine';
import { DIAG, diagnose, dueTrechos, freshTrechos, leiModel, misses, nextPart, normaState, partText, pendingLei, type Diag, type LeiModel } from '../lib/lei';
import { PER_T } from '../lib/plan';
import { openLei } from '../lib/sessaolei';
import { useVersion } from '../lib/store';

/** Lei seca: o que fazer agora, o que falta ler, onde você erra e as normas. */
export default function LeiSeca() {
  useVersion();
  const m = model();
  const lm = leiModel(m);
  const n = lm.focus.reduce((a, x) => a + x.ts.length, 0);
  const firm = lm.focus.reduce((a, x) => a + x.ts.filter((t) => t.lvl === 'dominado').length, 0);
  const any = lm.focus.some((x) => x.seen);
  return (
    <main className="main">
      <Cab t="Lei seca">A letra da lei, ligada às aulas. Ler é só o começo: um trecho fica dominado depois de acertos em três dias diferentes, pelo menos um deles de memória.</Cab>
      <div className="painel-g">
        <div className="col">
          <Agora m={m} lm={lm} />
          <Leituras m={m} lm={lm} />
          {any && <Diagnostico m={m} lm={lm} />}
        </div>
        <div className="col">
          <Card t="Domínio da letra">
            <p className="row">
              <span className="grande num">{pct(lm.mix.dominado)}</span>
              <span className="dim sm">
                pelo peso na prova {da(m.exams[0])}
                <br />
                {firm} de {n} trechos
              </span>
            </p>
            <MixBar mix={lm.mix} />
            <MixKey mix={lm.mix} />
          </Card>
          <Treinar />
          {any && <Erros />}
        </div>
      </div>
      <Normas lm={lm} />
    </main>
  );
}

function Agora({ m, lm }: { m: Model; lm: LeiModel }) {
  const open = openLei();
  const due = dueTrechos(m, lm).length;
  const fresh = freshTrechos(m, lm).length;
  const next = pendingLei(m, lm)[0];
  const ink = next && !due ? subjectOf(next.l.s).ink : face(m.exams[0].id)[1];
  const art = next && !due ? next.l.s : face(m.exams[0].id)[0];
  let t = '';
  let que = '';
  let por = '';
  let href = '';
  let act = '';
  if (open) {
    const left = open.steps.length - open.i;
    [t, que, por, href, act] = [open.t, open.sub, `Você parou com ${left} ${left === 1 ? 'passo' : 'passos'} pela frente.`, '/letra/atual', 'Continuar'];
  } else if (due) {
    const k = Math.min(18, due);
    [t, que, por, href, act] = [`Revisar ${k} ${k === 1 ? 'trecho' : 'trechos'}`, `Uns ${Math.max(2, Math.round(k * PER_T))} minutos`, due > k ? `${due} vencem hoje. Estes são os que mais pesam ou que você errou.` : 'Vencem hoje, na hora certa de lembrar.', `/letra/revisao?n=${k}&novo=1`, 'Revisar'];
  } else if (next) {
    const p = nextPart(next);
    [t, que, por, href, act] = [partText(p.arts), `${next.l.t}${p.parts > 1 ? `, parte ${p.part} de ${p.parts}` : ''}`, `Uns ${p.min} minutos: leia um artigo e teste sem olhar, um de cada vez.`, `/letra/aula/${next.id}`, 'Ler e testar'];
  } else if (fresh >= 5) {
    [t, que, por, href, act] = ['Testar trechos novos', 'De artigos que você já leu', `${fresh} ainda sem nenhuma resposta.`, '/letra/revisao?n=15&novo=1', 'Testar'];
  } else {
    const x = lm.focus.find((y) => y.arts.some((a) => !a.read)) ?? lm.focus[0];
    if (!x) return null;
    const p = nextPart(x);
    [t, que, por, href, act] = [partText(p.arts), x.l.t, 'Quando você conclui uma aula, os artigos dela aparecem aqui. Se quiser, comece já pelos que mais pesam.', `/letra/aula/${x.id}`, 'Ler e testar'];
  }
  return (
    <section className={'agora-c bloco-cor ' + ink} aria-label="Próxima atividade de lei seca">
      <Roseta />
      <div>
        <h2>{t}</h2>
        <p className="que">{que}</p>
        <p className="por">{por}</p>
        <div className="acao">
          <a className="btn claro" href={'#' + href}>
            {act}
          </a>
        </div>
      </div>
      <Vinheta s={art} />
    </section>
  );
}

/** Aulas já estudadas com artigos por ler, e as demais para quem quiser adiantar. */
function Leituras({ m, lm }: { m: Model; lm: LeiModel }) {
  const [all, setAll] = useState(false);
  const pend = pendingLei(m, lm);
  const rest = lm.focus.filter((x) => !pend.includes(x));
  const rows = all ? [...pend, ...rest] : pend.slice(0, 5);
  if (!lm.focus.length) return null;
  return (
    <section className="bloco">
      <header className="caixa-t">
        <h2>Da aula para a lei</h2>
        {pend.length > 0 && <span className="dim sm num">{pend.length} para ler</span>}
      </header>
      {!rows.length && <p className="caixa dim">Conclua uma aula: os artigos que ela cobra entram aqui, na ordem do que mais rende.</p>}
      <div className="form">
        {rows.map((x) => {
          const p = nextPart(x);
          const left = x.arts.filter((a) => !a.read).length;
          return (
            <a className="ln" key={x.id} href={`#/letra/aula/${x.id}`}>
              <MiniArte s={x.l.s} ink={subjectOf(x.l.s).ink} />
              <span className="grow">
                <b>{x.l.t}</b>
                <span className="dim sm">{partText(left ? p.arts : x.arts)}</span>
              </span>
              <span className="min num">{left ? `${p.min} min` : x.mix.dominado > 0.99 ? 'dominada' : `${x.seen} de ${x.ts.length}`}</span>
            </a>
          );
        })}
      </div>
      <button className="btn g mini" onClick={() => setAll(!all)}>
        {all ? 'Mostrar só o que falta ler' : `Ver as ${lm.focus.length} aulas com lei`}
      </button>
    </section>
  );
}

const ORD: Diag[] = ['letra', 'conceito', 'ambos'];
/** Conceito × letra: onde um vai bem e o outro não. */
export function Diagnostico({ m, lm, full }: { m: Model; lm: LeiModel; full?: boolean }) {
  const xs = lm.focus.map((x) => ({ x, d: diagnose(x, m) })).filter((r): r is { x: (typeof r)['x']; d: Diag } => !!r.d);
  if (!xs.length)
    return full ? <p className="dim">Aparece aqui quando um assunto tiver pelo menos três questões e quatro trechos respondidos.</p> : null;
  return (
    <Card t="Conceito e letra">
      {ORD.map((k) => {
        const rows = xs.filter((r) => r.d === k);
        if (!rows.length) return null;
        return (
          <div key={k}>
            <h3>{DIAG[k][0]}</h3>
            <p className="sm dim">{DIAG[k][1]}</p>
            <div className="form" style={{ marginTop: 8 }}>
              {rows.slice(0, full ? 20 : 4).map(({ x }) => (
                <a className="ln" key={x.id} href={'#' + (k === 'letra' ? `/letra/treino?aula=${x.id}&novo=1` : k === 'conceito' ? trainLesson(x.id) : `/aula/${x.id}`)}>
                  <span className="grow">
                    <b>{x.l.t}</b>
                    <span className="dim sm num">
                      Questões {pct(m.by.get(x.id)!.m!)}, letra {pct(x.score!)}
                    </span>
                  </span>
                  <span className="min">{k === 'letra' ? 'Treinar a letra' : k === 'conceito' ? 'Fazer questões' : 'Reler a aula'}</span>
                </a>
              ))}
            </div>
          </div>
        );
      })}
    </Card>
  );
}

function Treinar() {
  const cats = Object.keys(CATS) as Cat[];
  return (
    <Card t="Treino livre">
      <p className="sm dim">Só o que cai no seu edital. Escolha um tipo de troca ou faça questões de cinco alternativas.</p>
      <div className="cat-b">
        {cats.map((c) => (
          <a key={c} className={'c-' + c} href={`#/letra/treino?cat=${c}&n=12&novo=1`}>
            {CATS[c]}
          </a>
        ))}
      </div>
      <a className="btn" href="#/letra/prova?n=8&novo=1">
        <Icon n="questoes" /> 8 questões no estilo da prova
      </a>
    </Card>
  );
}

/** Dispositivos e tipos de troca com maior índice de erro. */
export function Erros({ top = 5 }: { top?: number }) {
  const [see, setSee] = useState<{ lei: string; p: string } | null>(null);
  const { disp, cats } = misses();
  if (!disp.length) return null;
  const worst = cats.filter((c) => c.e);
  return (
    <Card t="Onde você mais erra">
      <div className="form">
        {disp.slice(0, top).map((r) => (
          <button className="ln" key={r.lei + r.p} onClick={() => setSee(r)}>
            <span className="grow">
              <b>
                {LEIS.find((l) => l.id === r.lei)?.curto}, {cite(r.p)}
              </b>
            </span>
            <span className="min num tarde">
              {r.e} de {r.n}
            </span>
          </button>
        ))}
      </div>
      {worst.length > 0 && (
        <p className="sm">
          Por tipo: {worst.slice(0, 3).map((c, i) => `${i ? (i === Math.min(2, worst.length - 1) ? ' e ' : ', ') : ''}${CATS[c.c].toLowerCase()} (${pct(c.e / c.n)} de erro)`).join('')}.
        </p>
      )}
      <a className="btn" href={`#/letra/treino?ids=${disp.slice(0, 10).flatMap((r) => r.ids).slice(0, 15).map(encodeURIComponent).join(',')}&novo=1`}>
        Treinar os que mais erro
      </a>
      {see && <ArtigoDialog lei={see.lei} a={artOf(see.p)} p={see.p} onClose={() => setSee(null)} />}
    </Card>
  );
}

function Normas({ lm }: { lm: LeiModel }) {
  const used = new Set(lm.focus.flatMap((x) => x.faixas.map((f) => f.lei)));
  const list = [...LEIS].sort((a, b) => Number(used.has(b.id)) - Number(used.has(a.id)));
  return (
    <section className="bloco espaco">
      <header className="caixa-t">
        <h2>Normas</h2>
        <a href="#/busca">Buscar no texto</a>
      </header>
      <div className="normas">
        {list.map((l) => {
          const st = normaState(l.id, undefined, lm);
          return (
            <a key={l.id} href={`#/lei/${l.id}`} className={subjectOf(l.s).ink}>
              <b>{l.nome}</b>
              <span className="dim sm">{l.norma}</span>
              {st.trechos > 0 ? <MixBar mix={st.mix} /> : <span className="dim sm">Texto para consulta</span>}
              <span className="dim sm num">
                {st.read ? `${st.read} de ${st.arts} artigos lidos` : `${st.arts} artigos`}
                {st.trechos > 0 && `, ${st.trechos} trechos`}
              </span>
            </a>
          );
        })}
      </div>
      <CatKey />
    </section>
  );
}

/** Na aula: os artigos dela, em que pé estão e o atalho para ler e testar. */
export function LeiDaAula({ id }: { id: string }) {
  const lm = leiModel();
  const x = lm.lessons.get(id);
  if (!x || !x.all) return null;
  const p = nextPart(x);
  const left = x.arts.filter((a) => !a.read).length;
  return (
    <div className="caixa stack">
      <header className="caixa-t">
        <h2>Lei seca desta aula</h2>
        <span className="dim sm num">{x.ts.length ? `${x.ts.length} trechos cobrados` : 'só leitura'}</span>
      </header>
      <p>{partText(x.faixas.flatMap((f) => f.arts.map((a) => ({ lei: f.lei, a }))))}</p>
      {x.seen > 0 && <MixBar mix={x.mix} />}
      {x.ts.length > 0 && (
        <div className="row wrap">
          <a className={'btn' + (left ? ' p' : '')} href={`#/letra/aula/${id}${left ? '' : '?tudo=1&novo=1'}`}>
            {left ? `Ler e testar (${p.min} min)` : 'Reler e testar'}
          </a>
          {x.seen > 0 && (
            <a className="btn" href={`#/letra/treino?aula=${id}&novo=1`}>
              Treinar os trechos
            </a>
          )}
          {left > 0 && x.seen > 0 && <span className="dim sm">{left === 1 ? 'Falta 1 artigo' : `Faltam ${left} artigos`}</span>}
        </div>
      )}
      <p className="sm dim">
        {[...new Set(x.faixas.map((f) => f.lei))].map((lei, i) => (
          <span key={lei}>
            {i > 0 && ' '}
            <a href={`#/lei/${lei}/${x.faixas.find((f) => f.lei === lei)!.arts[0]}`}>Abrir {LEIS.find((l) => l.id === lei)?.curto}</a>
          </span>
        ))}
      </p>
    </div>
  );
}
