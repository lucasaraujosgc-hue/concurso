import { useEffect, useMemo, useState } from 'react';
import { LEIS, ORIGENS, bancaName, lessonById, subjectOf } from '../content';
import type { Origin } from '../content/types';
import { Chart } from '../components/charts';
import { Cab, Card, Chips, Meter, MixBar, MixKey, pct } from '../components/ui';
import { trainLesson, trainSubject } from '../lib/coach';
import { leiModel, normaState } from '../lib/lei';
import { addDays, br, brShort, hm } from '../lib/dates';
import { days, examList, examState, hits, model, ready, sumDays, weekKey, type Model } from '../lib/engine';
import { DAY } from '../lib/learn';
import { patterns, report, rate, type Hit, type Row } from '../lib/report';
import { useVersion } from '../lib/store';
import { Diagnostico, Erros } from './Lei';
import { subjectRank, TimeCard } from './Painel';
import { ConfTable } from './Sessao';

export default function Desempenho({ ver }: { ver: string }) {
  useVersion();
  const m = model();
  const log = hits(m);
  const ds = days();
  useEffect(() => {
    if (ver) document.getElementById('ver-' + ver)?.scrollIntoView({ block: 'start' });
  }, [ver]);
  const tot = [...ds.values()].reduce((a, d) => ({ sec: a.sec + d.sec, q: a.q + d.q, ok: a.ok + d.ok }), { sec: 0, q: 0, ok: 0 });
  const now = Date.now();
  const recent = log.filter((h) => now - h.t < 60 * DAY);
  return (
    <main className="main">
      <Cab t="Desempenho">{tot.q ? `${hm(tot.sec / 60)} de estudo, ${tot.q} respostas e ${pct(tot.ok / tot.q)} de acertos desde o começo.` : 'Responda às primeiras questões para ver seus números aqui.'}</Cab>
      <Readiness m={m} />
      <Weeks log={log} />
      <Reports m={m} log={log} />
      <Letra m={m} />
      <div className="dois solto espaco" id="ver-erros" style={{ scrollMarginTop: 12 }}>
        <Errors log={log} />
        <div className="stack">
          <Card t="Confiança e resultado">
            {recent.some((h) => h.c !== undefined) ? (
              <>
                <p className="sm dim">Últimos 60 dias.</p>
                <ConfTable hits={recent} />
              </>
            ) : (
              <p className="dim">Ao responder, escolha Chute, Dúvida ou Certeza. Aqui aparece o que é conhecimento, o que é sorte e o que é engano.</p>
            )}
          </Card>
          <TimeCard top={8} />
        </div>
      </div>
    </main>
  );
}

/** Indicador de preparação: uma faixa, e não um número só, com os limites à vista. */
function Readiness({ m }: { m: Model }) {
  const list = examList(m);
  const [ex, setEx] = useState(m.exams[0]?.id ?? '');
  const e = list.find((x) => x.id === ex);
  if (!e) return null;
  const r = ready(e, m);
  const st = examState(e, m);
  return (
    <section className="caixa stack">
      <header className="caixa-t" style={{ flexWrap: 'wrap' }}>
        <h2>Preparação para o concurso</h2>
        <Chips small label="Concurso" v={ex} set={setEx} items={list.map((x) => [x.id, x.curto])} />
      </header>
      <div className="dois">
        <div className="stack">
          <p className="row">
            <span className="grande num">{pct(r.v)}</span>
            <span className="dim sm">
              dos pontos, se a prova fosse hoje.
              <br />
              Faixa provável: {pct(r.lo)} a {pct(r.hi)}. Confiança {r.trust}.
            </span>
          </p>
          <div className="faixa" role="img" aria-label={`Estimativa de ${pct(r.v)}, entre ${pct(r.lo)} e ${pct(r.hi)}`}>
            <i style={{ left: pct(r.lo), width: pct(r.hi - r.lo) }} />
            <b style={{ left: pct(r.v) }} />
          </div>
          {r.parts
            .filter((p) => st.subjects.some((s) => s.d.part === p.id))
            .map((p) => (
              <Meter key={p.id} t={p.t} v={p.v} min={p.min / 100 || undefined} sub={p.min ? `mínimo ${p.min}%` : undefined} tone={p.min && p.v * 100 < p.min ? 'reforcar' : undefined} />
            ))}
        </div>
        <div className="stack">
          <div className="pend quatro">
            {(
              [
                [pct(st.all.cover), 'do edital estudado'],
                [pct(st.all.dom), 'do edital dominado'],
                [pct(r.seen), 'da prova testada com 3 questões ou mais'],
                [r.bySims === null ? '–' : pct(r.bySims), 'nos simulados de 60 dias'],
              ] as const
            ).map(([v, t]) => (
              <div key={t}>
                <b className="num">{v}</b>
                <span className="sm">{t}</span>
              </div>
            ))}
          </div>
          <p className="sm">
            <b>É uma estimativa, não uma previsão de aprovação.</b> Não considera a concorrência, a nota de corte, a discursiva nem títulos.
          </p>
          <details className="sm">
            <summary>Como é calculada e o que pode estar errado</summary>
            <ul className="lidos">
              <li>Parte do domínio de cada assunto, pelo peso no edital, e soma a chance de acertar na sorte (20%) o que você não sabe. Assunto não testado entra só como chute.</li>
              <li>Simulados dos últimos 60 dias ajustam a conta, até 60% dela. Os feitos só com assuntos já estudados ficam de fora.</li>
              <li>A maioria das questões daqui é autoral ou da OAB: a prova real pode ser mais difícil ou cobrar de outro jeito. Importar provas da banca melhora a medida.</li>
              <li>A faixa estreita conforme você responde questões diferentes de mais assuntos. Abaixo de 35% da prova testada, a confiança é baixa.</li>
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}

/** Lei seca: domínio da letra por norma, conceito × letra e os dispositivos com mais erro. */
function Letra({ m }: { m: Model }) {
  const lm = leiModel(m);
  const sum = [...days().values()].reduce((a, d) => ({ q: a.q + d.lq, ok: a.ok + d.lok }), { q: 0, ok: 0 });
  if (!sum.q) return null;
  const rows = LEIS.map((l) => ({ l, st: normaState(l.id, undefined, lm) }))
    .filter((r) => r.st.trechos && r.st.mix.novo < 1)
    .sort((a, b) => a.st.mix.novo - b.st.mix.novo);
  return (
    <section className="espaco" id="ver-lei" style={{ scrollMarginTop: 12 }}>
      <header className="caixa-t" style={{ marginBottom: 12 }}>
        <h2>Lei seca</h2>
        <a href="#/lei">Abrir a lei seca</a>
      </header>
      <div className="dois solto">
        <div className="stack">
          <Card t="Domínio da letra">
            <p className="sm dim">
              {sum.q} {sum.q === 1 ? 'resposta' : 'respostas'} em trechos de lei, com {pct(sum.ok / sum.q)} de acertos.
            </p>
            <div className="duas-barras">
              {rows.slice(0, 8).map(({ l, st }) => (
                <div key={l.id} style={{ display: 'contents' }}>
                  <a href={`#/lei/${l.id}`}>{l.curto}</a>
                  <MixBar mix={st.mix} />
                  <span className="num">{pct(st.mix.dominado)}</span>
                </div>
              ))}
            </div>
            <MixKey mix={lm.mix} />
          </Card>
          <Erros top={8} />
        </div>
        <Diagnostico m={m} lm={lm} full />
      </div>
    </section>
  );
}

function Weeks({ log }: { log: Hit[] }) {
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(weekKey(Date.now()), -7 * (11 - i)));
  const by = new Map(report(log, (h) => weekKey(h.t)).map((r) => [r.k, r]));
  const rows = weeks.map((w) => ({ w, r: by.get(w), d: sumDays(w, addDays(w, 6)) }));
  const max = Math.max(2, Math.ceil(Math.max(...rows.map((x) => x.d.sec / 3600)) / 2) * 2);
  const rt = (ok = 0, n = 0) => (n >= 3 ? ok / n : null);
  return (
    <div className="dois espaco">
      <Card t="Acertos por semana">
        <Chart
          kind="line"
          max={1}
          goal={{ v: 0.8, t: 'meta 80%' }}
          label="Percentual de acertos por semana, em questões inéditas e repetidas"
          fmt={pct}
          hint="Toque em uma semana para ver os números."
          series={[
            { t: 'Inéditas', v: rows.map(({ r }) => rt(r?.fok, r?.fn)) },
            { t: 'Repetidas', v: rows.map(({ r }) => rt(r?.rok, r?.rn)), soft: true },
          ]}
          data={rows.map(({ w, r }) => ({
            k: w,
            x: brShort(w),
            tip: `Semana de ${br(w)}: ${r ? [r.fn && `${pct(r.fok / r.fn)} em ${r.fn} inéditas`, r.rn && `${pct(r.rok / r.rn)} em ${r.rn} repetidas`].filter(Boolean).join(', ') : 'sem questões'}`,
          }))}
        />
      </Card>
      <Card t="Horas por semana">
        <Chart
          kind="bar"
          max={max}
          label="Horas de estudo por semana"
          fmt={(v) => `${v} h`}
          hint="Toque em uma semana para ver os números."
          series={[{ t: 'Horas', v: rows.map(({ d }) => d.sec / 3600) }]}
          data={rows.map(({ w, d }) => ({ k: w, x: brShort(w), tip: `Semana de ${br(w)}: ${hm(d.sec / 60)}` }))}
        />
      </Card>
    </div>
  );
}

type By = 's' | 'l' | 'b' | 'o';
function Reports({ m, log }: { m: Model; log: Hit[] }) {
  const [by, setBy] = useState<By>('s');
  const [span, setSpan] = useState(0);
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const now = Date.now();
    const key = { s: (h: Hit) => h.s, l: (h: Hit) => h.l, b: (h: Hit) => h.b, o: (h: Hit) => h.o }[by];
    // com menos de três inéditas a taxa diz pouco: vai para o fim
    return report(span ? log.filter((h) => now - h.t < span * DAY) : log, key).sort((a, b) => Number(a.fn < 3) - Number(b.fn < 3) || score(a) - score(b));
  }, [log, by, span]);
  const dom = new Map(subjectRank(m).map((x) => [x.s, x.v]));
  const name = (k: string) => (by === 's' ? subjectOf(k).t : by === 'l' ? (lessonById.get(k)?.t ?? k) : by === 'b' ? bancaName(k) : ORIGENS[k as Origin]);
  const href = (k: string) => (by === 's' ? trainSubject(k) : by === 'l' ? trainLesson(k) : null);
  const level = (k: string) => (by === 's' ? dom.get(k) : by === 'l' ? m.by.get(k)?.m : undefined);
  const shown = all ? rows : rows.slice(0, 12);
  const deep = by === 's' || by === 'l';
  return (
    <section className="caixa stack espaco" id="ver-disciplinas" style={{ scrollMarginTop: 12 }}>
      <header className="caixa-t">
        <h2>Relatório de questões</h2>
        <select className="mini" aria-label="Período" value={span} onChange={(e) => setSpan(Number(e.target.value))}>
          <option value={0}>Desde o começo</option>
          <option value={30}>30 dias</option>
          <option value={90}>90 dias</option>
        </select>
      </header>
      <Chips
        label="Agrupar por"
        v={by}
        set={(v) => (setBy(v), setAll(false))}
        items={[
          ['s', 'Disciplina'],
          ['l', 'Assunto'],
          ['b', 'Banca'],
          ['o', 'Origem'],
        ]}
      />
      {rows.length ? (
        <>
          <div className="rola">
            <table className="lista-d sm">
              <thead>
                <tr>
                  <th>{{ s: 'Disciplina', l: 'Assunto', b: 'Banca', o: 'Origem' }[by]}</th>
                  <th className="n">Questões</th>
                  <th className="n">Inéditas</th>
                  <th className="n">Repetidas</th>
                  <th className="n">No chute</th>
                  <th className="n">Erros com certeza</th>
                  {deep && <th className="n">Domínio</th>}
                  {deep && <th />}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const d = level(r.k);
                  return (
                    <tr key={r.k}>
                      <td>{name(r.k)}</td>
                      <td className="n">{r.q}</td>
                      <td className="n">
                        <b>{r.fn ? pct(r.fok / r.fn) : '–'}</b>
                      </td>
                      <td className="n">{r.rn ? pct(r.rok / r.rn) : '–'}</td>
                      <td className="n">{r.luck || '–'}</td>
                      <td className="n">{r.sure || '–'}</td>
                      {deep && <td className="n">{d === undefined || d === null ? '–' : pct(d)}</td>}
                      {deep && (
                        <td className="n">
                          <a href={'#' + href(r.k)}>Treinar</a>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length > shown.length && (
            <button className="btn mini" onClick={() => setAll(true)}>
              Ver todos os {rows.length}
            </button>
          )}
          <p className="sm dim">Da menor para a maior taxa em inéditas; quem tem menos de três vai para o fim. Se a taxa das repetidas é bem maior que a das inéditas, você decorou a questão, não o assunto.</p>
        </>
      ) : (
        <p className="dim">Sem respostas neste período.</p>
      )}
    </section>
  );
}
const score = (r: Row) => rate(r.fok, r.fn) ?? rate(r.rok, r.rn) ?? 1;

function Errors({ log }: { log: Hit[] }) {
  const { errors, list } = useMemo(() => patterns(log, Date.now()), [log]);
  return (
    <Card t="Padrões de erro">
      {list.length ? (
        <>
          <p className="sm dim">{errors} erros nos últimos 60 dias. Um erro pode entrar em mais de um padrão.</p>
          {list.slice(0, 5).map((p) => (
            <div key={p.id} className="padrao">
              <Meter t={<b>{p.t}</b>} v={p.share} sub={`${p.n} erros`} tone="reforcar" />
              <p className="sm">{p.act}</p>
              {p.lessons.length > 0 && (
                <p className="sm dim">
                  Mais em:{' '}
                  {p.lessons.slice(0, 2).map((l, i) => (
                    <span key={l}>
                      {i > 0 && '; '}
                      <a href={`#/aula/${l}`}>{lessonById.get(l)?.t}</a>
                    </span>
                  ))}
                  .
                </p>
              )}
            </div>
          ))}
        </>
      ) : (
        <p className="dim">{errors ? 'Ainda não há repetição suficiente para apontar um padrão.' : 'Nenhum erro registrado.'} Ao errar, escolha o motivo e a confiança: com isso o sistema separa falta de conteúdo, confusão, leitura e conta.</p>
      )}
    </Card>
  );
}
