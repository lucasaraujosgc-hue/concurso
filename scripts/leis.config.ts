// As normas da Lei Seca: de onde vem o texto e o que dele entra no app.
import type { LeiMeta } from '../src/content/leis';

export interface Fonte extends Omit<LeiMeta, 'ultima'> {
  src: string;
  kind: 'md' | 'json';
  ultima?: string;
  /** só estas faixas de artigos */
  arts?: [string, string][];
  /** começa e para no parágrafo que abre assim */
  from?: string;
  until?: string;
  /** a cópia traz também as redações antigas, riscadas na página oficial */
  riscado?: boolean;
  /** a lei usa títulos soltos, sem "Seção" */
  loose?: boolean;
  quiet?: boolean;
  /** tamanho máximo de uma página de leitura, em letras */
  max?: number;
  /** segunda cópia oficial, para completar o que a primeira perdeu */
  extra?: Pick<Fonte, 'src' | 'kind'>;
  /** erro de digitação da cópia: [como está, como é na lei] */
  fix?: Record<string, [string, string]>;
  /** observações escritas à mão, por dispositivo */
  obs?: Record<string, string>;
  /** redação nova que a cópia ainda não traz (só "Vide…"): [endereço, texto, norma que deu a redação], na ordem do texto */
  novo?: [string, string, string?][];
}
const CIV = 'https://www.planalto.gov.br/ccivil_03';
const OUT = '2026-10-13';

export const LEIS: Fonte[] = [
  { id: 'cf', src: 'cf.json', kind: 'json', curto: 'CF', nome: 'Constituição Federal', norma: 'CF/1988', de: 'da CF', s: 'con', fonte: `${CIV}/constituicao/constituicaocompilado.htm`, texto: '2026-12-17', arts: [['1', '232']], extra: { src: 'cf-ctresb.md', kind: 'md' } },
  { id: 'ctn', src: 'ctn.md', kind: 'md', curto: 'CTN', nome: 'Código Tributário Nacional', norma: 'Lei 5.172/1966', de: 'do CTN', s: 'tri', fonte: `${CIV}/leis/l5172compilado.htm`, texto: OUT },
  { id: 'paf', src: 'paf.md', kind: 'md', curto: 'Decreto 70.235', nome: 'Processo administrativo fiscal', norma: 'Decreto 70.235/1972', de: 'do Decreto 70.235/1972', s: 'tri', fonte: `${CIV}/decreto/d70235cons.htm`, texto: '2026-10-15' },
  { id: 'lc225', src: 'lc225.md', kind: 'md', curto: 'LC 225', nome: 'Código de Defesa do Contribuinte', norma: 'LC 225/2026', de: 'da LC 225/2026', s: 'tri', fonte: `${CIV}/leis/lcp/lcp225.htm`, texto: OUT },
  { id: 'l8137', src: 'l8137.md', kind: 'md', curto: 'Lei 8.137', nome: 'Crimes contra a ordem tributária', norma: 'Lei 8.137/1990', de: 'da Lei 8.137/1990', s: 'tri', fonte: `${CIV}/leis/l8137.htm`, texto: OUT },
  { id: 'lc105', src: 'lc105.md', kind: 'md', curto: 'LC 105', nome: 'Sigilo bancário', norma: 'LC 105/2001', de: 'da LC 105/2001', s: 'tri', fonte: `${CIV}/leis/lcp/lcp105.htm`, texto: OUT },
  { id: 'l6830', src: 'l6830.md', kind: 'md', curto: 'LEF', nome: 'Lei de Execuções Fiscais', norma: 'Lei 6.830/1980', de: 'da Lei 6.830/1980', s: 'tri', fonte: `${CIV}/leis/l6830.htm`, texto: OUT },
  { id: 'l8397', src: 'l8397.md', kind: 'md', curto: 'Lei 8.397', nome: 'Medida cautelar fiscal', norma: 'Lei 8.397/1992', de: 'da Lei 8.397/1992', s: 'tri', fonte: `${CIV}/leis/l8397.htm`, texto: OUT },
  { id: 'l8112', src: 'l8112.md', kind: 'md', curto: 'Lei 8.112', nome: 'Servidores públicos federais', norma: 'Lei 8.112/1990', de: 'da Lei 8.112/1990', s: 'adm', fonte: `${CIV}/leis/l8112cons.htm`, texto: OUT },
  { id: 'l9784', src: 'l9784.md', kind: 'md', curto: 'Lei 9.784', nome: 'Processo administrativo federal', norma: 'Lei 9.784/1999', de: 'da Lei 9.784/1999', s: 'adm', fonte: `${CIV}/leis/l9784.htm`, texto: OUT },
  { id: 'l14133', src: 'l14133.json', kind: 'json', riscado: true, curto: 'Lei 14.133', nome: 'Licitações e contratos', norma: 'Lei 14.133/2021', de: 'da Lei 14.133/2021', s: 'adm', fonte: `${CIV}/_ato2019-2022/2021/lei/l14133.htm`, texto: '2026-12-11' },
  { id: 'l8429', src: 'l8429.md', kind: 'md', curto: 'Lei 8.429', nome: 'Improbidade administrativa', norma: 'Lei 8.429/1992', de: 'da Lei 8.429/1992', s: 'adm', fonte: `${CIV}/leis/l8429.htm`, texto: OUT },
  { id: 'lindb', src: 'lindb.md', kind: 'md', curto: 'LINDB', nome: 'Lei de Introdução às Normas do Direito Brasileiro', norma: 'Decreto-Lei 4.657/1942', de: 'da LINDB', s: 'adm', fonte: `${CIV}/decreto-lei/del4657compilado.htm`, texto: OUT },
  { id: 'lai', src: 'l12527.md', kind: 'md', curto: 'LAI', nome: 'Lei de Acesso à Informação', norma: 'Lei 12.527/2011', de: 'da Lei 12.527/2011', s: 'adm', fonte: `${CIV}/_ato2011-2014/2011/lei/l12527.htm`, texto: OUT },
  { id: 'lgpd', src: 'l13709.md', kind: 'md', curto: 'LGPD', nome: 'Lei Geral de Proteção de Dados', norma: 'Lei 13.709/2018', de: 'da LGPD', s: 'adm', fonte: `${CIV}/_ato2015-2018/2018/lei/l13709compilado.htm`, texto: OUT },
  { id: 'l8987', src: 'l8987.md', kind: 'md', curto: 'Lei 8.987', nome: 'Concessões e permissões', norma: 'Lei 8.987/1995', de: 'da Lei 8.987/1995', s: 'adm', fonte: `${CIV}/leis/l8987compilada.htm`, texto: OUT },
  { id: 'l11079', src: 'l11079.md', kind: 'md', curto: 'Lei 11.079', nome: 'Parcerias público-privadas', norma: 'Lei 11.079/2004', de: 'da Lei 11.079/2004', s: 'adm', fonte: `${CIV}/_ato2004-2006/2004/lei/l11079.htm`, texto: OUT },
  { id: 'l12846', src: 'l12846.md', kind: 'md', curto: 'Lei 12.846', nome: 'Lei Anticorrupção', norma: 'Lei 12.846/2013', de: 'da Lei 12.846/2013', s: 'agp', fonte: `${CIV}/_ato2011-2014/2013/lei/l12846.htm`, texto: OUT },
  { id: 'l8212', src: 'l8212.md', kind: 'md', curto: 'Lei 8.212', nome: 'Custeio da seguridade social', norma: 'Lei 8.212/1991', de: 'da Lei 8.212/1991', s: 'prev', fonte: `${CIV}/leis/l8212compilado.htm`, texto: OUT },
  { id: 'l8213', src: 'l8213.md', kind: 'md', curto: 'Lei 8.213', nome: 'Benefícios da previdência', norma: 'Lei 8.213/1991', de: 'da Lei 8.213/1991', s: 'prev', fonte: `${CIV}/leis/l8213compilado.htm`, texto: OUT },
  { id: 'dl37', src: 'dl37.md', kind: 'md', curto: 'DL 37', nome: 'Imposto de importação e serviços aduaneiros', norma: 'Decreto-Lei 37/1966', de: 'do Decreto-Lei 37/1966', s: 'adu', fonte: `${CIV}/decreto-lei/del0037.htm`, texto: OUT },
  { id: 'dl1455', src: 'dl1455.md', kind: 'md', curto: 'DL 1.455', nome: 'Bagagem, entreposto e perdimento', norma: 'Decreto-Lei 1.455/1976', de: 'do Decreto-Lei 1.455/1976', s: 'adu', fonte: `${CIV}/decreto-lei/del1455.htm`, texto: OUT },
  { id: 'ra', src: 'ra.md', kind: 'md', curto: 'RA', nome: 'Regulamento Aduaneiro', norma: 'Decreto 6.759/2009', de: 'do Regulamento Aduaneiro', s: 'adu', fonte: `${CIV}/_ato2007-2010/2009/decreto/d6759.htm`, texto: '2026-10-16', obs: {
    '98': 'Texto do decreto desatualizado. A Lei 13.043/2014 reescreveu o art. 67 da Lei 10.833/2003: alíquota única de 80%, em tributação simplificada, para II, IPI, PIS/Pasep, Cofins e AFRMM. Vale a lei.',
    '98§1': 'Desatualizado: pela Lei 10.833, art. 67, § 1º (Lei 13.043/2014), a base é a mediana do valor por quilo, sem os dois desvios padrão.',
  } },
  { id: 'l9430', src: 'l9430.md', kind: 'md', curto: 'Lei 9.430', nome: 'Legislação tributária federal', norma: 'Lei 9.430/1996', de: 'da Lei 9.430/1996', s: 'fed', fonte: `${CIV}/leis/l9430compilada.htm`, texto: OUT, loose: true,
    obs: { '42§3.II': 'A Lei 9.481/1997, art. 4º, elevou esses valores para R$ 12.000,00 e R$ 80.000,00, sem reescrever este inciso. São os valores aplicados hoje (Súmula CARF 61).' } },
  { id: 'l9249', src: 'l9249.md', kind: 'md', curto: 'Lei 9.249', nome: 'Imposto de renda das empresas e CSLL', norma: 'Lei 9.249/1995', de: 'da Lei 9.249/1995', s: 'fed', fonte: `${CIV}/leis/l9249.htm`, texto: OUT },
  { id: 'lc123', src: 'lc123.md', kind: 'md', curto: 'LC 123', nome: 'Simples Nacional', norma: 'LC 123/2006', de: 'da LC 123/2006', s: 'fed', fonte: `${CIV}/leis/lcp/lcp123.htm`, texto: OUT, arts: [['1', '55']],
    aviso: 'A LC 214/2025 (art. 517, com a redação da LC 227/2026) muda esta lei a partir de 1º/1/2027: o IBS e a CBS entram no Simples (art. 13, IX e X), o optante pode recolhê-los pelo regime regular, com opção semestral (art. 13, §§ 9º a 11), e a opção pelo Simples passa a ser feita em setembro (art. 16, § 2º). Os dispositivos novos aparecem aqui com nota; os que a LC 214 reescreveu continuam com o texto de 2026.',
    novo: [
    ['3§1-A', 'A receita bruta de que trata o § 1º também compreende as receitas com operações com bens materiais ou imateriais, inclusive direitos, ou com serviços.', 'LC 214/2025'],
    ['13.IX', 'Imposto sobre Bens e Serviços (IBS);', 'LC 227/2026'],
    ['13.X', 'Contribuição Social sobre Bens e Serviços (CBS).', 'LC 227/2026'],
    ['13§1.XII-A', 'IBS e CBS incidentes sobre:', 'LC 227/2026'],
    ['13§1.XII-A.a', 'a importação de bens materiais ou imateriais, inclusive direitos, ou de serviços;', 'LC 227/2026'],
    ['13§1.XII-A.b', '(VETADO);'],
    ['13§1.XII-A.c', 'a operação com bens materiais desacobertada de documento fiscal; e', 'LC 227/2026'],
    ['13§1.XII-B', 'IBS incidente nos termos do art. 446 da Lei Complementar nº 214, de 16 de janeiro de 2025;', 'LC 227/2026'],
    ['13§1.XIV-A', 'Imposto Seletivo (IS) sobre produção, extração, comercialização ou importação de bens e serviços prejudiciais à saúde ou ao meio ambiente;', 'LC 227/2026'],
    ['13§9', 'É facultado ao optante pelo Simples Nacional apurar e recolher o IBS e a CBS de acordo com o regime regular aplicável a esses tributos, hipótese em que as parcelas a eles relativas não serão cobradas pelo regime único.', 'LC 227/2026'],
    ['13§10', 'A opção a que se refere o § 9º será exercida para os semestres iniciados em janeiro e julho de cada ano, sendo irretratável para cada um desses períodos, devendo ser exercida nos meses de setembro e março imediatamente anteriores a cada semestre, na forma regulamentada pelo CGSN.', 'LC 227/2026'],
    ['13§11', 'A faculdade a que se refere o § 9º produzirá efeitos a partir da data do início de atividade a que se refere o § 3º do art. 16 desta Lei Complementar, desde que exercida nos termos, prazo e condições a serem estabelecidos em ato do CGSN.', 'LC 227/2026'],
    ['18§14-A', 'A redução no montante a ser recolhido no Simples Nacional relativo aos valores das receitas decorrentes da exportação de que trata o inciso IV do § 4º-A deste artigo corresponderá às alíquotas efetivas relativas ao IPI, ao IBS e à CBS, apuradas com base nos Anexos I a V desta Lei Complementar.', 'LC 214/2025'],
    ['18§17-B', 'Na hipótese do § 13 do art. 3º, a parcela de receita bruta que exceder o montante determinado no § 11 daquele artigo estará sujeita, em relação aos percentuais aplicáveis ao IBS, será tributada conjuntamente com a parcela que não o exceder, conforme alíquotas efetivas de que trata o § 1º-A.', 'LC 214/2025'],
    ['18§17-C', 'O disposto no § 17-B aplica-se, ainda, à hipótese de que trata o art. 13-A, a partir do mês em que ocorrer o excesso do limite da receita bruta anual e até o mês anterior aos efeitos do impedimento.', 'LC 214/2025'],
    ['21§3-A', 'Os débitos do IBS e da CBS poderão ser extintos mediante recolhimento:', 'LC 214/2025'],
    ['21§3-A.I', 'na liquidação financeira da operação (split payment), observado o disposto nos arts. 31 a 35 da lei instituidora do IBS e da CBS;', 'LC 214/2025'],
    ['21§3-A.II', 'efetuado pelo adquirente, nos termos do art. 36 da lei instituidora do IBS e da CBS.', 'LC 214/2025'],
    ['21§14-A', 'Em caso de pagamento indevido, a restituição do IBS e da CBS somente será devida ao contribuinte na hipótese em que:', 'LC 214/2025'],
    ['21§14-A.I', 'a operação não tenha gerado crédito para o adquirente dos bens ou serviços; e', 'LC 214/2025'],
    ['21§14-A.II', 'tenha sido observado o disposto no art. 166 da Lei nº 5.172, de 25 de outubro de 1966 (Código Tributário Nacional).', 'LC 214/2025'],
    ['23§1-A', 'As pessoas jurídicas e aquelas a elas equiparadas pela legislação tributária não optantes pelo Simples Nacional terão direito a crédito ao IBS e à CBS incidentes sobre as suas aquisições de bens materiais ou imateriais, inclusive direitos, e de serviços de microempresa ou empresa de pequeno porte optante pelo Simples Nacional, em montante equivalente ao cobrado por meio desse regime único.', 'LC 227/2026'],
    ['25§6', 'A Secretaria da Receita Federal do Brasil poderá apresentar ao optante declaração assistida no sistema eletrônico de que trata o caput, na forma e prazo previstos pelo CGSN.', 'LC 214/2025'],
    ['25§7', 'A declaração assistida realizada nos termos do § 6º deste artigo, caso o contribuinte a confirme ou nela realize ajustes, constitui confissão de dívida em relação às operações ocorridas no período.', 'LC 214/2025'],
    ['25§8', 'Na ausência de manifestação do contribuinte sobre a declaração assistida no prazo de que trata o caput, presume-se correto o saldo apurado e considera-se constituído o crédito tributário.', 'LC 214/2025'],
    ['25§9', 'O disposto nos §§ 6º a 8º não afasta a prerrogativa de lançamento de ofício de crédito tributário relativo a diferenças posteriormente verificadas pela administração tributária.', 'LC 214/2025'],
    ['41§5.VI', 'o crédito tributário relativo ao IBS.', 'LC 214/2025'],
  ],
  obs: {
    '3§1-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '13.IX': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13.X': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§1.XII-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§1.XII-B': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§1.XIV-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§9': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§10': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '13§11': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '18§14-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '18§17-B': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '18§17-C': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '21§3-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '21§14-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '23§1-A': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III, com a redação da LC 227/2026).',
    '25§6': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '25§7': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '25§8': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '25§9': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '41§5.VI': 'A partir de 1º/1/2027 (LC 214/2025, arts. 517 e 544, III).',
    '16§2': 'A partir de 1º/1/2027 (LC 214/2025, art. 517), a opção passa a ser feita em setembro, até o último dia útil, com efeitos a partir do ano-calendário seguinte. Para 2027, ela foi feita em setembro de 2026 (art. 87-B).',
  } },
  { id: 'l6404', src: 'l6404.md', kind: 'md', curto: 'Lei 6.404', nome: 'Lei das S.A.: demonstrações e lucros', norma: 'Lei 6.404/1976', de: 'da Lei 6.404/1976', s: 'cont', fonte: `${CIV}/leis/l6404compilada.htm`, texto: OUT, arts: [['175', '205'], ['243', '250']] },
  { id: 'l4729', src: 'l4729.md', kind: 'md', curto: 'Lei 4.729', nome: 'Crime de sonegação fiscal', norma: 'Lei 4.729/1965', de: 'da Lei 4.729/1965', s: 'tri', fonte: `${CIV}/leis/l4729.htm`, texto: OUT },
  { id: 'cp', src: 'cp.md', kind: 'md', curto: 'Código Penal', nome: 'Código Penal: crimes fiscais, aduaneiros e previdenciários', norma: 'Decreto-Lei 2.848/1940', de: 'do Código Penal', s: 'prev', fonte: `${CIV}/decreto-lei/del2848compilado.htm`, texto: OUT, arts: [['168-A', '168-A'], ['297', '297'], ['313-A', '313-B'], ['316', '316'], ['318', '318'], ['334', '334-A'], ['337-A', '337-A']] },
  { id: 'l11107', src: 'l11107.md', kind: 'md', curto: 'Lei 11.107', nome: 'Consórcios públicos', norma: 'Lei 11.107/2005', de: 'da Lei 11.107/2005', s: 'adm', fonte: `${CIV}/_ato2004-2006/2005/lei/l11107.htm`, texto: OUT, arts: [['1', '15'], ['19', '20']] },
  { id: 'l7689', src: 'l7689.md', kind: 'md', curto: 'Lei 7.689', nome: 'Contribuição social sobre o lucro (CSLL)', norma: 'Lei 7.689/1988', de: 'da Lei 7.689/1988', s: 'fed', fonte: `${CIV}/leis/l7689.htm`, texto: OUT, arts: [['1', '8']], obs: { '3.II-A': 'A Lei 15.588/2026 (DOU de 16/12/2026) eleva esta alíquota para 25% a partir de 1º/4/2027. Até 31/3/2027, inclusive na data da prova, vale 20%.' } },
  { id: 'l9718', src: 'l9718.md', kind: 'md', curto: 'Lei 9.718', nome: 'PIS e Cofins cumulativos', norma: 'Lei 9.718/1998', de: 'da Lei 9.718/1998', s: 'fed', fonte: `${CIV}/leis/l9718compilada.htm`, texto: OUT, arts: [['1', '8-B'], ['14', '14']], aviso: 'Os arts. 2º a 8º-B ficam revogados em 1º/1/2027 (LC 214/2025, art. 542, X), quando a CBS substitui o PIS/Pasep e a Cofins. O edital da Receita ainda cobra o regime cumulativo, que continua regendo os fatos geradores até 31/12/2026 (CTN, art. 144).' },
  { id: 'l10637', src: 'l10637.md', kind: 'md', curto: 'Lei 10.637', nome: 'PIS não cumulativo', norma: 'Lei 10.637/2002', de: 'da Lei 10.637/2002', s: 'fed', fonte: `${CIV}/leis/2002/l10637.htm`, texto: OUT, arts: [['1', '11'], ['27', '27']], aviso: 'Os arts. 1º a 5º-A, 7º, 8º e 10 a 12 ficam revogados em 1º/1/2027 (LC 214/2025, art. 542, XVIII), quando a CBS substitui o PIS/Pasep. O edital da Receita ainda cobra o regime não cumulativo, que continua regendo os fatos geradores até 31/12/2026 (CTN, art. 144).' },
  { id: 'l10833', src: 'l10833.md', kind: 'md', curto: 'Lei 10.833', nome: 'Cofins não cumulativa e normas aduaneiras', norma: 'Lei 10.833/2003', de: 'da Lei 10.833/2003', s: 'fed', fonte: `${CIV}/leis/2003/l10.833.htm`, texto: OUT, arts: [['1', '16'], ['64', '76']], aviso: 'Os arts. 1º a 16, da Cofins não cumulativa, ficam revogados em 1º/1/2027 (LC 214/2025, art. 542, XXI), quando a CBS substitui a Cofins; continuam regendo os fatos geradores até 31/12/2026 (CTN, art. 144). As normas aduaneiras dos arts. 64 a 76 seguem em vigor.' },
  { id: 'l9393', src: 'l9393.md', kind: 'md', curto: 'Lei 9.393', nome: 'Imposto territorial rural (ITR)', norma: 'Lei 9.393/1996', de: 'da Lei 9.393/1996', s: 'fed', fonte: `${CIV}/leis/l9393.htm`, texto: OUT, arts: [['1', '22']] },
  { id: 'l10336', src: 'l10336.md', kind: 'md', curto: 'Lei 10.336', nome: 'Cide-Combustíveis', norma: 'Lei 10.336/2001', de: 'da Lei 10.336/2001', s: 'fed', fonte: `${CIV}/leis/leis_2001/l10336.htm`, texto: OUT, arts: [['1', '11']], obs: { '8': 'Revogado em 1º/1/2027 (LC 214/2025, art. 542, XV, a): com a extinção do PIS/Pasep e da Cofins, acaba esta dedução.' } },
  { id: 'lc214', src: 'lc214.json', kind: 'json', riscado: true, curto: 'LC 214', nome: 'Lei do IBS, da CBS e do Imposto Seletivo', norma: 'LC 214/2025', de: 'da LC 214/2025', s: 'ref', fonte: `${CIV}/leis/lcp/lcp214.htm`, texto: '2026-12-11', arts: [['1', '479']] },
];
