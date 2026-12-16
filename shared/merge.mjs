// Regras de mesclagem usadas pelo app e pelo servidor.
// Cada registro é um JSON com `at` (hora da última mudança). Vale o mais novo, exceto:
//  ink:*  une os traços das duas versões e respeita os apagados
//  q:*    une o histórico de respostas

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
    return { ...newer, h: [...h.values()].sort((x, y) => x[0] - y[0]).slice(-12) };
  }
  return newer;
}
