import { subjectOf } from '../content';
import { Bar, Icon, Selo, pct } from '../components/ui';
import { addDays, br, hm, longDate, today } from '../lib/dates';
import { days, forecast, guide, model, streak, weakLessons, type GuideItem } from '../lib/engine';
import { loadSession } from '../lib/session';
import { useVersion } from '../lib/store';
import { useNet } from '../lib/api';

const ACT: Record<GuideItem['kind'], string> = {
  reforco: 'Reforçar',
  revisao: 'Revisar',
  erros: 'Refazer',
  aula: 'Estudar',
  treino: 'Treinar',
  simulado: 'Abrir',
  etapa: 'Começar',
  nivel: 'Fazer teste',
};

export default function Hoje() {
  useVersion();
  const net = useNet();
  const m = model();
  const g = guide(m);
  const f = forecast(m);
  const ses = loadSession();
  const ds = days();
  const weak = weakLessons(m).slice(0, 4);
  const doneN = m.order.filter((x) => x.done).length;
  const [first, ...rest] = g.items;
  const firstLesson = first?.kind === 'aula' ? m.by.get(first.href.slice(6)) : undefined;
  const cal = Array.from({ length: 28 }, (_, i) => addDays(today(), i - 27 + ((7 - new Date().getDay()) % 7)));

  return (
    <main className="main">
      <header className="cab">
        <div className="grow">
          <h1>Guia de hoje</h1>
          <p>
            {longDate(today())[0].toUpperCase() + longDate(today()).slice(1)}. {g.goal ? `${g.done} de ${g.goal} minutos da sua meta.` : 'Dia livre na sua agenda: revise se quiser.'}
          </p>
        </div>
        <a className="ico" href="#/busca" aria-label="Buscar no material">
          <Icon n="busca" />
        </a>
      </header>
      {net.checked && net.status && !net.status.authed && (
        <p className="aviso" style={{ marginBottom: 16 }}>
          {net.status.setup ? 'O servidor está sem a variável APP_PASSWORD. ' : 'Entre com a senha para guardar o progresso no servidor. '}
          <a href="#/ajustes">Abrir ajustes</a>
        </p>
      )}
      <div className="hoje">
        <section>
          {ses && (
            <div className="aviso row wrap" style={{ marginBottom: 12 }}>
              <span className="grow">
                {ses.t}: parado na questão {ses.i + 1} de {ses.ids.length}.
              </span>
              <a className="btn mini" href="#/sessao/atual">
                Continuar
              </a>
            </div>
          )}
          {g.goal > 0 && (
            <div style={{ marginBottom: 14 }}>
              <Bar v={g.done / g.goal} label={`${g.done} de ${g.goal} minutos`} />
            </div>
          )}
          {first && (
            <div className="guia-1">
              {firstLesson && (
                <div style={{ width: 160, flex: 'none' }}>
                  <Selo x={firstLesson} atual />
                </div>
              )}
              <div className="grow">
                <h2>{first.t}</h2>
                <p className="dim">
                  {first.s ? subjectOf(first.s).t + '. ' : ''}
                  {first.sub}. Cerca de {hm(first.min)}.
                </p>
                <a className="btn p" href={'#' + first.href}>
                  {ACT[first.kind]}
                </a>
              </div>
            </div>
          )}
          {rest.length > 0 && (
            <div className="form">
              {rest.map((i) => (
                <a className="ln" key={i.href + i.kind} href={'#' + i.href}>
                  <i className={'cor ' + (i.s ? subjectOf(i.s).ink : '')} />
                  <span className="grow">
                    <b>{i.t}</b>
                    <span className="dim sm">{i.sub}</span>
                  </span>
                  <span className="min num">{hm(i.min)}</span>
                </a>
              ))}
            </div>
          )}
          {!first && <p className="caixa">Você fez tudo o que havia para hoje. Se sobrar tempo, resolva um simulado.</p>}
        </section>

        <aside className="stack">
          <div className="caixa stack">
            <div className="row">
              <span className="grande num">{Math.max(0, f.daysLeft)}</span>
              <span className="dim sm">
                dias até {br(m.s.date)},
                <br />
                data estimada da prova
              </span>
            </div>
            <Bar v={m.order.length ? doneN / m.order.length : 0} label="Trilha concluída" />
            <p className="sm">
              {doneN} de {m.order.length} aulas carimbadas.{' '}
              {f.end && f.slack !== null && (f.slack >= 21 ? <>Neste ritmo, você termina em {br(f.end)}, com {f.slack} dias para revisar.</> : <>Para terminar três semanas antes da prova, estude {hm(f.need)} por semana (hoje: {hm(f.perDay * 7)}).</>)}
            </p>
            <a className="sm" href="#/ajustes">
              Mudar data, horas ou concursos
            </a>
          </div>
          {weak.length > 0 && (
            <div className="caixa stack">
              <h3>Onde você perde mais pontos</h3>
              {weak.map((x) => (
                <a key={x.l.id} href={`#/aula/${x.l.id}`} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
                  <span className="row sm">
                    <span className="grow">{x.l.t}</span>
                    <b className="num">{pct(x.m!)}</b>
                  </span>
                  <Bar v={x.m!} min={0.7} />
                </a>
              ))}
            </div>
          )}
          <div className="caixa stack">
            <h3>{streak(ds) ? `${streak(ds)} ${streak(ds) === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Quatro semanas'}</h3>
            <div className="dias" role="img" aria-label="Dias estudados nas últimas quatro semanas">
              {cal.map((d) => {
                const x = ds.get(d);
                const min = (x?.sec ?? 0) / 60;
                return (
                  <span key={d} className={(min >= (g.goal || 60) ? 'v2' : min >= 10 || (x?.q ?? 0) >= 10 ? 'v1' : '') + (d === today() ? ' agora' : '')} title={`${br(d)}: ${hm(min)}, ${x?.q ?? 0} questões`} style={d > today() ? { opacity: 0.35 } : undefined}>
                    {Number(d.slice(8))}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="caixa stack">
            <h3>Situação dos concursos</h3>
            {m.exams.map((e) => (
              <p key={e.id} className="sm">
                <b>{e.curto}.</b> {e.situacao}
              </p>
            ))}
            <a className="sm" href="#/edital">
              Abrir os editais
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
