// Propostas de discursiva (content/discursivas/*.md). Formato no README.
import { inline } from './parse';
import type { Discursiva } from './types';

/** Cada questão vale 30 pontos no edital: 27 pelo conteúdo do espelho e 3 pela exposição (estimativa do app). */
export const PONTOS = 30;
export const EXPOSICAO = 3;
export const CONTEUDO = PONTOS - EXPOSICAO;
/** linhas que o edital pede (item 9.7.1) */
export const MIN_LINHAS = 20;
export const MAX_LINHAS = 30;
/** letras numa linha da folha, escrita à mão, para estimar o tamanho de um texto */
export const POR_LINHA = 72;

const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '.');
/** Linhas que um texto ocupa à mão, cada parágrafo começando numa linha nova. */
export const linhasDe = (paras: string[]) => paras.reduce((a, p) => a + Math.max(1, Math.ceil(plain(p).length / POR_LINHA)), 0);

/**
 * `=== id | título`, cabeçalho (`s:`, `aulas:`, `min:`), `---`, enunciado com os quesitos (`a) …`),
 * e as partes `--- espelho` (`a 9: o que se espera`), `--- modelo` e `--- erros` (`- erro`).
 */
export function parseDiscursivas(src: string, onError: (m: string) => void): Discursiva[] {
  const out: Discursiva[] = [];
  const blocks = src.split(/^=== /m).slice(1);
  for (const b of blocks) {
    const lines = b.split('\n');
    const [id, t] = lines[0].split('|').map((x) => x.trim());
    const err = (m: string) => onError(`${id}: ${m}`);
    if (!id || !t) {
      onError(`proposta sem id ou título: "${lines[0]}"`);
      continue;
    }
    const d: Discursiva = { id, t, s: '', aulas: [], min: 40, h: [], q: [], e: [], m: [], x: [] };
    let part: 'cab' | 'enun' | 'espelho' | 'modelo' | 'erros' = 'cab';
    let para: string[] = [];
    const flush = () => {
      if (!para.length) return;
      const text = para.join(' ').trim();
      para = [];
      if (part === 'enun') d.h.push(inline(text, err));
      else if (part === 'modelo') d.m.push(inline(text, err));
    };
    for (const raw of lines.slice(1)) {
      const line = raw.trimEnd();
      const sec = /^---\s*(espelho|modelo|erros)?\s*$/.exec(line);
      if (sec) {
        flush();
        if (!sec[1] && part !== 'cab') err('separador "---" fora do lugar');
        part = (sec[1] as typeof part) ?? 'enun';
        continue;
      }
      if (part === 'cab') {
        const m = /^(\w+):\s*(.*)$/.exec(line);
        if (!line.trim() || line.startsWith('#')) continue;
        if (!m) err(`linha de cabeçalho inválida: "${line}"`);
        else if (m[1] === 's') d.s = m[2].trim();
        else if (m[1] === 'aulas') d.aulas = m[2].split(/[\s,]+/).filter(Boolean);
        else if (m[1] === 'min') d.min = Number(m[2]) || 40;
        else err(`campo desconhecido: ${m[1]}`);
        continue;
      }
      if (part === 'enun') {
        const q = /^([a-e])\)\s+(.+)$/.exec(line);
        if (q) {
          flush();
          d.q.push([q[1], inline(q[2], err)]);
        } else if (!line.trim()) flush();
        else para.push(line);
        continue;
      }
      if (part === 'espelho') {
        if (!line.trim()) continue;
        const m = /^([a-e])\s+(\d+(?:[.,]5)?):\s*(.+)$/.exec(line);
        if (!m) err(`item do espelho inválido: "${line}"`);
        else d.e.push([m[1], Number(m[2].replace(',', '.')), inline(m[3], err)]);
        continue;
      }
      if (part === 'modelo') {
        if (!line.trim()) flush();
        else para.push(line);
        continue;
      }
      if (part === 'erros') {
        if (!line.trim()) continue;
        if (!line.startsWith('- ')) err(`erro comum deve começar com "- ": "${line}"`);
        else d.x.push(inline(line.slice(2), err));
      }
    }
    flush();
    // conferências que não dependem do resto do material
    if (!d.h.length) err('sem enunciado');
    if (d.q.length < 2) err('precisa de pelo menos dois quesitos');
    const letters = d.q.map((x) => x[0]);
    if (letters.join('') !== 'abcde'.slice(0, letters.length)) err(`quesitos fora de ordem: ${letters.join(', ')}`);
    for (const l of letters) if (!d.e.some((x) => x[0] === l)) err(`o quesito ${l} não tem item no espelho`);
    for (const x of d.e) if (!letters.includes(x[0])) err(`item do espelho para quesito inexistente: ${x[0]}`);
    const total = d.e.reduce((a, x) => a + x[1], 0);
    if (total !== CONTEUDO) err(`o espelho soma ${total} pontos; deve somar ${CONTEUDO}`);
    if (!d.m.length) err('sem resposta-modelo');
    const n = linhasDe(d.m);
    if (n < MIN_LINHAS || n > MAX_LINHAS) err(`a resposta-modelo ocupa umas ${n} linhas; deve ficar entre ${MIN_LINHAS} e ${MAX_LINHAS}`);
    if (d.x.length < 2) err('poucos erros comuns');
    out.push(d);
  }
  return out;
}
