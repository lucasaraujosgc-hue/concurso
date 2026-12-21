import { useMemo, useState, type ReactNode } from 'react';
import { subjectOf } from '../content';
import { Roseta, Vinheta } from '../components/art';
import { Anel, Arco, Chart, Semana } from '../components/charts';
import { Foco, countdown, da, face } from '../components/Foco';
import { Bar, Card, Chips, Delta, Icon, KIND_ICON, Meter, MixKey, pct, useMedia } from '../components/ui';
import { useNet } from '../lib/api';
import { alerts, recommend, resume, trainSubject } from '../lib/coach';
import { dueTrechos } from '../lib/lei';
import { addDays, br, brShort, hm, iso, longDate, relative, today } from '../lib/dates';
import { dateKind, days, doneToday, dueErrors, dueReviews, examList, examState, forecast, goalOn, guide, hits, model, ready, reinforcements, routine, sims, spreadBacklog, timeBySubject, weekKey, type GuideItem, type Model, type Routine } from '../lib/engine';
import { trend } from '../lib/report';
import { toast } from '../lib/router';
import { loadSession } from '../lib/session';
import { useVersion } from '../lib/store';

const ACT: Record<GuideItem['kind'], string> = { reforco: 'Reforçar', revisao: 'Revisar', erros: 'Refazer', aula: 'Estudar', treino: 'Treinar', simulado: 'Escolher simulado', etapa: 'Começar', nivel: 'Fazer teste', lei: 'Ler e testar', letra: 'Revisar', discursiva: 'Escrever' };
const TYPE: Record<GuideItem['kind'], string> = { reforco: 'Reforço', revisao: 'Revisão', erros: 'Questões', aula: 'Aula', treino: 'Questões', simulado: 'Simulado', etapa: 'Avaliação', nivel: 'Teste', lei: 'Lei seca', letra: 'Lei seca', discursiva: 'Discursiva' };

export default function Painel() {
  useVersion();
  const net = useNet();
  const m = model();
  const g = guide(m);
  const r = routine(m);
  const log = hits(m);
  const started = log.length >= 10;
  const [first, ...rest] = g.items;
  const back = resume(loadSession(), m);
  const same = !!back && back.href === first?.href;
  const day = longDate(today());
  // no celular, o painel se divide em dois: o que fazer e em que pé você está
  const narrow = useMedia('(max-width: 859px)');
  const [tab, setTab] = useState<'hoje' | 'progresso'>('hoje');
  const act = !narrow || tab === 'hoje';
  const state = !narrow || tab === 'progresso';
  const left = countdown(m.date);
  const retoma = back && !same && (
    <a className="retoma" href={'#' + back.href}>
      <span className="figura">
        <Icon n="marcador" />
      </span>
      <span className="grow">
        <b>{back.t}</b>
        <span className="dim sm">{back.sub}</span>
      </span>
      <span className="btn mini">Retomar</span>
    </a>
  );
  return (
    <main className="main">
      {narrow && (
        <div className="row" style={{ marginBottom: 14 }}>
          <Foco className="solta grow" />
          <a className="ico" href="#/busca" aria-label="Buscar no material">
            <Icon n="busca" />
          </a>
        </div>
      )}
      <header className="cab dia">
        <div className="grow">
          <h1>{day[0].toUpperCase() + day.slice(1)}</h1>
          <p className="largo">
            {left[0].toUpperCase() + left.slice(1)} para a prova {da(m.exams[0])}, {{ sua: 'em', edital: 'marcada pelo edital para', estimada: 'estimada para' }[dateKind(m.exams[0].id, m.s)]} {br(m.date)}.
          </p>
        </div>
        {!narrow && (
          <a className="ico" href="#/busca" aria-label="Buscar no material">
            <Icon n="busca" />
          </a>
        )}
      </header>
      {net.checked && net.status && !net.status.authed && (
        <p className="aviso" style={{ marginBottom: 16 }}>
          {net.status.setup ? 'O servidor está sem a variável APP_PASSWORD. ' : 'Entre com a senha para guardar o progresso no servidor. '}
          <a href="#/ajustes">Abrir ajustes</a>
        </p>
      )}
      {narrow && (
        <div className="duas-abas">
          <Chips
            label="Parte do painel"
            v={tab}
            set={setTab}
            items={[
              ['hoje', 'Hoje'],
              ['progresso', 'Progresso'],
            ]}
          />
        </div>
      )}
      {!narrow && <Alerts m={m} narrow={false} />}

      <div className="painel-g">
        {act && (
          <div className="col">
            {!narrow && retoma}
            <Next g={first} extra={g.extra} m={m} />
            {narrow && <Alerts m={m} narrow />}
            {narrow && retoma}
            {narrow && <Goals r={r} m={m} />}
            <Route g={g} rest={rest} m={m} />
            {narrow && <Pending m={m} />}
            {started && <Priorities m={m} />}
          </div>
        )}
        <div className="col">
          {!narrow && <Goals r={r} m={m} />}
          {!narrow && <Pending m={m} />}
          {state && <Syllabus m={m} />}
          {state && started && <Habit m={m} r={r} />}
        </div>
      </div>

      {state &&
        (started ? (
          <div className="painel-g meio">
            <div className="col">
              <Progress m={m} />
              <Mocks m={m} />
            </div>
            <div className="col">
              <Subjects m={m} />
              <TimeCard />
            </div>
          </div>
        ) : (
          <Card t="Seus números" className="espaco">
            <p className="dim">Acertos, evolução, disciplinas fortes e fracas e tempo por disciplina aparecem aqui depois das 10 primeiras questões respondidas.</p>
          </Card>
        ))}
    </main>
  );
}

/** O plano do dia como caminho: o que já foi feito, com visto, e o que vem depois da próxima atividade. */
function Route({ g, rest, m }: { g: ReturnType<typeof guide>; rest: GuideItem[]; m: Model }) {
  const done = doneToday(m);
  const q = days().get(today())?.q ?? 0;
  const lq = days().get(today())?.lq ?? 0;
  if (!rest.length && !done.length && !q && !lq) return null;
  const n = g.later;
  const left = [n.reviews && `${n.reviews} ${n.reviews === 1 ? 'revisão' : 'revisões'}`, n.errors && `${n.errors} questões do caderno de erros`, n.trechos && `${n.trechos} ${n.trechos === 1 ? 'trecho' : 'trechos'} de lei`].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' e $1');
  const did = [...done.slice(-3).map((x) => x.t), done.length > 3 && `mais ${done.length - 3}`, q > 0 && `${q} ${q === 1 ? 'questão respondida' : 'questões respondidas'}`, lq > 0 && `${lq} ${lq === 1 ? 'trecho' : 'trechos'} de lei`].filter(Boolean).join('; ');
  return (
    <section className="bloco">
      <header className="caixa-t">
        <h2>{g.extra && rest.length ? 'Se quiser seguir' : 'Plano de hoje'}</h2>
        {rest.length > 0 && <span className="dim num">mais {hm(rest.reduce((a, i) => a + i.min, 0))}</span>}
      </header>
      <ol className="rota">
        {did && (
          <li className="feito">
            <div className="passo">
              <span className="no">
                <Icon n="ok" />
              </span>
              <span>
                <b>{did}</b>
              </span>
              <span className="min">feito</span>
            </div>
          </li>
        )}
        {rest.map((i) => (
          <li key={i.kind + i.id}>
            <a className={'passo ' + (i.s ? subjectOf(i.s).ink : '')} href={'#' + i.href}>
              <span className="no">
                <Icon n={KIND_ICON[i.kind]} />
              </span>
              <span>
                <b>{i.t}</b>
                <span className="dim sm">
                  {i.s ? `${i.kind === 'aula' ? (i.reading ? 'Aula começada' : 'Aula nova') : TYPE[i.kind]} de ${subjectOf(i.s).t}` : i.why}
                </span>
              </span>
              <span className="min num">{hm(i.min)}</span>
            </a>
          </li>
        ))}
      </ol>
      {(g.note || left) && (
        <p className="sm dim">
          {g.note}
          {left && ` Fica para os próximos dias, sem acumular hoje: ${left}.`}
        </p>
      )}
    </section>
  );
}

const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
/** Meta do dia em anel, semana em colunas e a sequência de dias. */
function Goals({ r, m }: { r: Routine; m: Model }) {
  const t = today();
  const ds = days();
  const mon = weekKey(Date.now());
  const from = m.s.start ?? '';
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map((d) => {
    const w = new Date(d + 'T12:00').getDay();
    // antes do começo da contagem, o dia não tem meta nem conta minuto
    if (d < from) return { k: d, t: WD[w], goal: 0, done: 0, now: d === t, tip: `${DIA[w]}: antes do começo da contagem` };
    const goal = goalOn(d, m.s);
    const done = Math.round((ds.get(d)?.sec ?? 0) / 60);
    return { k: d, t: WD[w], goal, done, now: d === t, tip: `${DIA[w]}: ${hm(done)}${goal ? ` de ${hm(goal)}` : ', dia livre'}` };
  });
  const { goal, done } = r.day;
  const off = from && t < from ? `começa ${relative(from)}` : 'dia livre';
  return (
    <section className="caixa stack" aria-label="Metas">
      <div className="metas">
        <Anel v={goal ? done / goal : done ? 1 : 0} label={goal ? `Hoje: ${hm(done)} de ${hm(goal)}` : `Hoje: ${hm(done)}, ${off}`}>
          <b className="num">{hm(done)}</b>
          <span className="dim sm">{goal ? (done >= goal ? 'meta cumprida' : `de ${hm(goal)}`) : off}</span>
        </Anel>
        <div>
          <Semana days={week} />
          <p className="sm" style={{ marginTop: 8 }}>
            <b className="num">{hm(r.week.done)}</b> <span className="dim">{r.week.goal ? `de ${hm(r.week.goal)} na semana` : 'na semana'}</span>
          </p>
        </div>
      </div>
      <p className="row sm">
        <span className="figura" style={{ width: 34, height: 34 }}>
          <Icon n="fogo" />
        </span>
        <span className="grow">
          {r.streak > 1
            ? `${r.streak} dias seguidos de estudo`
            : r.streak === 1
              ? 'Um dia de estudo: volte amanhã e vira sequência'
              : from && t < from
                ? `A sequência começa a contar ${relative(from)}`
                : 'Estude hoje para começar uma sequência'}
        </span>
        <a href="#/ajustes">Ajustar metas</a>
      </p>
    </section>
  );
}

/** Avisos em uma linha; o detalhe abre ao toque. No celular, só o mais importante fica à vista. */
function Alerts({ m, narrow }: { m: Model; narrow: boolean }) {
  const [all, setAll] = useState(false);
  const xs = alerts(m);
  if (!xs.length) return null;
  const shown = narrow && !all ? xs.slice(0, 1) : xs;
  return (
    <div className="avisos">
      {shown.map((a) => (
        <div className={'aviso-l' + (a.hard ? ' r' : '')} key={a.id}>
          <details>
            <summary>
              <Icon n="alerta" />
              <span>{a.t}</span>
            </summary>
            <p className="sm">{a.sub}</p>
          </details>
          {a.run === 'repartir' ? (
            <button
              className="btn mini"
              onClick={() => {
                const x = spreadBacklog(m);
                toast(x.moved ? `${x.moved} revisões repartidas pelos próximos ${x.days} dias. As mais urgentes ficaram para hoje.` : 'Tudo cabe hoje.');
              }}
            >
              {a.act}
            </button>
          ) : a.href ? (
            <a className="btn mini" href={'#' + a.href}>
              {a.act}
            </a>
          ) : null}
        </div>
      ))}
      {shown.length < xs.length && (
        <button className="btn g mini" onClick={() => setAll(true)}>
          Mais {xs.length - shown.length} {xs.length - shown.length === 1 ? 'aviso' : 'avisos'}
        </button>
      )}
    </div>
  );
}

/** A próxima atividade, em cor cheia: o que é, por que agora e quanto leva. */
function Next({ g, extra, m }: { g?: GuideItem; extra: boolean; m: Model }) {
  if (!g)
    return (
      <section className="agora-c bloco-cor">
        <Roseta />
        <div>
          <h2>Tudo feito por hoje</h2>
          <p className="que">Nenhuma revisão vencida e nenhuma aula pendente. Se sobrar tempo, resolva um simulado.</p>
          <div className="acao">
            <a className="btn claro" href="#/simulados">
              Ver simulados
            </a>
          </div>
        </div>
        <Vinheta s={face(m.exams[0].id)[0]} />
      </section>
    );
  const kind = g.kind === 'aula' ? (g.reading ? 'Aula começada' : 'Aula nova') : TYPE[g.kind];
  return (
    <section className={'agora-c bloco-cor ' + (g.s ? subjectOf(g.s).ink : face(m.exams[0].id)[1])} aria-label="Próxima atividade">
      <Roseta />
      <div>
        {extra && (
          <p className="nota">
            {m.s.start && today() < m.s.start
              ? `A contagem começa ${relative(m.s.start)}. Se quiser estudar hoje:`
              : m.s.week[new Date().getDay()]
                ? 'Meta de hoje cumprida. Se quiser seguir:'
                : 'Dia livre na sua agenda. Se quiser estudar:'}
          </p>
        )}
        <h2>{g.t}</h2>
        <p className="que">
          {kind}
          {g.s ? ` de ${subjectOf(g.s).t}` : ''}
        </p>
        <p className="por">
          {g.why}.{g.part ? ` Cabem ${hm(g.min)} hoje: pode parar no meio, a página fica marcada.` : ''}
        </p>
        <div className="acao">
          <a className="btn claro" href={'#' + g.href}>
            {g.reading ? 'Continuar' : ACT[g.kind]}
          </a>
          <span className="num">{hm(g.min)}</span>
        </div>
      </div>
      <Vinheta s={g.s ?? (g.kind === 'erros' || g.kind === 'treino' ? 'aud' : face(m.exams[0].id)[0])} />
    </section>
  );
}

function Pending({ m }: { m: Model }) {
  const due = dueReviews(m);
  const late = due.filter((x) => x.late > 0).length;
  const reinf = reinforcements(m).length;
  const er = dueErrors(m).length;
  const le = dueTrechos(m).length;
  const rows = (
    [
      [due.length - late, 'para revisar', '/revisao', false],
      [late, late === 1 ? 'atrasada' : 'atrasadas', '/revisao', true],
      [reinf, 'em reforço', '/revisao', false],
      [er, er === 1 ? 'erro a refazer' : 'erros a refazer', '/sessao/erros', false],
      [le, le === 1 ? 'trecho de lei' : 'trechos de lei', '/letra/revisao?n=18&novo=1', false],
    ] as [number, string, string, boolean][]
  ).filter((r) => r[0] > 0);
  if (!rows.length) return null;
  return (
    <Card t="Na fila" link={['Abrir revisão', '/revisao']}>
      <div className="fila">
        {rows.map(([n, t, h, red]) => (
          <a key={t} href={'#' + h} className={red ? 'r' : ''}>
            <b className="num">{n}</b>
            <span className="sm">{t}</span>
          </a>
        ))}
      </div>
    </Card>
  );
}

/** O edital priorizado em arco; nos outros, o que já ficou pronto de tabela. */
function Syllabus({ m }: { m: Model }) {
  const e = m.exams[0];
  const { all } = examState(e, m);
  const f = forecast(m);
  const others = examList(m).slice(1);
  return (
    <Card t={e.curto} link={['Abrir edital', '/edital/' + e.id]}>
      <Arco mix={all.mix}>
        <b className="num">{pct(all.cover)}</b>
        <span className="sm">estudado</span>
      </Arco>
      <MixKey mix={all.mix} />
      {f.rest > 0 && f.daysLeft > 0 && m.order.some((x) => x.done) && (
        <p className="sm">
          No seu ritmo, você chega à prova com {f.reach > 0.98 ? 'o edital inteiro' : `${pct(f.reach)} do edital`} estudado. <a href="#/ajustes">Mudar as horas</a>
        </p>
      )}
      {others.length > 0 && (
        <div className="tambem">
          <p className="sm dim">O mesmo estudo avança também em:</p>
          {others.map((x) => {
            const c = examState(x, m).all;
            return (
              <a key={x.id} href={`#/edital/${x.id}`} className={face(x.id)[1]}>
                <span>{x.curto}</span>
                <Bar v={c.cover} label={`${pct(c.cover)} estudado`} />
                <b className="num">{pct(c.cover)}</b>
              </a>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function Priorities({ m }: { m: Model }) {
  const xs = useMemo(() => recommend(m), [m]);
  if (!xs.length) return null;
  return (
    <section className="bloco">
      <header className="caixa-t">
        <h2>Onde está o maior ganho</h2>
      </header>
      <div className="form">
        {xs.map((a) => (
          <div className="ln" key={a.id}>
            <span className={'figura ' + (a.s ? subjectOf(a.s).ink : '')}>
              <Icon n={a.icon} />
            </span>
            <span className="grow">
              <b>{a.t}</b>
              <span className="dim sm">{a.why}.</span>
            </span>
            <a className="btn mini" href={'#' + a.href}>
              {a.act}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

function Progress({ m }: { m: Model }) {
  const log = hits(m);
  const now = Date.now();
  // o número grande é o das inéditas, quando há o bastante: repetir questão sobe a taxa sem provar domínio
  const all = trend(log, now, 14);
  const fresh = trend(log.filter((h) => h.first), now, 14);
  const main = fresh.now.n >= 10;
  const { now: a, diff } = main ? fresh : all;
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(weekKey(now), -7 * (7 - i)));
  const by = new Map(weeks.map((w) => [w, { fn: 0, fok: 0, rn: 0, rok: 0 }]));
  for (const h of log) {
    const w = by.get(weekKey(h.t));
    if (!w) continue;
    if (h.first) (w.fn++, (w.fok += h.ok));
    else (w.rn++, (w.rok += h.ok));
  }
  const rows = weeks.map((w) => ({ w, ...by.get(w)! }));
  const rt = (ok: number, n: number) => (n >= 3 ? ok / n : null);
  return (
    <Card t="Desempenho em questões" link={['Relatórios', '/desempenho']}>
      <p className="row wrap">
        <span className="grande num">{a.n ? pct(a.ok / a.n) : '–'}</span>
        <span className="dim sm">
          de acertos em {a.n} {main ? 'questões inéditas' : a.n === 1 ? 'resposta' : 'respostas'}
          <br />
          nos últimos 14 dias{main && all.now.n > a.n ? `; com as repetidas, ${pct(all.now.ok / all.now.n)}` : ''}
        </span>
        <Delta d={diff}>sobre os 14 anteriores</Delta>
      </p>
      <Chart
        kind="line"
        h={150}
        max={1}
        table={false}
        goal={{ v: 0.8, t: 'meta 80%' }}
        label="Percentual de acertos por semana, em questões inéditas e repetidas"
        fmt={pct}
        hint="Toque em uma semana para ver os números. A linha que vale é a das inéditas."
        series={[
          { t: 'Inéditas', v: rows.map((x) => rt(x.fok, x.fn)) },
          { t: 'Repetidas', v: rows.map((x) => rt(x.rok, x.rn)), soft: true },
        ]}
        data={rows.map((x) => ({
          k: x.w,
          x: brShort(x.w),
          tip: `Semana de ${brShort(x.w)}: ${[x.fn && `${pct(x.fok / x.fn)} em ${x.fn} inéditas`, x.rn && `${pct(x.rok / x.rn)} em ${x.rn} repetidas`].filter(Boolean).join(', ') || 'sem questões'}`,
        }))}
      />
    </Card>
  );
}

/** Domínio médio de cada disciplina em foco com evidência suficiente. */
export function subjectRank(m: Model) {
  const by = new Map<string, { w: number; s: number; n: number }>();
  for (const x of m.by.values()) {
    if (x.m === null || !x.w) continue;
    const r = by.get(x.l.s) ?? { w: 0, s: 0, n: 0 };
    const w = (x.w + 0.001) * Math.min(1, x.ev / 3);
    r.w += w;
    r.s += w * x.m;
    r.n += x.n;
    by.set(x.l.s, r);
  }
  return [...by].filter(([, r]) => r.n >= 5).map(([s, r]) => ({ s, v: r.s / r.w, n: r.n })).sort((a, b) => b.v - a.v);
}
function Subjects({ m }: { m: Model }) {
  const xs = subjectRank(m);
  const k = Math.min(3, Math.floor(xs.length / 2));
  const row = (x: (typeof xs)[number], low: boolean): ReactNode => <Meter key={x.s} t={subjectOf(x.s).t} v={x.v} href={trainSubject(x.s)} tone={low ? (x.v < 0.6 ? 'reforcar' : 'consolidar') : x.v >= 0.8 ? 'dominado' : 'consolidar'} />;
  return (
    <Card t="Disciplinas" link={['Ver todas', '/desempenho?ver=disciplinas']}>
      {k ? (
        <>
          <h3>Melhor domínio</h3>
          {xs.slice(0, k).map((x) => row(x, false))}
          <h3>Pior domínio</h3>
          {xs
            .slice(-k)
            .reverse()
            .map((x) => row(x, true))}
          <p className="sm dim">Toque em uma disciplina para treinar 10 questões dela.</p>
        </>
      ) : (
        <p className="dim">Responda a questões de pelo menos duas disciplinas para comparar.</p>
      )}
    </Card>
  );
}

function Habit({ m, r }: { m: Model; r: Routine }) {
  const ds = days();
  const t = today();
  const cal = Array.from({ length: 28 }, (_, i) => addDays(t, i - 27 + ((7 - new Date().getDay()) % 7)));
  return (
    <Card t="Rotina">
      <div className="dias" role="img" aria-label="Dias estudados nas últimas quatro semanas">
        {cal.map((d) => {
          const x = ds.get(d);
          const min = (x?.sec ?? 0) / 60;
          const goal = m.s.week[new Date(d + 'T12:00').getDay()] || 60;
          // antes do começo da contagem, o dia aparece apagado: nem cumprido, nem perdido
          if (m.s.start && d < m.s.start)
            return (
              <span key={d} className={'antes' + (d === t ? ' agora' : '')} title={`${br(d)}: antes do começo da contagem`}>
                {Number(d.slice(8))}
              </span>
            );
          return (
            <span key={d} className={(min >= goal ? 'v2' : min >= 10 || (x?.q ?? 0) >= 10 ? 'v1' : '') + (d === t ? ' agora' : d > t ? ' futuro' : '')} title={`${br(d)}: ${hm(min)}, ${x?.q ?? 0} questões`}>
              {Number(d.slice(8))}
            </span>
          );
        })}
      </div>
      {r.planned > 2 && (
        <p className="sm">
          Você estudou em {r.kept} dos {r.planned} dias previstos na agenda. <span className="dim">Verde cheio é meta cumprida; folga não quebra a sequência.</span>
        </p>
      )}
    </Card>
  );
}

export function TimeCard({ top = 5 }: { top?: number }) {
  const [span, setSpan] = useState(30);
  const t = timeBySubject(span);
  if (!t.total) return null;
  const head = t.rows.slice(0, top);
  const rest = t.rows.slice(top).reduce((a, [, n]) => a + n, 0);
  const max = Math.max(head[0]?.[1] ?? 1, rest);
  return (
    <section className="caixa stack">
      <header className="caixa-t">
        <h2>Tempo por disciplina</h2>
        {!t.ever && (
          <select className="mini" aria-label="Período" value={span} onChange={(e) => setSpan(Number(e.target.value))}>
            <option value={7}>7 dias</option>
            <option value={30}>30 dias</option>
            <option value={365}>Tudo</option>
          </select>
        )}
      </header>
      {head.map(([s, n]) => (
        <Meter key={s} t={subjectOf(s).t} v={n / max} val={hm(n / 60)} sub={pct(n / t.total)} />
      ))}
      {rest > 0 && <Meter t={`Outras ${t.rows.length - top}`} v={rest / max} val={hm(rest / 60)} sub={pct(rest / t.total)} tone="neutro" />}
      {t.ever && <p className="sm dim">Tempo de aula e revisão desde o começo. O registro por período, com questões e simulados, começa agora.</p>}
    </section>
  );
}

function Mocks({ m }: { m: Model }) {
  const xs = sims().slice(-4).reverse();
  const e = m.exams[0];
  const rd = ready(e, m);
  const prev = xs.slice(1).filter((x) => x.e === xs[0]?.e);
  return (
    <Card t="Simulados" link={['Fazer um', '/simulados']}>
      {xs.length ? (
        <>
          {xs.map((x) => (
            <Meter key={x.id} t={x.t} sub={brShort(iso(new Date(x.end)))} v={x.score} href={`/resultado/${x.id}`} />
          ))}
          {prev.length > 0 && (
            <p className="sm">
              <Delta d={xs[0].score - prev.reduce((a, x) => a + x.score, 0) / prev.length}>no último sobre a média dos anteriores</Delta>
            </p>
          )}
        </>
      ) : (
        <p className="dim sm">Nenhum simulado ainda. O primeiro vale a pena depois de umas 12 aulas.</p>
      )}
      <a className="prep" href="#/desempenho">
        <span className="grow">
          <b>Preparação para {e.curto}</b>
          <span className="dim sm">Nota estimada hoje, com confiança {rd.trust}</span>
        </span>
        <b className="num">
          {pct(rd.lo)} a {pct(rd.hi)}
        </b>
      </a>
    </Card>
  );
}
