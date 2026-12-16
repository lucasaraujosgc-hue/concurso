import { useMemo, useRef, useState } from 'react';
import { BANCAS, LESSONS, SUBJECTS, lessonById, subjectOf } from '../content';
import { Cab, Icon } from '../components/ui';
import { api, useNet } from '../lib/api';
import type { BankDoc } from '../lib/bank';
import { bestText, classifier, guessKey, parseExam, parseKeys, type KeyVersion, type Parsed } from '../lib/examparse';
import { toast } from '../lib/router';
import { list, put, useVersion } from '../lib/store';

type Row = Parsed & { off?: boolean };
const PICTURE = /\b(figura|gr[áa]fico|diagrama|imagem|charge|tirinha|quadrinhos?|mapa|fluxograma|organograma)\b/i;
const blank = (r: Row) => r.a.some((x) => !x.trim());
const letter = (c: number | null | undefined) => (c === undefined || c === null ? '?' : c < 0 ? '*' : 'ABCDE'[c]);

export default function Importar() {
  useVersion();
  const net = useNet();
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [t, setT] = useState('');
  const [b, setB] = useState('ces');
  const [year, setYear] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [keys, setKeys] = useState<{ ks: KeyVersion[]; hint: number; on: number }>({ ks: [], hint: -1, on: -1 });
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const keyFile = useRef<HTMLInputElement>(null);
  const classify = useMemo(() => classifier(LESSONS), []);
  const banks = list<BankDoc>('bank:').filter(([, d]) => !d.del);
  const canPdf = !!net.status?.authed;

  async function pdf(f: File, what: 'prova' | 'gabarito') {
    setErr('');
    setBusy(what === 'prova' ? 'Lendo a prova…' : 'Lendo o gabarito…');
    try {
      const r = await api<{ flow: string; raw: string }>('/pdf', { method: 'POST', body: f, headers: { 'Content-Type': 'application/pdf' } });
      if (r.raw.replace(/\s/g, '').length < 120) setErr('Este PDF só tem a imagem das páginas, sem texto para ler. Procure o arquivo original no site da banca ou passe-o antes por um aplicativo de OCR.');
      else if (what === 'gabarito') setKey(r.raw);
      else {
        // as bancas diagramam em colunas: fica a ordem de leitura que rende mais questões completas
        setText(bestText([r.raw, r.flow]).text);
        if (!t) setT(f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '));
      }
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy('');
  }
  function read() {
    const qs = parseExam(text);
    if (!qs.length) return setErr('Não encontrei questões numeradas com alternativas (A) a (E) neste texto.');
    const ks = parseKeys(key, qs.length);
    const on = ks.length === 1 ? 0 : -1;
    setErr('');
    setKeys({ ks, hint: guessKey(ks, text, qs.map((q) => q.n)), on });
    setRows(
      qs.map((q) => {
        const c = classify(q.q + ' ' + q.a.join(' '), q.s);
        const r: Row = { ...q, c: ks[on]?.m.get(q.n) ?? null, l: c.l, s: c.s ?? q.s };
        return blank(r) ? { ...r, off: true } : r;
      }),
    );
    window.scrollTo(0, 0);
  }
  function choose(on: number) {
    setKeys((k) => ({ ...k, on }));
    setRows((r) => r!.map((x) => ({ ...x, c: keys.ks[on]?.m.get(x.n) ?? null })));
  }
  const edit = (i: number, p: Partial<Row>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const ready = rows?.filter((r) => !r.off && r.c !== null) ?? [];
  function save() {
    const id = Date.now().toString(36);
    const xs = [...new Set(ready.flatMap((r) => (r.x?.trim() ? [r.x] : [])))];
    put(`bank:${id}`, {
      t: t.trim() || 'Prova importada',
      b,
      year: Number(year) || undefined,
      xs,
      qs: ready.map((r) => ({ n: r.n, q: r.q, a: r.a, c: r.c!, l: r.l, s: r.s, x: r.x?.trim() ? xs.indexOf(r.x) : undefined })),
    });
    toast(`${ready.filter((r) => r.c! >= 0).length} questões importadas.`);
    setRows(null);
    setText('');
    setKey('');
    setT('');
  }

  return (
    <main className="main">
      <Cab t="Importar prova">Baixe a prova e o gabarito no site da banca e traga para cá. As questões entram no treino, nos simulados e no caderno de erros, já ligadas às aulas.</Cab>
      {err && (
        <p className="aviso r" style={{ marginBottom: 14 }} role="alert">
          {err}
        </p>
      )}
      {!rows ? (
        <div className="caixa stack">
          <div className="dois">
            <label className="campo">
              <span>Nome da prova</span>
              <input type="text" value={t} onChange={(e) => setT(e.target.value)} placeholder="Ex.: Cesgranrio, Transpetro, Contabilidade" />
            </label>
            <div className="row">
              <label className="campo grow">
                <span>Banca</span>
                <select value={b} onChange={(e) => setB(e.target.value)}>
                  {Object.entries(BANCAS)
                    .filter(([k]) => k !== 'oab')
                    .map(([k, n]) => (
                      <option key={k} value={k}>
                        {n}
                      </option>
                    ))}
                </select>
              </label>
              <label className="campo" style={{ width: 110 }}>
                <span>Ano</span>
                <input type="number" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
              </label>
            </div>
          </div>
          <div className="campo">
            <span>Prova</span>
            <div className="row wrap" style={{ marginBottom: 8 }}>
              <button className="btn" disabled={!canPdf || !!busy} onClick={() => file.current?.click()}>
                <Icon n="importar" /> Escolher PDF da prova
              </button>
              {!canPdf && <span className="sm dim">Para ler PDF, entre com a senha em Ajustes. Sem o servidor, cole o texto.</span>}
              {busy && <span className="sm">{busy}</span>}
            </div>
            <input ref={file} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && void pdf(e.target.files[0], 'prova').finally(() => (e.target.value = ''))} />
            <textarea rows={8} aria-label="Texto da prova" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ou cole aqui o texto da prova" />
          </div>
          <div className="campo">
            <span>Gabarito</span>
            <div className="row wrap" style={{ marginBottom: 8 }}>
              <button className="btn" disabled={!canPdf || !!busy} onClick={() => keyFile.current?.click()}>
                <Icon n="importar" /> Escolher PDF do gabarito
              </button>
            </div>
            <input ref={keyFile} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && void pdf(e.target.files[0], 'gabarito').finally(() => (e.target.value = ''))} />
            <textarea rows={3} aria-label="Gabarito" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Ou cole: 1-A 2-C 3-B… (use * para anulada). Se houver vários cargos ou tipos de prova, você escolhe o seu no próximo passo." />
          </div>
          <button className="btn p" disabled={text.trim().length < 80} onClick={read}>
            Ler questões
          </button>
        </div>
      ) : (
        <>
          <div className="caixa row wrap" style={{ marginBottom: 12, position: 'sticky', top: 0, zIndex: 5 }}>
            <span className="grow">
              {rows.length} questões lidas, {ready.length} prontas
              {rows.some((r) => r.c === null && !r.off) && `, ${rows.filter((r) => r.c === null && !r.off).length} sem gabarito`}.
            </span>
            <button className="btn" onClick={() => setRows(null)}>
              Voltar
            </button>
            <button className="btn p" disabled={!ready.length} onClick={save}>
              Salvar {ready.length} questões
            </button>
          </div>
          {keys.ks.length > 1 && (
            <div className="caixa stack" style={{ marginBottom: 12 }}>
              <label className="campo">
                <span>Este gabarito tem {keys.ks.length} versões. Qual é a da sua prova?</span>
                <select value={keys.on} onChange={(e) => choose(Number(e.target.value))}>
                  <option value={-1}>Escolha o cargo, o tipo ou o número da prova</option>
                  {[...keys.ks.keys()]
                    .sort((a, z) => Number(z === keys.hint) - Number(a === keys.hint))
                    .map((i) => (
                      <option key={i} value={i}>
                        {keys.ks[i].t}
                        {i === keys.hint ? ' (parece ser esta)' : ''}
                      </option>
                    ))}
                </select>
              </label>
              {keys.on >= 0 && (
                <p className="sm dim">
                  Confira com o PDF: {rows.slice(0, 12).map((r) => `${r.n}-${letter(keys.ks[keys.on].m.get(r.n))}`).join(', ')}…
                </p>
              )}
            </div>
          )}
          {rows.some((r) => !r.l && !r.s && !r.off) && (
            <p className="row wrap sm" style={{ marginBottom: 12 }}>
              <span className="grow">{rows.filter((r) => !r.l && !r.s && !r.off).length} questões não se parecem com nenhuma aula daqui.</span>
              <button className="btn mini" onClick={() => setRows((z) => z!.map((r) => (r.l || r.s ? r : { ...r, off: true })))}>
                Não importar essas
              </button>
            </p>
          )}
          {rows.map((r, i) => (
            <details className="disc" key={i} style={r.off ? { opacity: 0.5 } : undefined}>
              <summary>
                <span className="bolha" style={r.c === null ? { borderColor: 'var(--carimbo)', color: 'var(--carimbo)' } : undefined}>
                  {r.n}
                </span>
                <span className="grow sm">
                  {r.q.replace(/\n/g, ' ').slice(0, 110)}…
                  <br />
                  <span className="dim">
                    {r.a.length} alternativas. {r.c === null ? 'Sem gabarito' : r.c < 0 ? 'Anulada' : `Gabarito ${'ABCDE'[r.c]}`}. {r.l ? lessonById.get(r.l)?.t : r.s ? subjectOf(r.s).t : 'Sem assunto'}
                    {blank(r) ? '. Alternativa vazia: deve ser figura ou fórmula' : PICTURE.test(r.q) ? '. Cita uma figura, que não vem junto' : ''}
                  </span>
                </span>
              </summary>
              <div className="stack" style={{ padding: '4px 16px 16px' }}>
                {r.x !== undefined && (
                  <label className="campo">
                    <span>Texto de apoio</span>
                    <textarea rows={4} value={r.x} onChange={(e) => edit(i, { x: e.target.value })} />
                  </label>
                )}
                <textarea rows={6} value={r.q} onChange={(e) => edit(i, { q: e.target.value })} aria-label="Enunciado" />
                {r.a.map((x, j) => (
                  <div className="row" key={j}>
                    <button className="bola" style={{ border: '2px solid var(--tinta2)' }} aria-pressed={r.c === j} aria-label={`Marcar ${'ABCDE'[j]} como correta`} onClick={() => edit(i, { c: j })}>
                      {r.c === j ? <b>✓</b> : 'ABCDE'[j]}
                    </button>
                    <input type="text" value={x} onChange={(e) => edit(i, { a: r.a.map((y, k) => (k === j ? e.target.value : y)) })} aria-label={`Alternativa ${'ABCDE'[j]}`} />
                  </div>
                ))}
                <label className="campo">
                  <span>Aula ligada</span>
                  <select value={r.l ?? ''} onChange={(e) => edit(i, { l: e.target.value || undefined, s: lessonById.get(e.target.value)?.s ?? r.s })}>
                    <option value="">Nenhuma</option>
                    {Object.keys(SUBJECTS).map((s) => (
                      <optgroup key={s} label={subjectOf(s).t}>
                        {LESSONS.filter((l) => l.s === s).map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.t}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <button className="btn mini" onClick={() => edit(i, { off: !r.off })}>
                  {r.off ? 'Incluir de novo' : 'Não importar esta'}
                </button>
              </div>
            </details>
          ))}
        </>
      )}
      {banks.length > 0 && !rows && (
        <>
          <h2 style={{ margin: '28px 0 12px' }}>Provas importadas</h2>
          <div className="form">
            {banks.map(([k, d]) => (
              <div className="ln" key={k}>
                <span className="grow">
                  <b>{d.t}</b>
                  <span className="dim sm">
                    {BANCAS[d.b] ?? d.b}
                    {d.year ? `, ${d.year}` : ''}, {d.qs.filter((q) => q.c >= 0).length} questões
                  </span>
                </span>
                <button className="ico" aria-label={`Excluir ${d.t}`} onClick={() => window.confirm(`Excluir "${d.t}"? As respostas já dadas continuam no histórico.`) && put(k, { t: d.t, b: d.b, qs: [], del: 1 })}>
                  <Icon n="lixo" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
