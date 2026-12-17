import { useState } from 'react';
import { BANCAS, ORIGENS, SITUACAO, bancaName, lessonById, subjectOf } from '../content';
import type { Check, Origin } from '../content/types';
import { QuestionEditor, type Draft } from '../components/QuestionEditor';
import { Cab, Card, Chips, Icon, SubNav, pct } from '../components/ui';
import { bankDocs, editBank, gist, issues, type BankDoc, type BankQuestion } from '../lib/bank';
import { hits, model, report as flag, reported } from '../lib/engine';
import { report } from '../lib/report';
import { go, toast } from '../lib/router';
import { get, patch, put, useVersion } from '../lib/store';
import { BAD } from './Sessao';

const ORDER: Origin[] = ['fiscal', 'concurso', 'oab', 'importada', 'autoral'];

export default function Banco({ id }: { id: string }) {
  useVersion();
  if (id) return <Conferir k={`bank:${id}`} />;
  const m = model();
  const done = new Map(report(hits(m), (h) => h.o).map((r) => [r.k, r]));
  const rows = ORDER.map((o) => ({ o, qs: m.questions.filter((q) => q.o === o) })).filter((r) => r.qs.length);
  const bad = reported(m);
  const docs = bankDocs();
  return (
    <main className="main">
      <SubNav at="/banco" />
      <Cab t="Banco de questões">De onde vem cada questão e quanto você pode confiar nela. As marcadas com problema ficam fora do treino e das contas de domínio.</Cab>
      <Card>
        <div className="rola">
          <table className="lista-d sm">
            <thead>
              <tr>
                <th>Origem</th>
                <th className="n">Questões</th>
                <th className="n so-tab">Respondidas</th>
                <th className="n">Acerto em inéditas</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ o, qs }) => {
                const r = done.get(o);
                const years = qs.map((q) => q.year).filter((y): y is number => !!y);
                const checks = [...new Set(qs.map((q) => q.v!))].map((v: Check) => `${SITUACAO[v]}${new Set(qs.map((q) => q.v)).size > 1 ? `: ${qs.filter((q) => q.v === v).length}` : ''}`);
                return (
                  <tr key={o}>
                    <td>
                      <b>{ORIGENS[o]}</b>
                      <span className="dim" style={{ display: 'block' }}>
                        {o === 'autoral' ? 'Estilo ' : ''}
                        {[...new Set(qs.map((q) => bancaName(q.b)))].slice(0, 4).join(', ')}
                        {years.length ? `, ${Math.min(...years)}${Math.max(...years) !== Math.min(...years) ? ` a ${Math.max(...years)}` : ''}` : ''}. {checks.join('. ')}.
                      </span>
                    </td>
                    <td className="n">{qs.length}</td>
                    <td className="n so-tab">{r?.q ?? 0}</td>
                    <td className="n">{r?.fn ? pct(r.fok / r.fn) : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="sm dim">Autorais foram escritas com IA a partir da lei citada na explicação, sem gabarito de banca: servem para fixar. Para medir o nível da prova, importe provas reais.</p>
      </Card>

      <header className="caixa-t" style={{ margin: '24px 0 10px' }}>
        <h2>Provas importadas</h2>
        <a href="#/importar">Importar prova</a>
      </header>
      {docs.length ? docs.map(([k, d]) => <Doc key={k} k={k} d={d} />) : <p className="dim">Nenhuma ainda. Uma prova fiscal da sua banca vale mais que dezenas de questões avulsas.</p>}

      {bad.length > 0 && (
        <>
          <h2 style={{ margin: '24px 0 10px' }}>Fora do banco, por problema apontado</h2>
          <div className="form">
            {bad.map(({ q, why }) => (
              <div className="ln" key={q.id}>
                <span className="grow">
                  <b>{BAD[why] ?? why}</b>
                  <span className="dim sm">
                    {gist(q.q, 150)} <span>({q.l ? lessonById.get(q.l)?.t : q.s ? subjectOf(q.s).t : 'sem assunto'})</span>
                  </span>
                </span>
                <button className="btn mini" onClick={() => (flag(q.id, ''), toast('A questão voltou ao banco.'))}>
                  Devolver
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

const tally = (d: BankDoc) => {
  const live = d.qs.filter((q) => !q.off);
  const use = live.filter((q) => q.c >= 0);
  return { use: use.length, ok: use.filter((q) => q.v).length, warn: use.filter((q) => !q.v && issues(q).length).length, nula: live.length - use.length, off: d.qs.length - live.length };
};

function Doc({ k, d }: { k: string; d: BankDoc }) {
  const [edit, setEdit] = useState(false);
  const t = tally(d);
  return (
    <div className="caixa stack" style={{ marginBottom: 10 }}>
      <div className="row wrap">
        <div className="grow" style={{ minWidth: 220 }}>
          <h3>{d.t}</h3>
          <p className="sm dim">
            {bancaName(d.b)}
            {d.year ? `, ${d.year}` : ', sem ano'}. {ORIGENS[d.o ?? 'importada'].replace('Outros concursos', 'Outro concurso').replace('Importadas sem tipo', 'Tipo de prova não informado')}.
          </p>
          <p className="sm">
            {t.use} {t.use === 1 ? 'questão' : 'questões'}, {t.ok} {t.ok === 1 ? 'conferida' : 'conferidas'}
            {t.warn > 0 && (
              <>
                , <b>{t.warn} com sinal de erro de leitura</b>
              </>
            )}
            {t.nula > 0 && `, ${t.nula} ${t.nula === 1 ? 'anulada' : 'anuladas'} fora do treino`}
            {t.off > 0 && `, ${t.off} ${t.off === 1 ? 'retirada' : 'retiradas'}`}.
          </p>
        </div>
        <a className={'btn mini' + (t.ok < t.use ? ' p' : '')} href={`#/banco/${k.slice(5)}`}>
          {t.ok < t.use ? `Conferir ${t.use - t.ok}` : 'Abrir'}
        </a>
        <button className="btn mini" aria-expanded={edit} onClick={() => setEdit(!edit)}>
          Dados
        </button>
        <button className="ico" aria-label={`Excluir ${d.t}`} onClick={() => window.confirm(`Excluir "${d.t}"? As questões saem do banco; as respostas já dadas continuam guardadas.`) && put(k, { t: d.t, b: d.b, qs: [], del: 1 })}>
          <Icon n="lixo" />
        </button>
      </div>
      {edit && (
        <div className="dois">
          <label className="campo">
            <span>Nome da prova</span>
            <input type="text" value={d.t} onChange={(e) => patch(k, { t: e.target.value })} />
          </label>
          <div className="row">
            <label className="campo grow">
              <span>Tipo</span>
              <select value={d.o ?? ''} onChange={(e) => patch(k, { o: (e.target.value || undefined) as Origin | undefined })}>
                <option value="">Não informado</option>
                <option value="fiscal">Concurso fiscal</option>
                <option value="concurso">Outro concurso</option>
              </select>
            </label>
            <label className="campo grow">
              <span>Banca</span>
              <select value={d.b} onChange={(e) => patch(k, { b: e.target.value })}>
                {Object.entries(BANCAS)
                  .filter(([b]) => b !== 'oab')
                  .map(([b, n]) => (
                    <option key={b} value={b}>
                      {n}
                    </option>
                  ))}
              </select>
            </label>
            <label className="campo" style={{ width: 96 }}>
              <span>Ano</span>
              <input type="number" inputMode="numeric" value={d.year ?? ''} onChange={(e) => patch(k, { year: Number(e.target.value) || undefined })} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

type Show = 'conferir' | 'alerta' | 'todas';
/** Conferência de uma prova importada, uma questão por vez. */
function Conferir({ k }: { k: string }) {
  const d = get<BankDoc>(k);
  const [show, setShow] = useState<Show>('conferir');
  const [at, setAt] = useState(0);
  if (!d || d.del) return <div className="vazio">Prova não encontrada.</div>;
  const list = d.qs.filter((q) => (show === 'todas' ? true : !q.off && !q.v && q.c >= 0 && (show === 'conferir' || issues(q).length > 0)));
  const i = Math.min(at, Math.max(0, list.length - 1));
  const q = list[i] as BankQuestion | undefined;
  const t = tally(d);
  const save = (p: Partial<BankQuestion>, msg?: string) => {
    if (q) editBank(k, q.n, p);
    if (msg) toast(msg);
  };
  const change = (p: Partial<Draft>) => {
    if (!q) return;
    const { x, c, ...r } = p;
    // o texto de apoio é da prova: corrigir aqui corrige em todas as questões que o usam
    if (x !== undefined && q.x !== undefined) patch(k, { xs: d.xs?.map((y, j) => (j === q.x ? x : y)) });
    if (Object.keys(r).length || c !== undefined) editBank(k, q.n, { ...r, ...(c === undefined || c === null ? {} : { c }) });
  };
  const warn = q ? issues(q) : [];
  return (
    <main className="main" style={{ maxWidth: 820 }}>
      <header className="cab">
        <button className="ico" aria-label="Voltar ao banco" onClick={() => go('/banco')}>
          <Icon n="volta" />
        </button>
        <div className="grow">
          <h1>{d.t}</h1>
          <p>
            {t.ok} de {t.use} {t.use === 1 ? 'conferida' : 'conferidas'}. Compare com o PDF da prova e corrija o que saiu errado.
          </p>
        </div>
      </header>
      <div style={{ marginBottom: 14 }}>
        <Chips
          label="Mostrar"
          v={show}
          set={(v) => (setShow(v), setAt(0))}
          items={[
            ['conferir', `A conferir (${t.use - t.ok})`],
            ['alerta', `Com alerta (${t.warn})`],
            ['todas', `Todas (${d.qs.length})`],
          ]}
        />
      </div>
      {q ? (
        <div className="caixa stack" key={q.n}>
          <div className="row">
            <h2 className="grow">Questão {q.n}</h2>
            <span className="dim sm num">
              {i + 1} de {list.length}
            </span>
          </div>
          {q.off ? <p className="aviso">Retirada do banco por você.</p> : q.c < 0 ? <p className="aviso">Anulada no gabarito: não entra no treino.</p> : q.v ? <p className="sm">Conferida.</p> : null}
          {warn.length > 0 && <p className="aviso r">Atenção: {warn.join('; ')}.</p>}
          <QuestionEditor v={{ ...q, x: q.x !== undefined ? d.xs?.[q.x] : undefined }} set={change} />
          <div className="row wrap">
            <button className="btn p" onClick={() => (save({ v: 1, off: 0 }), show === 'todas' && setAt(Math.min(list.length - 1, i + 1)))}>
              Está certa
            </button>
            <button className="btn" onClick={() => save({ off: q.off ? 0 : 1 }, q.off ? 'A questão voltou ao banco.' : 'A questão saiu do banco.')}>
              {q.off ? 'Devolver ao banco' : 'Tirar do banco'}
            </button>
            <span className="grow" />
            <button className="btn" disabled={i === 0} onClick={() => setAt(i - 1)}>
              Anterior
            </button>
            <button className="btn" disabled={i >= list.length - 1} onClick={() => setAt(i + 1)}>
              Pular
            </button>
          </div>
        </div>
      ) : (
        <div className="caixa stack">
          <p>{show === 'alerta' ? 'Nenhuma questão com sinal de erro de leitura.' : 'Tudo conferido nesta prova.'}</p>
          <a className="btn" href="#/banco">
            Voltar ao banco
          </a>
        </div>
      )}
    </main>
  );
}
