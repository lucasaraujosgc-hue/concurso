/** Disciplinas. `ink` é a cor do selo, a mesma em todas as telas; `off` adia o começo na trilha (0–1). */
export interface Subject {
  t: string;
  short: string;
  ink: 'verde' | 'oliva' | 'azul' | 'carmim' | 'violeta' | 'magenta' | 'laranja' | 'petroleo' | 'ocre';
  off: number;
}

export const SUBJECTS: Record<string, Subject> = {
  met: { t: 'Método de estudo', short: 'Método', ink: 'laranja', off: 0 },
  tri: { t: 'Direito Tributário', short: 'Tributário', ink: 'verde', off: 0 },
  ref: { t: 'Reforma Tributária', short: 'Reforma', ink: 'oliva', off: 0.1 },
  ba: { t: 'Legislação da Bahia', short: 'SEFAZ-BA', ink: 'verde', off: 0.22 },
  mun: { t: 'Tributos Municipais', short: 'Municipal', ink: 'verde', off: 0.25 },
  fed: { t: 'Legislação Tributária Federal', short: 'Federais', ink: 'verde', off: 0.28 },
  con: { t: 'Direito Constitucional', short: 'Constitucional', ink: 'azul', off: 0 },
  adm: { t: 'Direito Administrativo', short: 'Administrativo', ink: 'azul', off: 0.02 },
  prev: { t: 'Direito Previdenciário', short: 'Previdenciário', ink: 'azul', off: 0.35 },
  adu: { t: 'Legislação Aduaneira', short: 'Aduaneira', ink: 'petroleo', off: 0.4 },
  cin: { t: 'Comércio Internacional', short: 'Comércio Int.', ink: 'petroleo', off: 0.35 },
  cont: { t: 'Contabilidade', short: 'Contabilidade', ink: 'carmim', off: 0 },
  aud: { t: 'Auditoria', short: 'Auditoria', ink: 'carmim', off: 0.3 },
  rlm: { t: 'Raciocínio Lógico e Matemática', short: 'RLM', ink: 'violeta', off: 0 },
  est: { t: 'Estatística', short: 'Estatística', ink: 'violeta', off: 0.2 },
  dad: { t: 'Fluência em Dados e Informática', short: 'Dados e TI', ink: 'magenta', off: 0.1 },
  por: { t: 'Língua Portuguesa', short: 'Português', ink: 'laranja', off: 0 },
  ing: { t: 'Língua Inglesa', short: 'Inglês', ink: 'laranja', off: 0.25 },
  eco: { t: 'Economia e Finanças Públicas', short: 'Economia', ink: 'ocre', off: 0.3 },
  agp: { t: 'Administração Geral e Pública', short: 'Adm. Pública', ink: 'ocre', off: 0.25 },
  igr: { t: 'Igualdade Racial e de Gênero', short: 'Igualdade', ink: 'azul', off: 0.5 },
};
