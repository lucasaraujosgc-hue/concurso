import { useDeferredValue, useMemo, useState } from 'react';
import { LESSONS, subjectOf } from '../content';
import { MiniArte } from '../components/art';
import { Cab } from '../components/ui';
import { norm } from '../lib/examparse';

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

export default function Busca() {
  const [q, setQ] = useState('');
  const d = useDeferredValue(q);
  const words = norm(d).split(/\s+/).filter((w) => w.length > 1);
  const found = useMemo(() => {
    if (!words.length || d.trim().length < 3) return [];
    return getIndex()
      .filter((x) => words.every((w) => x.n.includes(w)))
      .sort((a, b) => Number(b.h) - Number(a.h))
      .slice(0, 60);
  }, [d]);
  return (
    <main className="main">
      <Cab t="Buscar no material" />
      <input type="search" autoFocus placeholder="Ex.: split payment, ITBI, regime de competência" aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="form" style={{ marginTop: 16 }}>
        {found.map((x, i) => {
          const at = Math.max(0, x.n.indexOf(words[0]) - 60);
          return (
            <a className="ln" key={i} href={`#/aula/${x.l.id}${x.b && x.h ? `?bloco=${x.b}` : x.b ? `?bloco=${x.b}` : ''}`}>
              <MiniArte s={x.l.s} ink={subjectOf(x.l.s).ink} />
              <span className="grow">
                <b>{x.l.t}</b>
                {x.b && <span className="dim sm">{(at ? '…' : '') + x.t.slice(at, at + 190)}</span>}
              </span>
            </a>
          );
        })}
      </div>
      {d.trim().length >= 3 && !found.length && <p className="vazio">Nada encontrado para “{d}”.</p>}
    </main>
  );
}
