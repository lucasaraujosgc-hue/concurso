import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { LEIS, LESSONS, subjectOf } from '../content';
import { cite, keyOf, type Path } from '../content/leis';
import { MiniArte } from '../components/art';
import { Cab, Chips, Icon } from '../components/ui';
import { norm } from '../lib/examparse';
import { citation, leiModel, leiNow, loadLei, pageOf } from '../lib/lei';

const strip = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
let index: { l: (typeof LESSONS)[number]; b: string; t: string; n: string; h: boolean }[] | null = null;
const getIndex = () =>
  (index ??= LESSONS.flatMap((l) => [
    { l, b: '', t: l.t, n: norm(l.t + ' ' + l.k.join(' ')), h: true },
    ...l.blocks.map((b) => {
      const t = strip(b.html);
      return { l, b: b.id, t, n: norm(t), h: b.t === 'h2' || b.t === 'h3' };
    }),
  ]));
interface LawRow {
  lei: string;
  p: Path;
  t: string;
  n: string;
}
let laws: LawRow[] | null = null;
/** Texto de todas as normas, montado na primeira busca: as do seu edital vêm antes. */
async function getLaws(): Promise<LawRow[]> {
  if (laws) return laws;
  const used = new Set(leiModel().focus.flatMap((x) => x.faixas.map((f) => f.lei)));
  const order = [...LEIS].sort((a, b) => Number(used.has(b.id)) - Number(used.has(a.id)));
  await Promise.all(order.map((l) => loadLei(l.id)));
  return (laws = order.flatMap((l) => leiNow(l.id)!.pages.flatMap((p) => p.arts.flatMap((a) => a.d.map((d) => ({ lei: l.id, p: d[0], t: d[1], n: norm(d[1]) }))))));
}

export default function Busca() {
  const [q, setQ] = useState('');
  const [where, setWhere] = useState<'aulas' | 'leis'>('aulas');
  const [rows, setRows] = useState<LawRow[] | null | 'erro'>(laws);
  const d = useDeferredValue(q);
  const words = norm(d).split(/\s+/).filter((w) => w.length > 1);
  const on = words.length > 0 && d.trim().length >= 3;
  const hit = citation(d);
  useEffect(() => {
    if (where === 'leis' && !laws) getLaws().then(setRows, () => setRows('erro'));
  }, [where]);
  const found = useMemo(() => {
    if (!on || where !== 'aulas') return [];
    return getIndex()
      .filter((x) => words.every((w) => x.n.includes(w)))
      .sort((a, b) => Number(b.h) - Number(a.h))
      .slice(0, 60);
  }, [d, where]);
  const inLaw = useMemo(() => {
    if (!on || where !== 'leis' || !Array.isArray(rows)) return [];
    const phrase = norm(d).trim();
    return rows
      .filter((x) => words.every((w) => x.n.includes(w)))
      .sort((a, b) => Number(b.n.includes(phrase)) - Number(a.n.includes(phrase)))
      .slice(0, 80);
  }, [d, where, rows]);
  return (
    <main className="main">
      <Cab t="Buscar no material" />
      <input type="search" autoFocus placeholder={where === 'leis' ? 'Ex.: noventa dias, ctn 174, cf 150 VI' : 'Ex.: split payment, ITBI, ctn 174'} aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ margin: '12px 0 16px' }}>
        <Chips
          label="Onde buscar"
          v={where}
          set={setWhere}
          items={[
            ['aulas', 'Nas aulas'],
            ['leis', 'No texto das leis'],
          ]}
        />
      </div>
      {hit && (
        <div className="form" style={{ marginBottom: 12 }}>
          <a className="ln" href={`#/lei/${hit.lei}/${hit.a}${hit.p !== hit.a ? `?p=${encodeURIComponent(hit.p)}` : ''}`}>
            <span className="figura">
              <Icon n="lei" />
            </span>
            <span className="grow">
              <b>
                {LEIS.find((l) => l.id === hit.lei)!.curto}, {cite(hit.p)}
              </b>
              <span className="dim sm">{pageOf(hit.lei, hit.a)?.[1]}</span>
            </span>
            <span className="btn mini">Abrir</span>
          </a>
        </div>
      )}
      {where === 'leis' && on && !Array.isArray(rows) && <p className="vazio">{rows === 'erro' ? 'Não consegui baixar o texto das leis. Conecte-se uma vez para guardá-lo no aparelho.' : 'Abrindo o texto das leis…'}</p>}
      <div className="form">
        {found.map((x, i) => {
          const at = Math.max(0, x.n.indexOf(words[0]) - 60);
          return (
            <a className="ln" key={i} href={`#/aula/${x.l.id}${x.b ? `?bloco=${x.b}` : ''}`}>
              <MiniArte s={x.l.s} ink={subjectOf(x.l.s).ink} />
              <span className="grow">
                <b>{x.l.t}</b>
                {x.b && <span className="dim sm">{(at ? '…' : '') + x.t.slice(at, at + 190)}</span>}
              </span>
            </a>
          );
        })}
        {inLaw.map((x) => {
          const at = Math.max(0, x.n.indexOf(words[0]) - 90);
          const from = at ? x.t.indexOf(' ', at) + 1 : 0;
          return (
            <a className="ln" key={x.lei + x.p} href={`#/lei/${x.lei}/${x.p.split(/[§.]/)[0]}?p=${encodeURIComponent(x.p)}`} data-k={keyOf(x.p)}>
              <span className="grow">
                <b>
                  {LEIS.find((l) => l.id === x.lei)!.curto}, {cite(x.p)}
                </b>
                <span className="dim sm lei-l">
                  {from ? '…' : ''}
                  {x.t.slice(from, from + 260)}
                  {x.t.length > from + 260 ? '…' : ''}
                </span>
              </span>
            </a>
          );
        })}
      </div>
      {inLaw.length === 80 && <p className="sm dim">Mostrando os 80 primeiros. Acrescente uma palavra para afinar.</p>}
      {on && !hit && (where === 'aulas' ? !found.length : Array.isArray(rows) && !inLaw.length) && <p className="vazio">Nada encontrado para “{d}”.</p>}
    </main>
  );
}
