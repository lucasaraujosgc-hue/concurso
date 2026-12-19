// Lei seca: endereços, texto das normas, trechos, correção da escrita, níveis, mescla e o estilo prova.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { mergeDoc } from '../shared/merge.mjs';
import { cite, find, fromKey, keyOf, labelOf, parseLei, parseTrechos, toPath, type Lei, type Trecho } from '../src/content/leis';
import { canWrite, FIRM_DAYS, levelTrecho, plainText, sameWords, type TrechoDoc } from '../src/lib/letra';
import { boot } from './app';

const DAY = 864e5;
const read = (dir: string) => readdirSync(`content/${dir}`).filter((f) => f.endsWith('.md') && f !== 'aulas.md');
const leis = new Map<string, Lei>();
for (const f of read('leis')) {
  const errs: string[] = [];
  leis.set(f.slice(0, -3), parseLei(readFileSync(`content/leis/${f}`, 'utf8'), (m) => errs.push(m)));
  assert.deepEqual(errs, [], `${f}: ${errs.join('; ')}`);
}
const trecho = (w: string, x: string[], p = '1'): Trecho => ({ id: `t:${p}:${w}`, lei: 't', p, c: 'p', w, x });

test('endereços: o rótulo da lei vira caminho, e o caminho volta ao rótulo e à chave do servidor', () => {
  assert.deepEqual(labelOf('XII-A - IBS e CBS incidentes sobre:'), { kind: 'inc', n: 'XII-A', rest: 'IBS e CBS incidentes sobre:' });
  assert.equal(labelOf('§ 1º-A A alíquota efetiva')?.n, '1-A');
  assert.equal(labelOf('Parágrafo único. O texto')?.n, 'u');
  assert.equal(labelOf('Pena - reclusão, de 2 (dois) a 5 (cinco) anos')?.kind, 'pena');
  const casos: [string, string, string][] = [
    ['113 §1 I a', '113§1.I.a', 'art. 113, § 1º, I, "a"'],
    ['113 pu', '113§u', 'art. 113, p. único'],
    ['316 §1 pena', '316§1.pena', 'art. 316, § 1º, pena'],
    ['13 §1 XII-A a', '13§1.XII-A.a', 'art. 13, § 1º, XII-A, "a"'],
    ['18 §1-A', '18§1-A', 'art. 18, § 1º-A'],
  ];
  for (const [escrito, caminho, citado] of casos) {
    assert.equal(toPath(escrito), caminho);
    assert.equal(cite(caminho), citado);
    // a chave do servidor não leva "§" e volta igual
    assert.ok(!keyOf(caminho).includes('§'));
    assert.equal(fromKey(keyOf(caminho)), caminho);
  }
});

test('texto das normas: cada uma tem fonte e data, e nenhum dispositivo virou letra solta', () => {
  assert.ok(leis.size >= 37, `${leis.size} normas`);
  for (const [id, l] of leis) {
    assert.match(l.fonte, /^https:\/\//, id);
    assert.match(l.texto, /^\d{4}-\d{2}-\d{2}$/, id);
    for (const p of l.pages)
      for (const a of p.arts)
        for (const [path, t] of a.d) {
          // "XII-A *(Vide…)*" já virou o texto "A" do inciso XII
          assert.ok(!/^[A-Z][.;]?$/.test(t), `${id} ${path}: "${t}"`);
          assert.ok(t.trim().length > 0, `${id} ${path} vazio`);
        }
  }
  // o § 1º do art. 18 do Simples existe ao lado do § 1º-A
  const simples = leis.get('lc123')!.pages.flatMap((p) => p.arts).find((a) => a.a === '18')!;
  assert.ok(simples.d.some(([p, t]) => p === '18§1' && t.startsWith('Para efeito de determinação da alíquota nominal')));
  assert.ok(simples.d.some(([p]) => p === '18§1-A'));
});

test('trechos: as palavras estão no texto, a troca é outra coisa e o endereço existe', () => {
  let n = 0;
  for (const f of read('letra')) {
    const id = f.slice(0, -3);
    const l = leis.get(id);
    assert.ok(l, `trechos sem norma: ${f}`);
    const disp = new Map(l.pages.flatMap((p) => p.arts.flatMap((a) => a.d)).map((d) => [d[0], d[1]]));
    const errs: string[] = [];
    const ts = parseTrechos(id, readFileSync(`content/letra/${f}`, 'utf8'), (m) => errs.push(m));
    assert.deepEqual(errs, [], `${f}: ${errs.join('; ')}`);
    for (const t of ts) {
      const text = disp.get(t.p);
      assert.ok(text, `${id} ${t.p}: dispositivo inexistente`);
      assert.ok(find(text, t.w, t.k ?? 0) >= 0, `${id} ${t.p}: "${t.w}" não está no texto`);
      assert.ok(t.x.length > 0, `${id} ${t.p}: sem troca`);
      for (const x of t.x) assert.notEqual(plainText(x), plainText(t.w), `${id} ${t.p}: troca igual à lei`);
      n++;
    }
    // o mesmo alvo não aparece duas vezes
    assert.equal(new Set(ts.map((t) => t.id)).size, ts.length, `${f}: trecho repetido`);
  }
  assert.ok(n > 2500, `${n} trechos`);
});

test('escrever de memória: acento, caixa, artigo e número por extenso não contam; número errado e troca da banca não passam', () => {
  const prazo = trecho('5 (cinco) anos', ['8 (oito) anos', '3 (três) anos']);
  assert.equal(sameWords('5 anos', prazo), 2);
  assert.equal(sameWords('cinco anos', prazo), 2);
  assert.equal(sameWords('8 anos', prazo), 0);
  const conceito = trecho('influência significativa', ['controle compartilhado']);
  assert.equal(sameWords('Influencia significativa', conceito), 2);
  assert.equal(sameWords('a influência significativa', conceito), 2);
  assert.equal(sameWords('influencia signifcativa', conceito), 1);
  assert.equal(sameWords('controle compartilhado', conceito), 0);
  assert.equal(sameWords('', conceito), 0);
  // frase longa não é pedida por escrito
  assert.ok(canWrite(conceito));
  assert.ok(!canWrite(trecho('exceto no caso da microempresa e da empresa de pequeno porte que se dediquem', ['x'])));
});

test('nível do trecho: firme só com acertos em três dias, um deles sem opções na tela; o erro volta a reforçar', () => {
  const t = trecho('20% (vinte por cento)', ['10% (dez por cento)']);
  const d0 = Date.UTC(2027, 0, 4, 12);
  const doc = (h: NonNullable<TrechoDoc['h']>, iv = 20): TrechoDoc => ({ h, iv, at: h.at(-1)![0] }) as TrechoDoc;
  assert.equal(levelTrecho(t, undefined, d0), 'novo');
  // três dias, o último escrito de memória
  const firme = doc([[d0, 1, 0, 9], [d0 + DAY, 1, 1, 9], [d0 + 3 * DAY, 1, 2, 9]]);
  assert.equal(FIRM_DAYS, 3);
  assert.equal(levelTrecho(t, firme, d0 + 3 * DAY + 3600e3), 'dominado');
  // três acertos no mesmo dia não bastam
  assert.equal(levelTrecho(t, doc([[d0, 1, 0, 9], [d0 + 60e3, 1, 1, 9], [d0 + 120e3, 1, 2, 9]]), d0 + 3600e3), 'consolidar');
  // só com opções na tela também não
  assert.equal(levelTrecho(t, doc([[d0, 1, 0, 9], [d0 + DAY, 1, 1, 9], [d0 + 3 * DAY, 1, 1, 9]]), d0 + 3 * DAY + 3600e3), 'consolidar');
  // errou depois de firme: volta a reforçar
  assert.equal(levelTrecho(t, doc([...(firme.h ?? []), [d0 + 9 * DAY, 0, 1, 9]]), d0 + 9 * DAY + 60e3), 'reforcar');
});

test('mescla entre aparelhos: as respostas dos dois lados se somam, sem repetir, e os erros não se perdem', () => {
  const a = { at: 10, h: [[1, 1, 0, 8], [3, 0, 1, 8]], n: 2, e: 1 };
  const b = { at: 20, h: [[1, 1, 0, 8], [2, 1, 2, 8]], n: 2, e: 0 };
  const m = mergeDoc<any>('l:ctn:174:5-cinco-anos', a, b);
  assert.deepEqual(m.h.map((x: number[]) => x[0]), [1, 2, 3]);
  assert.equal(m.n, 3);
  assert.equal(m.e, 1);
  // a ordem de chegada não muda o resultado
  assert.deepEqual(mergeDoc<any>('l:ctn:174:5-cinco-anos', b, a).h, m.h);
});

let A: Awaited<ReturnType<typeof boot>>;
before(async () => {
  A = await boot();
});
after(async () => {
  await A.close();
});

test('estilo prova: cinco dispositivos diferentes, uma só alternativa destoa e nenhuma fica pela metade', async () => {
  let itens = 0;
  for (const lei of ['ctn', 'lc123', 'l6404', 'cp', 'l8987', 'ra']) {
    const s = await A.treino.buildLei('prova', '', new URLSearchParams({ lei, n: '6' }));
    assert.ok(typeof s !== 'string', `${lei}: ${s}`);
    for (const x of s.steps) {
      assert.equal(x.k, 'q');
      if (x.k !== 'q') continue;
      const it = A.treino.itemOf(x);
      assert.ok(it, `${lei}: questão sem alternativas`);
      assert.equal(it.alts.length, 5);
      const ts = x.ids.map((id) => A.lei.trechoOf(id)!);
      assert.equal(new Set(ts.map((t) => t.p)).size, 5, `${lei}: dispositivo repetido`);
      // pede a correta: quatro trocadas; pede a incorreta: só uma
      const trocadas = it.alts.filter((a) => a.wrong).length;
      assert.equal(trocadas, it.neg ? 1 : 4);
      assert.ok(it.neg ? !!it.alts[it.right].wrong : !it.alts[it.right].wrong);
      for (const a of it.alts) {
        assert.ok(!/:\s*$/.test(a.s) && !a.s.includes('[…]'), `${lei}: "${a.s.slice(0, 80)}"`);
        assert.ok(!/[,;]\s*[,.;:]/.test(a.s), `${lei}: pontuação dobrada em "${a.s.slice(0, 80)}"`);
        assert.ok(a.s.length <= 600, `${lei}: alternativa longa demais`);
      }
      itens++;
    }
  }
  assert.ok(itens >= 20, `${itens} questões`);
});

test('busca nas leis: o que a pessoa digita leva ao dispositivo certo', async () => {
  assert.deepEqual(A.lei.citation('ctn 174'), { lei: 'ctn', a: '174', p: '174' });
  assert.deepEqual(A.lei.citation('art. 150, VI, a, da CF'), { lei: 'cf', a: '150', p: '150.VI.a' });
  assert.equal(A.lei.citation('lc 123 art 17')?.lei, 'lc123');
  assert.equal(A.lei.citation('art. 41 da 8.112')?.p, '41');
  assert.equal(A.lei.citation('CP 334-A')?.a, '334-A');
  assert.equal(A.lei.citation('lei 99.999 art 1'), null);
});
