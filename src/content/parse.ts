// Lê o material em texto simples (content/*.md) e devolve aulas, flashcards e questões.
// Formato descrito no README. Usado no build, no validador e nos testes.
import type { Block, BlockType, Edital, EditalSubject, Lesson, Question } from './types';

export class ParseError extends Error {}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** FNV-1a em base 36: curto e suficiente para identificar blocos. */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** **negrito**, *itálico*, ***ambos*** e `código`, sempre com o texto escapado. */
export function inline(src: string, onError?: (m: string) => void): string {
  const parts = src.split(/(`[^`]+`)/g);
  let out = '';
  const stack: ('strong' | 'em')[] = [];
  const toggle = (tag: 'strong' | 'em') => {
    const at = stack.lastIndexOf(tag);
    if (at < 0) {
      stack.push(tag);
      out += `<${tag}>`;
      return;
    }
    const reopen: ('strong' | 'em')[] = [];
    while (stack.length > at) {
      const top = stack.pop()!;
      out += `</${top}>`;
      if (top !== tag) reopen.unshift(top);
    }
    for (const r of reopen) {
      stack.push(r);
      out += `<${r}>`;
    }
  };
  for (const part of parts) {
    if (part.length > 1 && part.startsWith('`') && part.endsWith('`')) {
      out += `<code>${esc(part.slice(1, -1))}</code>`;
      continue;
    }
    for (const tok of part.split(/(\\\*|\*{1,3})/g)) {
      if (tok === '\\*') out += '*';
      else if (tok === '*') toggle('em');
      else if (tok === '**') toggle('strong');
      else if (tok === '***') {
        // fecha na ordem certa se ambos estiverem abertos; senão abre os dois
        if (stack.includes('strong') && stack.includes('em')) {
          const top = stack[stack.length - 1];
          toggle(top);
          toggle(top === 'em' ? 'strong' : 'em');
        } else {
          toggle('strong');
          toggle('em');
        }
      } else out += esc(tok);
    }
  }
  if (stack.length) {
    onError?.(`marcação sem fechar em: ${src.slice(0, 90)}`);
    while (stack.length) out += `</${stack.pop()}>`;
  }
  return out;
}

const isRow = (l: string) => l.startsWith('|');
const isSep = (l: string) => /^\|[\s:|-]+\|$/.test(l);
const cells = (l: string) =>
  l
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.replace(/\\\|/g, '|').trim());

function table(rows: string[], err: (m: string) => void) {
  const hasHead = rows.length > 1 && isSep(rows[1]);
  const body = rows.filter((r) => !isSep(r)).map(cells);
  const cols = body[0].length;
  for (const r of body) if (r.length !== cols) err(`tabela com colunas desiguais: | ${r.join(' | ')} |`);
  const tr = (r: string[], tag: string) => `<tr>${r.map((c) => `<${tag}>${inline(c, err)}</${tag}>`).join('')}</tr>`;
  const head = hasHead ? `<thead>${tr(body[0], 'th')}</thead>` : '';
  const rest = hasHead ? body.slice(1) : body;
  return `<table data-cols="${cols}">${head}<tbody>${rest.map((r) => tr(r, 'td')).join('')}</tbody></table>`;
}

/** Enunciados: cada linha é um parágrafo; linhas com | viram tabela. */
export function rich(lines: string[], err: (m: string) => void = () => {}): string {
  let html = '';
  for (let i = 0; i < lines.length; i++) {
    if (isRow(lines[i])) {
      const rows: string[] = [];
      while (i < lines.length && isRow(lines[i])) rows.push(lines[i++]);
      i--;
      html += table(rows, err);
    } else if (lines[i].startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      html += `<pre>${esc(code.join('\n'))}</pre>`;
    } else if (lines[i].trim()) html += `<p>${inline(lines[i].trim(), err)}</p>`;
  }
  return html;
}

const CALLOUT: Record<string, BlockType> = { '!! ': 'trap', '=> ': 'tip', '§§ ': 'law' };

/** Texto corrigido depois de publicado: mantém o id antigo do bloco, e a tinta que já estava nele não sai do lugar. */
const KEEP = /^\[id: ([\w-]+)\]\s*$/;

export function parseBody(lines: string[], err: (m: string) => void): Block[] {
  const blocks: Block[] = [];
  const seen = new Map<string, number>();
  let keep = '';
  const push = (t: BlockType, html: string) => {
    const base = keep || hash(t + html);
    keep = '';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    // fórmulas compridas podem quebrar dentro da tabela; entra depois do id, para as anotações não saírem do lugar
    blocks.push({ id: n ? `${base}-${n}` : base, t, html: t === 'table' ? html.replace(/·|\)\//g, '$&<wbr>') : html });
  };
  const special = (l: string) =>
    !l.trim() || KEEP.test(l) || /^#{2,3} /.test(l) || isRow(l) || /^\s*- /.test(l) || /^\d+\. /.test(l) || l.slice(0, 3) in CALLOUT || l.startsWith('```') || l.startsWith('$$ ') || l.startsWith('> ');
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      i++;
    } else if (KEEP.test(l)) {
      keep = KEEP.exec(l)![1];
      i++;
    } else if (/^### /.test(l)) {
      push('h3', inline(l.slice(4), err));
      i++;
    } else if (/^## /.test(l)) {
      push('h2', inline(l.slice(3), err));
      i++;
    } else if (l.startsWith('$$ ')) {
      const f: string[] = [];
      while (i < lines.length && lines[i].startsWith('$$ ')) f.push(inline(lines[i++].slice(3), err));
      push('formula', f.join('<br>'));
    } else if (l.startsWith('> ')) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) q.push(inline(lines[i++].slice(2), err));
      push('quote', q.join('<br>'));
    } else if (l.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      push('code', esc(code.join('\n')));
    } else if (isRow(l)) {
      const rows: string[] = [];
      while (i < lines.length && isRow(lines[i])) rows.push(lines[i++]);
      push('table', table(rows, err));
    } else if (l.slice(0, 3) in CALLOUT) {
      const t = CALLOUT[l.slice(0, 3)];
      const txt = [l.slice(3)];
      i++;
      while (i < lines.length && !special(lines[i])) txt.push(lines[i++]);
      push(t, txt.map((x) => inline(x, err)).join('<br>'));
    } else if (/^- /.test(l) || /^\d+\. /.test(l)) {
      const ordered = /^\d/.test(l);
      const start = ordered ? Number(l.match(/^\d+/)![0]) : 1;
      let html = '';
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i]) : /^- /.test(lines[i]))) {
        let li = inline(lines[i].replace(ordered ? /^\d+\. / : /^- /, ''), err);
        i++;
        if (i < lines.length && /^\s{2,}- /.test(lines[i])) {
          let sub = '';
          while (i < lines.length && /^\s{2,}- /.test(lines[i])) sub += `<li>${inline(lines[i++].replace(/^\s+- /, ''), err)}</li>`;
          li += `<ul>${sub}</ul>`;
        }
        html += `<li>${li}</li>`;
      }
      push(ordered ? 'ol' : 'ul', ordered && start > 1 ? `<ol start="${start}">${html}</ol>` : ordered ? `<ol>${html}</ol>` : `<ul>${html}</ul>`);
    } else if (/^\s+- /.test(l)) {
      err(`item de lista com recuo solto: ${l}`);
      i++;
    } else {
      const txt: string[] = [];
      do txt.push(lines[i++]);
      while (i < lines.length && !special(lines[i]));
      push('p', txt.map((x) => inline(x.trim(), err)).join('<br>'));
    }
  }
  return blocks;
}

/** Texto de apoio usado por várias questões: abre junto com cada uma. */
const support = (title: string, html: string) => `<details class="apoio" open><summary>${esc(title)}</summary>${html}</details>`;

function parseQuestion(chunk: string[], lesson: string, n: number, err: (m: string) => void, before = ''): Question | null {
  const head = chunk[0].trim().split(/\s+/);
  const at = chunk.findIndex((l) => l.startsWith('= '));
  if (at < 0) {
    err(`${lesson}: questão ${n} sem alternativa correta`);
    return null;
  }
  const wrong = chunk.slice(at + 1).filter((l) => l.startsWith('- '));
  const xAt = chunk.findIndex((l) => l.startsWith('> '));
  if (wrong.length !== 4) err(`${lesson}: questão ${n} com ${wrong.length} alternativas erradas (esperado: 4)`);
  if (xAt < 0) err(`${lesson}: questão ${n} sem explicação`);
  const stray = chunk.slice(at + 1, xAt < 0 ? undefined : xAt).filter((l) => l.trim() && !l.startsWith('- '));
  if (stray.length) err(`${lesson}: questão ${n} com linha solta: ${stray[0]}`);
  const a = [chunk[at].slice(2), ...wrong.map((l) => l.slice(2))].map((l) => inline(l.trim(), err));
  if (new Set(a).size !== a.length) err(`${lesson}: questão ${n} com alternativas repetidas`);
  return {
    id: `${lesson}.${n}`,
    b: head[0],
    n: Number(head[1]) || 2,
    q: before + rich(chunk.slice(1, at), err),
    a,
    x: xAt < 0 ? undefined : rich([chunk[xAt].slice(2), ...chunk.slice(xAt + 1)].map((l) => l.replace(/^> /, '')), err),
    l: lesson,
  };
}

/**
 * Questões extras (content/questoes/*.md): blocos "=== id-da-aula" seguidos de questões no mesmo formato das aulas.
 * Um texto comum a várias questões vem antes delas, em "@@@ nome | Título", e cada uma o chama com "[texto: nome]".
 */
export function parseExtras(text: string, err: (m: string) => void): Question[] {
  return text
    .replace(/\r/g, '')
    .split(/^=== /m)
    .slice(1)
    .flatMap((raw) => {
      const id = raw.slice(0, raw.indexOf('\n')).trim();
      const texts = new Map<string, string>();
      let n = 0;
      return raw
        .split(/^(?=\?\?\? |@@@ )/m)
        .slice(1)
        .flatMap((c) => {
          const lines = c.split('\n');
          if (c.startsWith('@@@ ')) {
            const [name, title = 'Texto'] = lines[0].slice(4).split('|').map((x) => x.trim());
            texts.set(name, support(title, rich(lines.slice(1), (m) => err(`${id}, texto ${name}: ${m}`))));
            return [];
          }
          n++;
          lines[0] = lines[0].slice(4);
          const ref = /^\[texto: (\S+)\]$/.exec(lines[1]?.trim() ?? '')?.[1];
          if (ref && !texts.has(ref)) err(`${id}, questão extra ${n}: texto de apoio inexistente (${ref})`);
          const chunk = ref ? [lines[0], ...lines.slice(2)] : lines;
          const q = parseQuestion(chunk, id, n, (m) => err(m.startsWith(id) ? m : `${id}, questão extra ${n}: ${m}`), ref ? (texts.get(ref) ?? '') : '');
          // o id vem do enunciado, para o histórico resistir a mudanças de ordem
          return q ? [{ ...q, id: `${id}.x${hash(q.q)}` }] : [];
        });
    });
}

export function parseLessons(text: string, err: (m: string) => void): Lesson[] {
  const out: Lesson[] = [];
  for (const raw of text.replace(/\r/g, '').split(/^=== /m).slice(1)) {
    const lines = raw.split('\n');
    const id = lines[0].trim();
    const fail = (m: string) => err(m.startsWith(id) ? m : `${id}: ${m}`);
    const dash = lines.indexOf('---');
    const meta: Record<string, string> = {};
    for (const l of lines.slice(1, dash)) {
      const m = l.match(/^([a-z]): (.*)$/);
      if (m) meta[m[1]] = m[2].trim();
      else if (l.trim()) fail(`cabeçalho estranho: ${l}`);
    }
    const rest = lines.slice(dash + 1);
    const plus = rest.indexOf('+++');
    if (dash < 0 || plus < 0) {
      fail('faltam as marcas --- ou +++');
      continue;
    }
    const after = rest.slice(plus + 1);
    const firstQ = after.findIndex((l) => l.startsWith('??? '));
    const cardLines = (firstQ < 0 ? after : after.slice(0, firstQ)).filter((l) => l.trim());
    const cards = cardLines.map((l, i) => {
      const at = l.indexOf(' :: ');
      if (at < 0) fail(`flashcard sem "::": ${l}`);
      return { id: `${id}.c${i + 1}`, q: inline(l.slice(0, at), fail), a: inline(l.slice(at + 4), fail) };
    });
    const qs: Question[] = [];
    if (firstQ >= 0) {
      const chunks = after
        .slice(firstQ)
        .join('\n')
        .split(/^\?\?\? /m)
        .slice(1);
      chunks.forEach((c, i) => {
        const q = parseQuestion(c.split('\n'), id, i + 1, fail);
        if (q) qs.push(q);
      });
    }
    if (!meta.t) fail('sem título');
    if (!Number(meta.m)) fail('sem duração');
    out.push({
      id,
      s: id.split('-')[0],
      t: meta.t ?? id,
      m: Number(meta.m) || 30,
      k: (meta.k ?? '').split(',').map((x) => x.trim()).filter(Boolean),
      f: meta.f ?? '',
      blocks: parseBody(rest.slice(0, plus), fail),
      cards,
      qs,
    });
  }
  return out;
}

/** Edital verticalizado: content/editais/*.md */
export function parseEdital(text: string, err: (m: string) => void): Edital {
  const [head, body = ''] = text.replace(/\r/g, '').split(/^---$/m);
  const meta: Record<string, string> = {};
  const parts: Edital['parts'] = [];
  for (const l of head.split('\n')) {
    const at = l.indexOf(':');
    if (at < 0) continue;
    const key = l.slice(0, at).trim();
    const val = l.slice(at + 1).trim();
    if (key === 'parte') {
      const [id, t, min, time] = val.split('|').map((x) => x.trim());
      parts.push({ id, t, min: Number(min) || 0, time: Number(time) || 0 });
    } else meta[key] = val;
  }
  const subjects: EditalSubject[] = [];
  for (const l of body.split('\n')) {
    if (l.startsWith('# ')) {
      const [t, part, q, p] = l.slice(2).split('|').map((x) => x.trim());
      if (!parts.some((x) => x.id === part)) err(`${meta.id}: disciplina "${t}" em parte inexistente (${part})`);
      subjects.push({ t, part, q: Number(q) || 0, p: Number(p) || 1, topics: [] });
    } else if (l.startsWith('- ')) {
      const refs = [...l.matchAll(/@([a-z0-9-]+)/g)].map((m) => m[1]);
      subjects.at(-1)?.topics.push({ t: l.slice(2).replace(/\s*@[a-z0-9-]+/g, '').trim(), l: refs });
    } else if (l.trim()) err(`${meta.id}: linha estranha no edital: ${l}`);
  }
  if (meta.prova && !/^\d{4}-\d\d-\d\d$/.test(meta.prova)) err(`${meta.id}: data da prova fora do formato AAAA-MM-DD`);
  for (const k of ['id', 'nome', 'curto', 'banca', 'situacao', 'base', 'fonte']) if (!meta[k]) err(`edital sem o campo ${k}`);
  return { ...(meta as unknown as Edital), parts, subjects };
}
