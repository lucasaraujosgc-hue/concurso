// Texto de lei na tela: rótulo na margem, trechos marcados por tipo, cobertura para lembrar e nota de cada troca.
import { useEffect, useState, type ReactNode } from 'react';
import { leiById } from '../content';
import { CATS, bare, cite, find, gone, keyOf, margin, parents, type Art, type Disp, type Path, type Trecho } from '../content/leis';
import { autoTrechos } from '../lib/autotrecho';
import { curated, leiModel, leiNow, loadLei, pageOf, trechoDoc, type LeiText } from '../lib/lei';
import { Dialog, Icon } from './ui';

/** Texto de uma norma: null enquanto baixa, "erro" se não deu. */
export function useLei(id: string): LeiText | null | 'erro' {
  const [t, set] = useState<LeiText | null | 'erro'>(() => leiNow(id) ?? null);
  useEffect(() => {
    let on = true;
    const now = leiNow(id);
    set(now ?? null);
    if (!now)
      loadLei(id).then(
        (x) => on && set(x),
        () => on && set('erro'),
      );
    return () => {
      on = false;
    };
  }, [id]);
  return t;
}
export const SemTexto = ({ t }: { t: null | 'erro' }) => (
  <p className="vazio">{t === 'erro' ? 'Não consegui baixar o texto desta norma. Conecte-se uma vez para guardá-lo no aparelho.' : 'Abrindo o texto…'}</p>
);

interface Seg {
  s: string;
  t?: Trecho;
}
/** Parte o texto nos trechos, sem deixar um invadir o outro. */
export function segments(text: string, ts: Trecho[]): Seg[] {
  const at = ts
    .map((t) => ({ t, a: find(text, t.w, t.k ?? 0) }))
    .filter((x) => x.a >= 0)
    .sort((x, y) => x.a - y.a || y.t.w.length - x.t.w.length);
  const out: Seg[] = [];
  let i = 0;
  for (const { t, a } of at) {
    if (a < i) continue;
    if (a > i) out.push({ s: text.slice(i, a) });
    out.push({ s: t.w, t });
    i = a + t.w.length;
  }
  if (i < text.length) out.push({ s: text.slice(i) });
  return out;
}

const depth = (p: Path) => {
  const xs = p.match(/[§.][^.§]+/g) ?? [];
  return xs.filter((x) => x[0] === '.').length;
};
const isNew = (last?: string) => !!last && /\/202[5-9]$/.test(last);

export interface MarkMode {
  marks: boolean;
  cover: boolean;
}
/** Um dispositivo: rótulo na margem e texto com as marcas. */
export function Dispositivo({ lei, d, own, auto, mode, hot, anchor }: { lei: string; d: Disp; own: Trecho[]; auto: Trecho[]; mode: MarkMode; hot?: boolean; anchor?: boolean }) {
  const [open, setOpen] = useState('');
  const [seen, setSeen] = useState<string[]>([]);
  const [p, text, last, obs] = d;
  useEffect(() => setSeen([]), [mode.cover]);
  if (gone(text))
    return (
      <p className={`disp n${depth(p)} fora`} {...(anchor ? { 'data-b': keyOf(p) } : {})}>
        <span className="rotulo">{margin(p)}</span> {text.slice(1, -1).toLowerCase()}
      </p>
    );
  const t = own.find((x) => x.id === open);
  const bad = own.filter((x) => {
    const h = trechoDoc(x.id)?.h;
    return h?.length && !h.at(-1)![1];
  });
  return (
    <div className={`disp n${depth(p)}${hot ? ' aqui' : ''}${parents(p).length ? '' : ' raiz'}`} {...(anchor ? { 'data-b': keyOf(p) } : {})} id={anchor ? `d-${keyOf(p)}` : undefined}>
      <p>
        <span className="rotulo">{margin(p)}</span>{' '}
        {segments(text, mode.marks || mode.cover ? [...own, ...auto] : []).map((g, i) => {
          if (!g.t) return g.s;
          const id = g.t.id;
          const c = `mt c-${g.t.c}${g.t.auto ? ' auto' : ''}${bad.some((b) => b.id === id) ? ' erro' : ''}`;
          if (mode.cover && !g.t.auto && !seen.includes(id))
            return (
              <button key={i} className={'cobre c-' + g.t.c} aria-label="Mostrar a palavra coberta" onClick={() => setSeen((x) => [...x, id])}>
                {g.s}
              </button>
            );
          if (g.t.auto)
            return (
              <mark key={i} className={c}>
                {g.s}
              </mark>
            );
          return (
            <mark key={i} className={c} role="button" tabIndex={0} aria-expanded={open === id} title={CATS[g.t.c]} onClick={() => setOpen(open === id ? '' : id)} onKeyDown={(e) => e.key === 'Enter' && setOpen(open === id ? '' : id)}>
              {g.s}
            </mark>
          );
        })}
        {isNew(last) && <span className="novo-lei">{last}</span>}
      </p>
      {obs && <p className="obs sm">{obs}</p>}
      {t && <NotaTroca t={t} lei={lei} />}
    </div>
  );
}

/** Por que a banca mexe nesta palavra e pelo que ela costuma trocar. */
export function NotaTroca({ t, lei }: { t: Trecho; lei: string }) {
  const d = trechoDoc(t.id);
  return (
    <div className={`nota-t c-${t.c}`} data-lei={lei}>
      <b>{CATS[t.c]}</b>
      <p>
        A banca troca por {t.x.map((x, i) => (
          <span key={x}>
            {i > 0 && (i === t.x.length - 1 ? ' ou ' : ', ')}
            <s>{bare(x)}</s>
          </span>
        ))}
        .
      </p>
      {t.n && <p>{t.n}</p>}
      {!!d?.n && (
        <p className="dim">
          Você acertou {d.n - (d.e ?? 0)} de {d.n}.
        </p>
      )}
    </div>
  );
}

/** Artigo inteiro, ou só o que importa quando ele é longo demais. */
export function Artigo({ lei, art, mode, short, hot, only }: { lei: string; art: Art; mode: MarkMode; short?: boolean; hot?: Path; only?: Path[] }) {
  const [all, setAll] = useState(false);
  const own = curated(lei, art.a);
  const auto = mode.marks ? autoTrechos(lei, art, own) : [];
  const size = art.d.reduce((n, d) => n + d[1].length, 0);
  const need = new Set(own.filter((t) => !only || only.some((x) => t.p === x || t.p.startsWith(x))).flatMap((t) => [t.p, ...parents(t.p)]));
  need.add(art.a);
  const cut = short && !all && size > 2600 && art.d.length - need.size > 3;
  const ds = cut ? art.d.filter((d) => need.has(d[0])) : art.d;
  return (
    <div className="artigo">
      {ds.map((d) => (
        <Dispositivo key={d[0]} lei={lei} d={d} own={own.filter((t) => t.p === d[0])} auto={auto.filter((t) => t.p === d[0])} mode={mode} hot={d[0] === hot} />
      ))}
      {cut && (
        <button className="btn g mini" onClick={() => setAll(true)}>
          Mostrar os outros {art.d.length - ds.length} dispositivos
        </button>
      )}
    </div>
  );
}

/** O artigo por cima da tela em que você está. */
export function ArtigoDialog({ lei, a, p, onClose }: { lei: string; a: string; p?: Path; onClose: () => void }) {
  const t = useLei(lei);
  const l = leiById.get(lei)!;
  const art = t && t !== 'erro' ? t.arts.get(a) : undefined;
  const n = curated(lei, a).length;
  return (
    <Dialog label={`${l.curto}, art. ${a}`} onClose={onClose} larga>
      <header className="row">
        <div className="grow">
          <h2>{l.curto}</h2>
          <p className="dim sm">{pageOf(lei, a)?.[1]}</p>
        </div>
        <button className="ico" aria-label="Fechar" onClick={onClose}>
          <Icon n="x" />
        </button>
      </header>
      <div className="lei-t folga">{art ? <Artigo lei={lei} art={art} mode={{ marks: true, cover: false }} hot={p} /> : <SemTexto t={t === 'erro' ? 'erro' : null} />}</div>
      <div className="row wrap">
        <a className="btn p" href={`#/letra/treino?lei=${lei}&art=${a}&novo=1`} onClick={onClose}>
          Treinar este artigo
        </a>
        <a className="btn" href={`#/lei/${lei}/${a}`} onClick={onClose}>
          Abrir no texto
        </a>
        {n > 0 && <span className="dim sm">{n} {n === 1 ? 'trecho cobrado' : 'trechos cobrados'}</span>}
      </div>
    </Dialog>
  );
}

// ---------- citações ----------
/** Como cada norma aparece nas aulas e nas explicações. */
const NAMES: [RegExp, string][] = [
  [/^(CF|Constituição( Federal)?)\b/, 'cf'],
  [/^(CTN|Código Tributário Nacional)\b/, 'ctn'],
  [/^(Decreto( nº)? 70\.235(\/1972)?|PAF)\b/, 'paf'],
  [/^LC 225(\/2026)?\b/, 'lc225'],
  [/^LC 105(\/2001)?\b/, 'lc105'],
  [/^LC 123(\/2006)?\b/, 'lc123'],
  [/^LC 214(\/2025)?\b/, 'lc214'],
  [/^LINDB\b/, 'lindb'],
  [/^(LAI|Lei 12\.527(\/2011)?)\b/, 'lai'],
  [/^(LGPD|Lei 13\.709(\/2018)?)\b/, 'lgpd'],
  [/^(LEF|Lei 6\.830(\/1980)?)\b/, 'l6830'],
  [/^(Decreto-Lei|DL) 37(\/1966)?\b/, 'dl37'],
  [/^(Decreto-Lei|DL) 1\.455(\/1976)?\b/, 'dl1455'],
  [/^(Regulamento Aduaneiro|RA|Decreto 6\.759(\/2009)?)\b/, 'ra'],
  [/^(Código Penal|CP|Decreto-Lei 2\.848(\/1940)?)\b/, 'cp'],
  ...(['8.112', '9.784', '14.133', '8.429', '8.987', '11.079', '12.846', '8.212', '8.213', '8.137', '8.397', '9.430', '9.249', '6.404', '4.729', '11.107', '7.689', '9.718', '10.637', '10.833', '9.393', '10.336'] as const).map((n): [RegExp, string] => [new RegExp(`^Lei ${n.replace('.', '\\.')}(/\\d{4})?\\b`), 'l' + n.replace('.', '')]),
];
const LAWS = /\b(CF|Constituição(?: Federal)?|CTN|Código Tributário Nacional|Código Penal|CP|LINDB|LAI|LGPD|LEF|PAF|RA|Regulamento Aduaneiro|(?:LC|Lei|Decreto-Lei|DL|Decreto)(?: nº)? [\d.]+(?:\/\d{4})?)/.source;
const ART = /\d[\d.]*º?(?:-[A-Z])?/.source;
/** Acha "CTN, art. 150, § 4º" e "art. 37, XIX, da CF" num texto e devolve os artigos que o app tem. */
export function refsIn(html: string, max = 4): { lei: string; a: string }[] {
  const s = html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const out: { lei: string; a: string }[] = [];
  const add = (name: string, a: string) => {
    const lei = NAMES.find(([re]) => re.test(name))?.[1];
    const n = a.replace('.', '').replace(/º/, '');
    if (lei && pageOf(lei, n) && !out.some((x) => x.lei === lei && x.a === n)) out.push({ lei, a: n });
  };
  for (const m of s.matchAll(new RegExp(`${LAWS},? (?:ADCT,? )?arts?\\. (\\d[\\d.]*º?(?:-[A-Z])?)(?:(?:, | e | a )(\\d[\\d.]*º?(?:-[A-Z])?)(?![\\d%/]))?`, 'g'))) {
    add(m[1], m[2]);
    if (m[3] && Number.parseInt(m[3], 10) > 9) add(m[1], m[3]);
  }
  for (const m of s.matchAll(new RegExp(`arts?\\. (\\d[\\d.]*º?(?:-[A-Z])?)[^.;()]{0,60}? d[ao] ${LAWS}`, 'g'))) add(m[2], m[1]);
  // num parêntese que cita uma norma, os artigos seguintes são dela, até aparecer outra: "(RA, art. 660, § 1º, e art. 661)"
  for (const g of s.matchAll(/\(([^()]{1,300})\)/g)) {
    let cur = '';
    for (const m of g[1].matchAll(new RegExp(`${LAWS}|arts?\\. (${ART})`, 'g'))) {
      if (m[1]) cur = m[1];
      else if (cur) add(cur, m[2]);
    }
  }
  return out.slice(0, max);
}
/** Botões para abrir, por cima da tela, os artigos citados numa explicação. */
export function Citados({ h, max }: { h: string; max?: number }) {
  const [at, setAt] = useState<{ lei: string; a: string } | null>(null);
  const xs = refsIn(h, max);
  if (!xs.length) return null;
  return (
    <div className="citados">
      {xs.map((x) => (
        <button key={x.lei + x.a} className="btn mini" onClick={() => setAt(x)}>
          <Icon n="lei" /> {leiById.get(x.lei)!.curto}, {cite(x.a)}
        </button>
      ))}
      {at && <ArtigoDialog {...at} onClose={() => setAt(null)} />}
    </div>
  );
}

/** Legenda das marcas, que também filtra. */
export const CatKey = ({ children }: { children?: ReactNode }) => (
  <p className="legenda cats">
    {(Object.keys(CATS) as (keyof typeof CATS)[]).map((c) => (
      <span key={c} className="nivel">
        <i className={'c-' + c} />
        {CATS[c]}
      </span>
    ))}
    {children}
  </p>
);
export const levelOfArt = (lei: string, a: string) => {
  const ts = curated(lei, a).map((t) => leiModel().ts.get(t.id)!);
  return { n: ts.length, firm: ts.filter((x) => x.lvl === 'dominado').length, bad: ts.filter((x) => x.lvl === 'reforcar').length, seen: ts.filter((x) => x.lvl !== 'novo').length };
};
