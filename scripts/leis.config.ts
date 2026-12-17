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
  { id: 'ra', src: 'ra.md', kind: 'md', curto: 'RA', nome: 'Regulamento Aduaneiro', norma: 'Decreto 6.759/2009', de: 'do Regulamento Aduaneiro', s: 'adu', fonte: `${CIV}/_ato2007-2010/2009/decreto/d6759.htm`, texto: '2026-10-16' },
  { id: 'l9430', src: 'l9430.md', kind: 'md', curto: 'Lei 9.430', nome: 'Legislação tributária federal', norma: 'Lei 9.430/1996', de: 'da Lei 9.430/1996', s: 'fed', fonte: `${CIV}/leis/l9430compilada.htm`, texto: OUT, loose: true },
  { id: 'l9249', src: 'l9249.md', kind: 'md', curto: 'Lei 9.249', nome: 'Imposto de renda das empresas e CSLL', norma: 'Lei 9.249/1995', de: 'da Lei 9.249/1995', s: 'fed', fonte: `${CIV}/leis/l9249.htm`, texto: OUT },
  { id: 'lc123', src: 'lc123.md', kind: 'md', curto: 'LC 123', nome: 'Simples Nacional', norma: 'LC 123/2006', de: 'da LC 123/2006', s: 'fed', fonte: `${CIV}/leis/lcp/lcp123.htm`, texto: OUT, arts: [['1', '55']] },
  { id: 'l6404', src: 'l6404.md', kind: 'md', curto: 'Lei 6.404', nome: 'Lei das S.A.: demonstrações e lucros', norma: 'Lei 6.404/1976', de: 'da Lei 6.404/1976', s: 'cont', fonte: `${CIV}/leis/l6404compilada.htm`, texto: OUT, arts: [['175', '205'], ['243', '250']] },
  { id: 'lc214', src: 'lc214.json', kind: 'json', riscado: true, curto: 'LC 214', nome: 'Lei do IBS, da CBS e do Imposto Seletivo', norma: 'LC 214/2025', de: 'da LC 214/2025', s: 'ref', fonte: `${CIV}/leis/lcp/lcp214.htm`, texto: '2026-12-11', arts: [['1', '479']] },
];
