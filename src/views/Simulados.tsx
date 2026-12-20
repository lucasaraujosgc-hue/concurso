import { useState } from 'react';
import { Roseta, Vinheta } from '../components/art';
import { Chart } from '../components/charts';
import { da, face } from '../components/Foco';
import { Bar, Cab, Card, Chips, SubNav, pct } from '../components/ui';
import { bankDocs } from '../lib/bank';
import { br, brShort, hm, iso } from '../lib/dates';
import { examList, model, qDoc } from '../lib/engine';
import { go } from '../lib/router';
import type { SimDoc } from '../lib/session';
import { list, useVersion } from '../lib/store';

export default function Simulados() {
  useVersion();
  const m = model();
  const exams = examList(m);
  const [id, setId] = useState(exams[0]?.id ?? '');
  const e = exams.find((x) => x.id === id) ?? exams[0];
  const total = e?.subjects.reduce((a, d) => a + d.q, 0) ?? 0;
  const [n, setN] = useState(30);
  const [so, setSo] = useState(false);
  const size = Math.min(n || total, total);
  const time = e ? (e.parts.reduce((a, p) => a + p.time, 0) || total * 3) * (size / (total || 1)) : 0;
  const past = list<SimDoc>('sim:').sort((a, b) => b[1].end - a[1].end);
  const line = past.filter(([, d]) => d.kind === 'prova' && d.e === e?.id).reverse().slice(-12);
  const lessons = new Set(e?.subjects.flatMap((s) => s.topics.flatMap((t) => t.l)));
  const provas = bankDocs()
    .map(([k, d]) => {
      const id = k.slice(5);
      const n = d.qs.filter((q) => m.qById.has(`${id}.${q.n}`)).length;
      const last = past.find(([, x]) => x.e === `banco.${id}`)?.[1];
      return { id, t: d.t, n, last };
    })
    .filter((p) => p.n >= 5)
    .sort((a, z) => a.t.localeCompare(z.t));
  const fresh = m.questions.filter((q) => q.l && lessons.has(q.l) && !qDoc(q.id).h).length;
  return (
    <main className="main">
      <SubNav at="/simulados" />
      <Cab t="Simulados">Prova cronometrada, na proporção e com os mínimos do edital. A correção sai no fim, por disciplina.</Cab>
      <div className="dois solto">
        {e && (
          <section className={'agora-c inteira bloco-cor ' + face(e.id)[1]}>
            <Roseta />
            <div className="stack">
              <div className="row">
                <h2 className="grow">Simulado {da(e)}</h2>
                <Vinheta s={face(e.id)[0]} />
              </div>
              {exams.length > 1 && <Chips label="Concurso" v={e.id} set={setId} items={exams.map((x) => [x.id, x.curto])} />}
              <Chips
                label="Tamanho"
                v={n}
                set={setN}
                items={[
                  [30, '30 questões'],
                  [60, '60 questões'],
                  [0, `Completo (${total})`],
                ]}
              />
              <label className="check">
                <input type="checkbox" checked={so} onChange={(ev) => setSo(ev.target.checked)} />
                <span>
                  Só assuntos que já estudei
                  <span className="sm por" style={{ display: 'block' }}>
                    Bom para treinar tempo. Não entra no indicador de preparação.
                  </span>
                </span>
              </label>
              <div className="acao">
                <button className="btn claro" onClick={() => go(`/sessao/prova/${e.id}?n=${size}${so ? '&so=1' : ''}&novo=${Date.now().toString(36)}`)}>
                  Começar
                </button>
                <span>
                  {size} questões em {hm(time)}
                </span>
              </div>
              <p className="sm por">
                {fresh >= size ? `Há ${fresh} questões inéditas para este edital, e elas vêm primeiro.` : `Restam ${fresh} questões inéditas para este edital: parte da prova vai repetir. Importe provas para medir melhor.`} Modelo: {e.base}
              </p>
            </div>
          </section>
        )}
        <div className="col">
          {line.length >= 2 && (
            <Card t={`Evolução: ${e!.curto}`}>
              <Chart
                kind="line"
                max={1}
                h={170}
                table={false}
                label="Nota em cada simulado"
                fmt={pct}
                hint="Toque em um simulado para ver a nota."
                series={[{ t: 'Nota', v: line.map(([, d]) => d.score) }]}
                data={line.map(([k, d]) => ({ k, x: brShort(iso(new Date(d.end))), tip: `${br(iso(new Date(d.end)))}: ${pct(d.score)} em ${d.ids.length} questões${d.so ? ', só assuntos estudados' : ''}` }))}
              />
            </Card>
          )}
          <Card t="Provas da banca, na íntegra">
            {provas.length ? (
              <div className="stack">
                <p className="dim">A prova como caiu: mesma ordem de questões e de alternativas, 3 minutos por questão.</p>
                {provas.map((p) => (
                  <div key={p.id} className="row wrap">
                    <span className="grow" style={{ minWidth: 180 }}>
                      {p.t}
                      <span className="sm dim" style={{ display: 'block' }}>
                        {p.n} questões{p.last ? `, última vez ${pct(p.last.score)}` : ''}
                      </span>
                    </span>
                    <button className="btn mini" onClick={() => go(`/sessao/prova/banco.${p.id}?novo=${Date.now().toString(36)}`)}>
                      {p.last ? 'Refazer' : 'Fazer'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="dim">
                Traga as provas oficiais da FGV em <a href="#/importar">Importar</a>: elas aparecem aqui para você refazer com cronômetro.
              </p>
            )}
          </Card>
          <Card t="Teste de nivelamento">
            <p className="dim">Três questões por disciplina, para medir o ponto de partida. O resultado calibra o treino e mostra quais aulas você pode marcar como já sabidas.</p>
            <a className="btn" href="#/sessao/nivel">
              Fazer o nivelamento
            </a>
          </Card>
        </div>
      </div>
      <h2 style={{ margin: '28px 0 12px' }}>Resultados</h2>
      {past.length ? (
        <div className="form">
          {past.map(([k, d]) => (
            <a className="ln" key={k} href={`#/resultado/${k.slice(4)}`}>
              <span className="grow">
                <b>{d.t}</b>
                <span className="dim sm">
                  {br(iso(new Date(d.end)))}, {d.ids.length} questões em {hm(d.used / 60)}
                </span>
              </span>
              <span className="so-tab" style={{ width: 120 }}>
                <Bar v={d.score} />
              </span>
              <b className="num" style={{ width: 52, textAlign: 'right' }}>
                {pct(d.score)}
              </b>
            </a>
          ))}
        </div>
      ) : (
        <p className="dim">Seus simulados e avaliações de etapa aparecem aqui.</p>
      )}
    </main>
  );
}
