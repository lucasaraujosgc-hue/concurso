// Exercícios de conta com números sorteados: toda semente tem de dar uma questão válida.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GERADAS, baseId, five, made, renew } from '../src/content/geradas';
import { loadContent } from '../scripts/load';

const strip = (h: string) => h.replace(/<[^>]+>/g, '');
const lessons = new Set(loadContent().content.lessons.map((l) => l.id));

test('modelos: cinco alternativas diferentes, sem lixo, e a explicação chega à resposta', () => {
  assert.equal(new Set(GERADAS.map((q) => q.id)).size, GERADAS.length);
  for (const g of GERADAS) {
    assert.ok(g.l && lessons.has(g.l), g.id);
    const seen = new Set<string>();
    for (let i = 0; i < 250; i++) {
      const id = `${g.id}~${(i * 7919).toString(36)}`;
      const q = made(id)!;
      assert.equal(q.id, g.id, 'o histórico fica no modelo');
      assert.equal(new Set(q.a).size, 5, `${id}: ${q.a.map(strip).join(' | ')}`);
      assert.ok(!/NaN|Infinity|undefined|null/.test(q.q + q.a.join() + q.x), id);
      assert.ok(!q.a.some((x) => /^(R\$|US\$)?[\u00a0 ]?[-−]/.test(strip(x))), `${id}: alternativa negativa`);
      assert.ok(strip(q.x!).includes(strip(q.a[0]).replace(/ dias$| do PIB$/, '')), `${id}: ${strip(q.a[0])} não aparece na explicação`);
      seen.add(q.q);
    }
    assert.ok(seen.size >= 8, `${g.id}: só ${seen.size} variações`);
  }
});

test('modelos: a mesma semente refaz a mesma conta, e renovar troca os números', () => {
  const g = GERADAS[0].id;
  assert.deepEqual(made(`${g}~abc`), made(`${g}~abc`));
  const a = renew(g);
  assert.ok(a.startsWith(g + '~') && baseId(a) === g && baseId(renew(a)) === g);
  assert.ok(new Set(Array.from({ length: 12 }, () => made(renew(g))!.q)).size > 6);
  assert.equal(renew('tri-conceito.1'), 'tri-conceito.1');
  assert.equal(made('g.modelo.que-saiu~1'), undefined);
});

test('modelos: contas conferidas por outro caminho', () => {
  const num = (s: string) => Number(strip(s).replace(/[^\d,]/g, '').replace(',', '.'));
  const ints = (s: string) => [...strip(s).matchAll(/\d{1,3}(?:\.\d{3})*(?:,\d+)?/g)].map((m) => Number(m[0].replace(/\./g, '').replace(',', '.')));
  for (let i = 0; i < 120; i++) {
    const seed = i.toString(36);
    // PEPS, unidade por unidade
    const p = made(`g.cont-estoques.peps~${seed}`)!;
    const [q0, c0, q1, c1, v, pv] = ints(p.q);
    const fila = [...Array(q0).fill(c0), ...Array(q1).fill(c1)];
    assert.equal(num(p.a[0]), v * pv - fila.slice(0, v).reduce((a, b) => a + b, 0));
    // SAC, prestação por prestação
    const s = made(`g.rlm-financeira.sac~${seed}`)!;
    const [d, k, j, n] = ints(s.q);
    let saldo = d;
    let pmt = 0;
    for (let m = 1; m <= n; m++) ((pmt = d / k + (saldo * j) / 100), (saldo -= d / k));
    assert.ok(Math.abs(num(s.a[0]) - pmt) < 0.006);
    // comissões, contando uma a uma
    const c = made(`g.rlm-contagem.pelo-menos~${seed}`)!;
    const [h, w, g] = ints(c.q);
    let t = 0;
    for (let b = 0; b < 1 << (h + w); b++) if (b.toString(2).replace(/0/g, '').length === g && b >> h) t++;
    assert.equal(num(c.a[0]), t);
  }
  assert.deepEqual(five(10, [10, 20, 20, -5, NaN], String).length, 5);
});
