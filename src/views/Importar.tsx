import { useMemo, useRef, useState } from 'react';
import { BANCAS, LESSONS, lessonById, subjectOf } from '../content';
import type { Origin } from '../content/types';
import { QuestionEditor } from '../components/QuestionEditor';
import { Cab, Icon, SubNav } from '../components/ui';
import { api, useNet } from '../lib/api';
import { issues, print } from '../lib/bank';
import { model } from '../lib/engine';
import { bestText, classifier, guessInfo, guessKey, parseExam, parseKeys, type KeyVersion, type Parsed } from '../lib/examparse';
import { go, toast } from '../lib/router';
import { put, useVersion } from '../lib/store';

interface Row extends Parsed {
  off?: boolean;
  /** conferida por você */
  ok?: boolean;
  /** já existe no banco */
  dup?: boolean;
}
const letter = (c: number | null | undefined) => (c === undefined || c === null ? '?' : c < 0 ? '*' : 'ABCDE'[c]);

export default function Importar() {
  useVersion();
  const net = useNet();
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [t, setT] = useState('');
  const [b, setB] = useState(() => model().exams[0].banca);
  const [o, setO] = useState<Origin>('fiscal');
  const [year, setYear] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [keys, setKeys] = useState<{ ks: KeyVersion[]; hint: number; on: number }>({ ks: [], hint: -1, on: -1 });
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const keyFile = useRef<HTMLInputElement>(null);
  const classify = useMemo(() => classifier(LESSONS), []);
  const canPdf = !!net.status?.authed;

  async function pdf(f: File, what: 'prova' | 'gabarito') {
    setErr('');
    setBusy(what === 'prova' ? 'Lendo a prova…' : 'Lendo o gabarito…');
    try {
      const r = await api<{ flow: string; raw: string }>('/pdf', { method: 'POST', body: f, headers: { 'Content-Type': 'application/pdf' } });
      // o gabarito pode ser curto; a prova, não
      if (what === 'prova' && r.raw.replace(/\s/g, '').length < 120) setErr('Este PDF só tem a imagem das páginas, sem texto para ler. Procure o arquivo original no site da banca ou passe-o antes por um aplicativo de OCR.');
      else if (what === 'gabarito') {
        setKey(r.raw);
        if (!parseKeys(r.raw).length) setErr('Li o PDF, mas não reconheci um gabarito nele. Cole no formato 1-A 2-C 3-B.');
      }
      else {
        // as bancas diagramam em colunas: fica a ordem de leitura que rende mais questões completas
        setText(bestText([r.raw, r.flow]).text);
        const name = f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');
        if (!t) setT(name);
        const g = guessInfo(name + '\n' + r.raw);
        if (g.b) setB(g.b);
        if (g.year && !year) setYear(String(g.year));
        setO(g.fiscal ? 'fiscal' : 'concurso');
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
    const known = new Set([...model().qById.values()].map((q) => print(q.q, q.a)));
    setErr('');
    setKeys({ ks, hint: guessKey(ks, text, qs.map((q) => q.n)), on });
    setRows(
      qs.map((q) => {
        const c = classify(q.q + ' ' + q.a.join(' '), q.s);
        const dup = known.has(print(q.q, q.a));
        return { ...q, c: ks[on]?.m.get(q.n) ?? null, l: c.l, s: c.s ?? q.s, dup, off: dup || q.a.some((x) => !x.trim()) };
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
  const warn = (r: Row) => issues({ q: r.q, a: r.a, c: r.c ?? 0 });
  const dups = rows?.filter((r) => r.dup).length ?? 0;
  const lost = rows?.filter((r) => !r.l && !r.s && !r.off).length ?? 0;
  const flagged = ready.filter((r) => !r.ok && warn(r).length).length;
  function save() {
    const id = Date.now().toString(36);
    const xs = [...new Set(ready.flatMap((r) => (r.x?.trim() ? [r.x] : [])))];
    put(`bank:${id}`, {
      t: t.trim() || 'Prova importada',
      b,
      o,
      year: Number(year) || undefined,
      xs,
      qs: ready.map((r) => ({ n: r.n, q: r.q, a: r.a, c: r.c!, l: r.l, s: r.s, x: r.x?.trim() ? xs.indexOf(r.x) : undefined, v: r.ok ? 1 : 0 })),
    });
    toast(`Prova guardada: ${ready.filter((r) => r.c! >= 0).length} questões no banco.`);
    go('/banco');
  }

  return (
    <main className="main">
      <SubNav at="/importar" />
      <Cab t="Importar prova">Baixe a prova e o gabarito no site da banca e traga para cá. As questões entram no treino, nos simulados e no caderno de erros, já ligadas às aulas.</Cab>
      {err && (
        <p className="aviso r" style={{ marginBottom: 14 }} role="alert">
          {err}
        </p>
      )}
      {!rows ? (
        <div className="caixa stack">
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
            <textarea rows={7} aria-label="Texto da prova" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ou cole aqui o texto da prova" />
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
          <label className="campo">
            <span>Nome da prova</span>
            <input type="text" value={t} onChange={(e) => setT(e.target.value)} placeholder="Ex.: SEFAZ-BA, Auditor Fiscal, Prova 1" />
          </label>
          <div className="row wrap">
            <label className="campo grow" style={{ minWidth: 170 }}>
              <span>Tipo</span>
              <select value={o} onChange={(e) => setO(e.target.value as Origin)}>
                <option value="fiscal">Concurso fiscal</option>
                <option value="concurso">Outro concurso</option>
              </select>
            </label>
            <label className="campo grow" style={{ minWidth: 150 }}>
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
          <button className="btn p" disabled={text.trim().length < 80} onClick={read}>
            Ler questões
          </button>
        </div>
      ) : (
        <>
          <div className="caixa row wrap" style={{ marginBottom: 12, position: 'sticky', top: 0, zIndex: 5 }}>
            <span className="grow" style={{ minWidth: 210 }}>
              {rows.length} questões lidas, {ready.length} {ready.length === 1 ? 'pronta' : 'prontas'}
              {rows.some((r) => r.c === null && !r.off) && `, ${rows.filter((r) => r.c === null && !r.off).length} sem gabarito`}
              {flagged > 0 && `, ${flagged} com alerta`}.
            </span>
            <button className="btn" onClick={() => setRows(null)}>
              Voltar
            </button>
            <button className="btn p" disabled={!ready.length} onClick={save}>
              Salvar {ready.length === 1 ? '1 questão' : `${ready.length} questões`}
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
          {rows.some((r) => r.dup) && <p className="sm" style={{ marginBottom: 12 }}>{dups === 1 ? '1 já estava no banco e ficou desmarcada' : `${dups} já estavam no banco e ficaram desmarcadas`}.</p>}
          {rows.some((r) => !r.l && !r.s && !r.off) && (
            <p className="row wrap sm" style={{ marginBottom: 12 }}>
              <span className="grow">{lost === 1 ? '1 questão não se parece' : `${lost} questões não se parecem`} com nenhuma aula daqui.</span>
              <button className="btn mini" onClick={() => setRows((z) => z!.map((r) => (r.l || r.s ? r : { ...r, off: true })))}>
                {lost === 1 ? 'Não importar' : 'Não importar essas'}
              </button>
            </p>
          )}
          <p className="sm dim" style={{ marginBottom: 12 }}>Abra e confira as que têm alerta. O que você não conferir agora entra como “a conferir” e pode ser revisto depois, em Banco.</p>
          {rows.map((r, i) => {
            const w = warn(r);
            return (
              <details className="disc" key={i} style={r.off ? { opacity: 0.5 } : undefined}>
                <summary>
                  <span className="bolha" style={r.c === null ? { borderColor: 'var(--carimbo)', color: 'var(--carimbo)' } : undefined}>
                    {r.n}
                  </span>
                  <span className="grow sm">
                    {r.q.replace(/\n/g, ' ').slice(0, 110)}…
                    <br />
                    <span className="dim">
                      {r.ok ? 'Conferida. ' : ''}
                      {r.dup ? 'Já está no banco. ' : ''}
                      {r.c === null ? 'Sem gabarito' : r.c < 0 ? 'Anulada' : `Gabarito ${'ABCDE'[r.c]}`}. {r.l ? lessonById.get(r.l)?.t : r.s ? subjectOf(r.s).t : 'Sem assunto'}
                    </span>
                    {w.length > 0 && !r.ok && <span className="alerta-l">Atenção: {w.join('; ')}</span>}
                  </span>
                </summary>
                <div className="stack" style={{ padding: '4px 16px 16px' }}>
                  <QuestionEditor v={r} set={(p) => edit(i, p)} />
                  <div className="row wrap">
                    <button className="btn mini p" onClick={(e) => (edit(i, { ok: !r.ok, off: r.ok ? r.off : false }), !r.ok && e.currentTarget.closest('details')!.removeAttribute('open'))}>
                      {r.ok ? 'Desfazer conferência' : 'Está certa'}
                    </button>
                    <button className="btn mini" onClick={() => edit(i, { off: !r.off })}>
                      {r.off ? 'Incluir' : 'Não importar esta'}
                    </button>
                  </div>
                </div>
              </details>
            );
          })}
        </>
      )}
    </main>
  );
}
