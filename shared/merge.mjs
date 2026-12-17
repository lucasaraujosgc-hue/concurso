// Regras de mesclagem usadas pelo app e pelo servidor.
// Cada registro é um JSON com `at` (hora da última mudança). Vale o mais novo, exceto:
//  ink:*  une os traços das duas versões e respeita os apagados
//  q:*    une o histórico de respostas e guarda a primeira de todas
//  l:*    une as respostas de um trecho de lei

/** @param {string} key @param {any} a @param {any} b */
export function mergeDoc(key, a, b) {
  if (!a) return b;
  if (!b) return a;
  const [older, newer] = (a.at ?? 0) <= (b.at ?? 0) ? [a, b] : [b, a];
  if (key.startsWith('ink:')) {
    const gone = new Set([...(a.d ?? []), ...(b.d ?? [])]);
    const seen = new Map();
    for (const s of [...(older.s ?? []), ...(newer.s ?? [])]) if (!gone.has(s.i)) seen.set(s.i, s);
    return { ...older, ...newer, s: [...seen.values()], d: [...gone], n: Math.max(a.n ?? 1, b.n ?? 1) };
  }
  if (key.startsWith('q:')) {
    const h = new Map();
    for (const e of [...(older.h ?? []), ...(newer.h ?? [])]) h.set(e[0], e);
    const all = [...h.values()].sort((x, y) => x[0] - y[0]);
    const out = { ...newer, h: all.slice(-12) };
    if (all.length) {
      const first = [a.f, b.f, all[0][4] === undefined ? all[0].slice(0, 2) : [all[0][0], all[0][1], all[0][4]]].filter(Boolean);
      out.f = first.reduce((x, y) => (y[0] < x[0] ? y : x));
      out.n = Math.max(a.n ?? 0, b.n ?? 0, all.length);
    }
    return out;
  }
  if (key.startsWith('l:')) {
    const h = new Map();
    for (const e of [...(older.h ?? []), ...(newer.h ?? [])]) h.set(e[0], e);
    const all = [...h.values()].sort((x, y) => x[0] - y[0]).slice(-16);
    const no = all.filter((x) => !x[1]).length;
    return { ...newer, h: all, n: Math.max(a.n ?? 0, b.n ?? 0, all.length), e: Math.max(a.e ?? 0, b.e ?? 0, no) };
  }
  return newer;
}
