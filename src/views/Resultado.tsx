import { useState } from 'react';
import { editalById, lessonById } from '../content';
import { Bar, Cab, Card, Delta, Html, Icon, Meter, pct } from '../components/ui';
import { gist } from '../lib/bank';
import { remedy } from '../lib/coach';
import { br, hm, iso } from '../lib/dates';
import { model, qDoc, sims } from '../lib/engine';
import { analyse, type SimOut } from '../lib/report';
import type { SimDoc } from '../lib/session';
import { get, useVersion } from '../lib/store';
import { Alternatives, ConfTable, Origin, Problem, Reason, clock } from './Sessao';

export default function Resultado({ id }: { id: string }) {
  useVersion();
  const d = get<SimDoc>(`sim:${id}`);
  const [only, setOnly] = useState(true);
  const m = model();
  if (!d) return <div className="vazio">Resultado não encontrado.</div>;
  const e = d.e ? editalById.get(d.e) : undefined;
  const parts = e
    ? e.parts
        .map((p) => {
          const xs = d.secs.filter((s) => s.part === p.id);
          const max = xs.reduce((a, s) => a + s.n * s.p, 0);
          const pts = xs.reduce((a, s) => a + s.ok * s.p, 0);
          return { p, v: max ? pts / max : 0, max };
        })
        .filter((x) => x.max)
    : [];
  const miss = d.secs.filter((s) => s.miss > 0);
  const a = analyse({ q: d.ids.map((q) => ({ id: q, n: m.qById.get(q)?.n ?? 2, l: m.qById.get(q)?.l })), ans: d.ans, conf: d.conf, sec: d.sec, rep: d.rep });
  const before = sims([d.kind]).filter((x) => x.e === d.e && x.end < d.end && (d.kind !== 'etapa' || x.t === d.t));
  const avg = before.length ? before.reduce((s, x) => s + x.score, 0) / before.length : null;
  const rows = d.ids.map((q, i) => ({ q: m.qById.get(q), a: d.ans[i], i })).filter((x) => x.q && (!only || x.a !== 0));
  return (
    <main className="main">
      <Cab t={d.t}>
        {br(iso(new Date(d.end)))}. {a.ok} certas de {d.ids.length}
        {a.blank ? `, ${a.blank} em branco` : ''}, em {hm(d.used / 60)}.{d.so ? ' Feito só com assuntos já estudados.' : ''}
      </Cab>
      <div className="dois solto">
        <div className="col">
          <section className="caixa stack">
            <p className="row wrap">
              <span className="grande num">{pct(d.score)}</span>
              <span className="dim">de acertos</span>
              {avg !== null && <Delta d={d.score - avg}>sobre a média dos anteriores</Delta>}
            </p>
            {parts.map(({ p, v }) => (
              <div key={p.id}>
                <Meter t={p.t} v={v} min={p.min / 100 || undefined} tone={p.min && v * 100 < p.min ? 'reforcar' : undefined} />
                {p.min > 0 && (
                  <p className="sm" style={{ color: v * 100 >= p.min ? 'var(--fiscal)' : 'var(--carimbo)' }}>
                    {v * 100 >= p.min ? `Acima do mínimo de ${p.min}%.` : `Abaixo do mínimo de ${p.min}%: aqui você seria eliminado.`}
                  </p>
                )}
              </div>
            ))}
            {miss.length > 0 && <p className="sm dim">O banco ainda não tinha questões suficientes de: {miss.map((s) => `${s.t} (faltaram ${s.miss})`).join(', ')}. Importe provas para completar.</p>}
          </section>
          <section className="caixa">
            <table className="lista-d sm">
              <thead>
                <tr>
                  <th>{d.kind === 'etapa' ? 'Aula' : 'Disciplina'}</th>
                  <th className="n">Acertos</th>
                  <th style={{ width: '34%' }} />
                </tr>
              </thead>
              <tbody>
                {[...d.secs]
                  .filter((s) => s.n)
                  .sort((x, y) => x.ok / x.n - y.ok / y.n)
                  .map((s) => (
                    <tr key={s.t + s.part}>
                      <td>{s.t}</td>
                      <td className="n">
                        {s.ok} de {s.n}
                      </td>
                      <td>
                        <Bar v={s.ok / s.n} tone={s.ok / s.n < 0.6 ? 'reforcar' : undefined} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
        </div>
        <div className="col">
          <Reading d={d} a={a} />
          <Next id={id} d={d} a={a} />
        </div>
      </div>

      <div className="row wrap" style={{ margin: '28px 0 12px' }}>
        <h2 className="grow">Correção</h2>
        <label className="check">
          <input type="checkbox" checked={only} onChange={(ev) => setOnly(ev.target.checked)} />
          Só as que errei
        </label>
      </div>
      {only && rows.length > 0 && <p className="sm dim" style={{ marginBottom: 12 }}>Abra cada erro e marque o motivo. É o que transforma o simulado em plano de estudo.</p>}
      {rows.map(({ q, a: r, i }) => (
        <details className="disc" key={q!.id}>
          <summary>
            <span className="bolha" style={{ color: r === 0 ? 'var(--fiscal)' : 'var(--carimbo)', borderColor: 'currentColor' }}>
              {i + 1}
            </span>
            <span className="grow sm">
              {gist(q!.q, 150)}
              <span className="dim" style={{ display: 'block' }}>
                {[r === null && 'Em branco', d.conf?.[i] === 2 && r !== 0 && r !== null && 'Você marcou certeza', d.conf?.[i] === 0 && 'No chute', d.rep?.[i] ? 'Repetida' : d.rep && 'Inédita', r !== 0 && qDoc(q!.id).why && 'Motivo marcado'].filter(Boolean).join('. ')}
              </span>
            </span>
            <Icon n="vai" />
          </summary>
          <div style={{ padding: '4px 16px 18px' }}>
            <Origin q={q!} />
            <Html className="enun" h={q!.q} />
            <Alternatives q={q!} ord={q!.a.map((_, k) => k)} chosen={r} shown cut={[]} />
            <div className="expl">
              {q!.x ? <Html h={q!.x} /> : <p>Esta prova não traz comentário. Confira na aula ligada ao assunto.</p>}
              {r !== 0 && r !== null && (
                <div style={{ marginTop: 12 }}>
                  <Reason id={q!.id} />
                </div>
              )}
              {q!.l && (
                <p style={{ marginTop: 10 }}>
                  <a href={`#/aula/${q!.l}`}>Abrir a aula: {lessonById.get(q!.l)?.t}</a>
                </p>
              )}
              <Problem id={q!.id} />
            </div>
          </div>
        </details>
      ))}
    </main>
  );
}

/** O que o número sozinho não mostra. */
function Reading({ d, a }: { d: SimDoc; a: SimOut }) {
  const say: string[] = [];
  if (a.solid !== null && a.luck) say.push(`${a.luck} ${a.luck === 1 ? 'acerto foi' : 'acertos foram'} no chute. Sem ${a.luck === 1 ? 'ele' : 'eles'}, a nota seria ${pct(a.solid)}.`);
  if (a.sure) say.push(`${a.sure} ${a.sure === 1 ? 'erro foi marcado' : 'erros foram marcados'} com certeza. São conceitos trocados: corrija primeiro.`);
  if (a.first && a.again && a.again.n >= 3 && a.first.n >= 3)
    say.push(`Nas ${a.first.n} inéditas você fez ${pct(a.first.ok / a.first.n)}; nas ${a.again.n} já vistas, ${pct(a.again.ok / a.again.n)}. A medida justa é a das inéditas.`);
  if (a.blank) say.push(`${a.blank} em branco. Se a prova não desconta erro, marque sempre alguma coisa.`);
  const easy = a.level[0];
  if (easy.n - easy.ok >= 2) say.push(`${easy.n - easy.ok} erros em questões fáceis: são os pontos mais baratos de recuperar.`);
  if (a.pace && a.pace.ok && a.pace.no) {
    const slow = a.pace.no > a.pace.ok * 1.4;
    const fast = a.pace.no < a.pace.ok * 0.7;
    say.push(`Tempo médio: ${clock(a.pace.ok)} nas certas e ${clock(a.pace.no)} nas erradas.${slow ? ' Você insistiu nas que não sabia: pule e volte no fim.' : fast ? ' Os erros vieram rápido demais: releia o comando antes de marcar.' : ''}`);
  }
  return (
    <Card t="Leitura do resultado">
      {say.length ? (
        <ul className="lidos">
          {say.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        <p className="dim">{d.conf ? 'Nada fora do comum neste simulado.' : 'Este simulado é anterior ao registro de confiança, de tempo e de questões repetidas, então a análise fica só nos acertos.'}</p>
      )}
      {d.conf?.some((c) => c !== null) ? (
        <ConfTable hits={d.ans.map((x, i) => ({ ok: x === 0, c: x === null ? null : d.conf![i] }))} />
      ) : (
        d.conf && <p className="sm dim">No próximo, marque a confiança de cada resposta: dá para separar o que é domínio do que é sorte.</p>
      )}
    </Card>
  );
}

/** Próximos passos: os assuntos que mais tiraram pontos, com a ação certa para cada um. */
function Next({ id, d, a }: { id: string; d: SimDoc; a: SimOut }) {
  const m = model();
  const worst = a.lessons
    .flatMap((r) => {
      const x = m.by.get(r.l);
      return x ? [{ ...r, x }] : [];
    })
    .sort((p, q) => q.no * (q.x.w + 0.004) - p.no * (p.x.w + 0.004))
    .slice(0, 5);
  const wrong = d.ans.filter((x) => x !== 0).length;
  return (
    <Card t="O que fazer agora">
      {wrong ? (
        <>
          <a className="btn p" href={`#/sessao/treino/sim.${id}?sim=${id}`}>
            {wrong === 1 ? 'Refazer o erro' : `Refazer os ${wrong} erros`}
          </a>
          <div className="form">
            {worst.map(({ x, no, n }) => {
              const go = x.studied ? remedy(x) : { act: 'Estudar', href: `/aula/${x.l.id}` };
              return (
                <div className="ln" key={x.l.id}>
                  <span className="grow">
                    <b>{x.l.t}</b>
                    <span className="dim sm">
                      {no} de {n} {n === 1 ? 'perdida' : 'perdidas'}
                      {x.m !== null ? `, domínio de ${pct(x.m)}` : ''}
                      {x.studied ? '' : '. Aula ainda não estudada'}
                    </span>
                  </span>
                  <a className="btn mini" href={'#' + go.href}>
                    {go.act}
                  </a>
                </div>
              );
            })}
          </div>
          <p className="sm dim">A ordem segue o peso de cada assunto na prova. No caderno de erros, as questões de assuntos estudados voltam a partir de amanhã; as outras esperam a aula.</p>
        </>
      ) : (
        <p>Tudo certo. Suba a régua: um simulado maior ou com a banca do seu concurso.</p>
      )}
    </Card>
  );
}
