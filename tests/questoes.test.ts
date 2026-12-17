// As questões próprias, como o estudante as recebe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/load';

const { content } = loadContent();
const qs = content.lessons.flatMap((l) => l.qs.map((q) => ({ ...q, l: l.id })));
const text = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('questões próprias: cinco alternativas diferentes, explicação e nenhuma marca de formatação sobrando', () => {
  for (const q of qs) {
    const a = q.a.map(text);
    assert.equal(a.length, 5, q.id);
    assert.equal(new Set(a).size, 5, `${q.id}: alternativa repetida`);
    assert.ok(text(q.x ?? '').length > 12, `${q.id}: sem explicação`);
    const prose = [q.q, q.x, ...q.a].join('\n').replace(/<(pre|code)>[\s\S]*?<\/\1>/g, ''); // em Python, ** é potência
    assert.doesNotMatch(prose, /@@@|\[texto:|\*\*|^\?\?\?|^=== /m, q.id);
  }
});

test('texto de apoio: cada questão do texto o traz inteiro, aberto, antes do enunciado', () => {
  const withText = qs.filter((q) => q.q.includes('class="apoio"'));
  assert.ok(withText.length >= 15);
  const uses = new Map<string, number>();
  for (const q of withText) {
    const t = q.q.slice(0, q.q.indexOf('</details>'));
    uses.set(t, (uses.get(t) ?? 0) + 1);
  }
  assert.ok(uses.size >= 5 && [...uses.values()].every((n) => n >= 2), 'texto com uma questão só não precisa ser comum');
  for (const q of withText) {
    assert.match(q.q, /^<details class="apoio" open>/, q.id);
    assert.ok(text(q.q.split('</details>')[1]).length > 20, `${q.id}: sem enunciado depois do texto`);
  }
});

test('a alternativa certa não se entrega pelo tamanho', () => {
  const long = qs.filter((q) => Math.max(...q.a.map((a) => text(a).length)) > 25);
  const tell = long.filter((q) => text(q.a[0]).length > Math.max(...q.a.slice(1).map((a) => text(a).length)));
  // ao acaso seria 1 em 5
  assert.ok(tell.length / long.length < 0.33, `a certa é a mais comprida em ${Math.round((100 * tell.length) / long.length)}% delas`);
});
