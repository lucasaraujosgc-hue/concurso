// Lê a pasta content/ inteira. Usado pelo Vite (build), pelo validador e pelos testes.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseEdital, parseExtras, parseLessons } from '../src/content/parse';
import type { Content, Question } from '../src/content/types';

export function loadContent(root = process.cwd()): { content: Content; errors: string[]; files: string[] } {
  const errors: string[] = [];
  const files: string[] = [];
  const dir = join(root, 'content');
  const read = (p: string) => {
    files.push(p);
    return readFileSync(p, 'utf8');
  };
  const lessons = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .flatMap((f) => parseLessons(read(join(dir, f)), (m) => errors.push(`${f}: ${m}`)));
  const exDir = join(dir, 'questoes');
  for (const f of (existsSync(exDir) ? readdirSync(exDir) : []).filter((x) => x.endsWith('.md')).sort())
    for (const q of parseExtras(read(join(exDir, f)), (m) => errors.push(`questoes/${f}: ${m}`))) {
      const l = lessons.find((x) => x.id === q.l);
      if (!l) errors.push(`questoes/${f}: aula inexistente ${q.l}`);
      else if (l.qs.some((x) => x.id === q.id)) errors.push(`questoes/${f}: questão repetida em ${q.l}`);
      else l.qs.push(q);
    }
  const edDir = join(dir, 'editais');
  const editais = (existsSync(edDir) ? readdirSync(edDir) : [])
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parseEdital(read(join(edDir, f)), (m) => errors.push(`editais/${f}: ${m}`)));
  const bankDir = join(dir, 'banco');
  const banco = (existsSync(bankDir) ? readdirSync(bankDir) : [])
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((f) => JSON.parse(read(join(bankDir, f))) as Question[]);
  return { content: { lessons, editais, banco }, errors, files };
}
