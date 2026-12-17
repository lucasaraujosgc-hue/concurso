import { useMemo, useState, type ReactNode } from 'react';
import { subjectOf } from '../content';
import { Chart } from '../components/charts';
import { Bar, Card, Chips, Cupom, Delta, Icon, KIND_ICON, Meter, MixBar, MixKey, Selo, pct, useMedia } from '../components/ui';
import { useNet } from '../lib/api';
import { alerts, recommend, resume, trainSubject } from '../lib/coach';
import { addDays, br, brShort, hm, iso, longDate, today } from '../lib/dates';
import { days, dueErrors, dueReviews, examState, forecast, guide, hits, model, ready, routine, sims, spreadBacklog, timeBySubject, weekKey, type GuideItem, type Model, type Routine } from '../lib/engine';
import { trend } from '../lib/report';
import { toast } from '../lib/router';
import { loadSession } from '../lib/session';
import { useVersion } from '../lib/store';

const ACT: Record<GuideItem['kind'], string> = { reforco: 'Reforçar', revisao: 'Revisar', erros: 'Refazer', aula: 'Estudar', treino: 'Treinar', simulado: 'Escolher simulado', etapa: 'Começar', nivel: 'Fazer teste' };
const TYPE: Record<GuideItem['kind'], string> = { reforco: 'Reforço', revisao: 'Revisão', erros: 'Questões', aula: 'Aula', treino: 'Questões', simulado: 'Simulado', etapa: 'Avaliação', nivel: 'Teste' };

export default function Painel() {
  useVersion();
  const net = useNet();
  const m = model();
  const g = guide(m);
  const f = forecast(m);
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
  return (
    <main className="main">
      <header className="cab">
        <div className="grow">
          <h1>Painel</h1>
          <p>
            {day[0].toUpperCase() + day.slice(1)}. {f.daysLeft >= 0 ? `${f.daysLeft === 0 ? 'A prova é hoje' : f.daysLeft === 1 ? 'Falta 1 dia' : `Faltam ${f.daysLeft} dias`} para ${br(m.s.date)}, data estimada da prova.` : ''}
          </p>
        </div>
        <a className="ico" href="#/busca" aria-label="Buscar no material">
          <Icon n="busca" />
        </a>
      </header>
      {net.checked && net.status && !net.status.authed && (
        <p className="aviso" style={{ marginBottom: 14 }}>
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
      {act && <Alerts m={m} narrow={narrow} />}

      <div className="painel-g">
        {act && (
          <div className="col">
            {back && !same && (
              <a className="retoma" href={'#' + back.href}>
                <Icon n="marcador" />
                <span className="grow">
                  <b>Retomar: {back.t}</b>
                  <span className="dim sm">{back.sub}</span>
                </span>
                <span className="btn mini">Continuar</span>
              </a>
            )}
            <Next g={first} extra={g.extra} m={m} />
            {narrow && <Goals r={r} />}
            {rest.length > 0 && <Later g={g} rest={rest} />}
            {narrow && <Pending m={m} />}
            {started && <Priorities m={m} />}
          </div>
        )}
        <div className="col">
          {!narrow && <Goals r={r} />}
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

function Later({ g, rest }: { g: ReturnType<typeof guide>; rest: GuideItem[] }) {
  const n = g.later;
  const left = [n.reviews && `${n.reviews} ${n.reviews === 1 ? 'revisão' : 'revisões'}`, n.errors && `${n.errors} questões do caderno de erros`].filter(Boolean).join(' e ');
  return (
    <section className="bloco">
      <header className="caixa-t">
        <h2>{g.extra ? 'Se quiser seguir' : 'Depois, ainda hoje'}</h2>
        <span className="dim sm num">{hm(rest.reduce((a, i) => a + i.min, 0))}</span>
      </header>
      <div className="form">
        {rest.map((i) => (
          <a className="ln" key={i.kind + i.id} href={'#' + i.href}>
            <span className={'figura ' + (i.s ? subjectOf(i.s).ink : '')}>
              <Icon n={KIND_ICON[i.kind]} />
            </span>
            <span className="grow">
              <b>{i.t}</b>
              <span className="dim sm">
                {i.s && i.kind !== 'aula' ? `${TYPE[i.kind]}. ` : ''}
                {i.why}
              </span>
            </span>
            <span className="min num">{hm(i.min)}</span>
          </a>
        ))}
      </div>
      <p className="sm dim">
        {g.note} {split(g.mix)}
        {left && ` Fica para os próximos dias, sem acumular hoje: ${left}.`}
      </p>
    </section>
  );
}

function Goals({ r }: { r: Routine }) {
  const behind = r.week.goal > 0 && r.week.due > 0 && r.week.done < r.week.due;
  return (
    <Card t="Metas" link={['Ajustar', '/ajustes']}>
      <Goal t="Hoje" done={r.day.done} goal={r.day.goal} empty="Dia livre na sua agenda" />
      <Goal t="Semana" done={r.week.done} goal={r.week.goal} at={r.week.goal && r.week.due ? r.week.due / r.week.goal : undefined} empty="Sem meta definida" />
      <p className="sm dim">
        {hm(r.month)} estudados neste mês.{behind ? ' O traço marca onde a semana deveria estar hoje.' : ''}
      </p>
    </Card>
  );
}

const split = (mix: Record<'a' | 'r' | 't' | 'p', number>) => {
  const xs = (
    [
      ['a', 'teoria'],
      ['r', 'revisão'],
      ['t', 'questões'],
      ['p', 'simulado'],
    ] as const
  )
    .filter(([k]) => mix[k] >= 0.05)
    .map(([k, t]) => `${pct(mix[k])} ${t}`);
  return xs.length > 1 ? `O dia está dividido em ${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}.` : '';
};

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

/** A próxima atividade, com tipo, disciplina, assunto, duração e o motivo. */
function Next({ g, extra, m }: { g?: GuideItem; extra: boolean; m: Model }) {
  if (!g)
    return (
      <section className="guia-1">
        <div className="grow">
          <h2>Tudo feito por hoje</h2>
          <p className="dim">Nenhuma revisão vencida e nenhuma aula pendente. Se sobrar tempo, resolva um simulado.</p>
          <a className="btn" href="#/simulados">
            Ver simulados
          </a>
        </div>
      </section>
    );
  const les = g.kind === 'aula' ? m.by.get(g.id) : undefined;
  const kind = g.kind === 'aula' ? (g.reading ? 'Continuar a aula' : 'Aula nova') : TYPE[g.kind];
  return (
    <section className="guia-1" aria-label="Próxima atividade">
      <div className="selo-g">{les ? <Selo x={les} atual /> : <Cupom kind={g.kind} t={TYPE[g.kind]} min={g.min} s={g.s} />}</div>
      <div className="grow">
        <p className="sm tipo">
          {!extra ? 'Próxima atividade: ' : m.s.week[new Date().getDay()] ? 'Meta de hoje cumprida. Se quiser seguir: ' : 'Dia livre na sua agenda. Se quiser estudar: '}
          <b>
            {kind}
            {g.s ? ` de ${subjectOf(g.s).t}` : ''}
          </b>
        </p>
        <h2>{g.t}</h2>
        <p className="dim">
          {g.why}. {g.part ? `Cabem ${hm(g.min)} hoje: pode parar no meio, a página fica marcada.` : `Cerca de ${hm(g.min)}.`}
        </p>
        <a className="btn p" href={'#' + g.href}>
          {g.reading ? 'Continuar' : ACT[g.kind]}
        </a>
      </div>
    </section>
  );
}

function Goal({ t, done, goal, at, empty }: { t: string; done: number; goal: number; at?: number; empty: string }) {
  return goal ? (
    <div className="meta-l">
      <p className="row">
        <span className="grow">{t}</span>
        <span className="num">
          <b>{hm(done)}</b> <span className="dim sm">de {hm(goal)}</span>
        </span>
      </p>
      <Bar v={done / goal} min={at && at < 1 && at > 0 && done < goal ? at : undefined} label={`${t}: ${hm(done)} de ${hm(goal)}`} />
    </div>
  ) : (
    <p className="row">
      <span className="grow">{t}</span>
      <span className="dim sm">{done ? hm(done) : empty}</span>
    </p>
  );
}

function Pending({ m }: { m: Model }) {
  const due = dueReviews(m);
  const late = due.filter((x) => x.late > 0).length;
  const reinf = m.order.filter((x) => x.d.st === 'reforco').length;
  const er = dueErrors(m).length;
  const rows: [string, number, string, boolean][] = [
    ['Revisões para hoje', due.length - late, '/revisao', false],
    ['Revisões atrasadas', late, '/revisao', late > 0],
    ['Aulas em reforço', reinf, '/revisao', false],
    ['Questões do caderno de erros', er, '/sessao/erros', false],
  ];
  if (!rows.some((r) => r[1])) return null;
  return (
    <Card t="Pendências" link={['Abrir revisão', '/revisao']}>
      <div className="pend">
        {rows.map(([t, n, h, red]) => (
          <a key={t} href={'#' + h} className={red ? 'r' : ''}>
            <b className="num">{n}</b>
            <span className="sm">{t}</span>
          </a>
        ))}
      </div>
    </Card>
  );
}

/** Estudado e dominado são duas contas: a barra mostra as duas em cada concurso. */
function Syllabus({ m }: { m: Model }) {
  return (
    <Card t="Edital" link={['Abrir', '/edital']}>
      <div className="ed-c">
        <p className="sm dim">
          <span />
          <span>Estudado</span>
          <span>Dominado</span>
        </p>
        {m.exams.slice(0, 3).map((e) => {
          const { all } = examState(e, m);
          return (
            <a key={e.id} href={`#/edital/${e.id}`}>
              <b>{e.curto}</b>
              <span className="num">{pct(all.cover)}</span>
              <b className="num">{pct(all.dom)}</b>
              <MixBar mix={all.mix} />
            </a>
          );
        })}
      </div>
      <MixKey />
      <p className="sm dim">Dominado é 80% ou mais, em quatro questões diferentes e em dois dias diferentes. Tudo pesa conforme a prova.</p>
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

/** Domínio médio de cada disciplina com evidência suficiente. */
export function subjectRank(m: Model) {
  const by = new Map<string, { w: number; s: number; n: number }>();
  for (const x of m.by.values()) {
    if (x.m === null || x.l.s === 'met') continue;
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
      <p className="row wrap">
        <span className="grande num">{r.streak}</span>
        <span className="dim sm">
          {r.streak === 1 ? 'dia seguido' : 'dias seguidos'} de estudo.
          <br />
          Folga da agenda não quebra a conta.
        </span>
      </p>
      <div className="dias" role="img" aria-label="Dias estudados nas últimas quatro semanas">
        {cal.map((d) => {
          const x = ds.get(d);
          const min = (x?.sec ?? 0) / 60;
          const goal = m.s.week[new Date(d + 'T12:00').getDay()] || 60;
          return (
            <span key={d} className={(min >= goal ? 'v2' : min >= 10 || (x?.q ?? 0) >= 10 ? 'v1' : '') + (d === t ? ' agora' : '')} title={`${br(d)}: ${hm(min)}, ${x?.q ?? 0} questões`} style={d > t ? { opacity: 0.35 } : undefined}>
              {Number(d.slice(8))}
            </span>
          );
        })}
      </div>
      {r.planned > 2 && (
        <p className="sm">
          Regularidade: você estudou em {r.kept} dos {r.planned} dias previstos na agenda ({pct(r.kept / r.planned)}). <span className="dim">Verde cheio é meta do dia cumprida.</span>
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
