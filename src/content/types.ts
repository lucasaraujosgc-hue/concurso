import type { Faixa, LeiIndex, Trecho } from './leis';

export type BlockType = 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'table' | 'trap' | 'tip' | 'law' | 'formula' | 'code' | 'quote';

export interface Block {
  /** estável: deriva do texto, para as anotações à caneta continuarem no lugar */
  id: string;
  t: BlockType;
  html: string;
}

export interface Card {
  id: string;
  q: string;
  a: string;
}

/** De onde veio a questão. */
export type Origin = 'fiscal' | 'concurso' | 'oab' | 'autoral' | 'importada';
/** Situação da questão: gabarito oficial, conferida por você, importada ainda sem conferência, ou autoral. */
export type Check = 'oficial' | 'conferida' | 'pendente' | 'autoral';

export interface Question {
  id: string;
  /** banca: fgv, ces (Cesgranrio), fcc… */
  b: string;
  /** dificuldade 1–3 */
  n: number;
  /** enunciado (HTML seguro) */
  q: string;
  /** alternativas em HTML seguro; a primeira é sempre a correta */
  a: string[];
  /** explicação (HTML seguro) */
  x?: string;
  /** aula a que pertence */
  l?: string;
  /** origem, quando a questão é de prova real */
  src?: string;
  year?: number;
  /** posição da correta na prova, quando a ordem não pode mudar ("todas as anteriores", "as opções A e B") */
  fix?: number;
  /** disciplina, quando não foi possível ligar a uma aula */
  s?: string;
  /** modelo com números sorteados a cada sessão (content/geradas.ts) */
  g?: 1;
  /** origem e validação: preenchidas ao carregar (content/index.ts e lib/bank.ts) */
  o?: Origin;
  v?: Check;
}

export interface Lesson {
  id: string;
  s: string;
  t: string;
  m: number;
  k: string[];
  f: string;
  blocks: Block[];
  cards: Card[];
  qs: Question[];
}

export interface EditalTopic {
  t: string;
  l: string[];
}
export interface EditalSubject {
  t: string;
  part: string;
  /** nº de questões e peso de cada uma */
  q: number;
  p: number;
  topics: EditalTopic[];
}
export interface EditalPart {
  id: string;
  t: string;
  /** mínimo, em % dos pontos da parte */
  min: number;
  /** duração oficial, em minutos */
  time: number;
}
export interface Edital {
  id: string;
  nome: string;
  curto: string;
  banca: string;
  situacao: string;
  /** data da prova (AAAA-MM-DD), marcada ou estimada; vale até você informar outra */
  prova?: string;
  /** "sim" quando a data veio do próprio edital publicado (data provável), não de estimativa */
  marcada?: string;
  /** "sim" tira o edital da tela: não entra no foco, nas listas nem na escolha de concurso */
  oculto?: string;
  base: string;
  fonte: string;
  parts: EditalPart[];
  subjects: EditalSubject[];
}

export interface Content {
  lessons: Lesson[];
  editais: Edital[];
  banco: Question[];
  /** Lei Seca: normas sem o texto, trechos cobrados e os artigos de cada aula */
  leis: LeiIndex[];
  trechos: Trecho[];
  faixas: [string, Faixa[]][];
}
