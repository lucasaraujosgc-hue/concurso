// Provas oficiais da FGV com matérias do edital da Receita: só os links do site da banca.
// O texto das provas não fica no repositório (ele é público): o servidor baixa o PDF quando você toca em "Trazer"
// e a prova vai para o seu banco, na sua VPS, como qualquer importação.
import type { Origin } from './types';

export interface ProvaOficial {
  id: string;
  /** título que a prova recebe no banco */
  t: string;
  /** concurso, para agrupar na lista */
  c: string;
  b: string;
  year: number;
  o: Origin;
  prova: string;
  gab: string;
}

const F = 'https://conhecimento.fgv.br/sites/default/files/concursos/';
const RFB = 'Receita Federal 2022 (prova em 2023)';
const RFB_GAB = F + 'serfb-gabarito-defintivo-auditor-_0.pdf';

export const PROVAS: ProvaOficial[] = [
  { id: 'rfb23-af-m', c: RFB, t: 'RFB 2023, Auditor-Fiscal, manhã', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'cns101-auditor-fiscal-da-receita-federal-do-brasil-afrfbcns101-tipo-1.pdf', gab: RFB_GAB },
  { id: 'rfb23-af-t', c: RFB, t: 'RFB 2023, Auditor-Fiscal, tarde', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'cns201-auditor-fiscal-da-receita-federal-do-brasil-afrfbcns201-tipo-1.pdf', gab: RFB_GAB },
  { id: 'rfb23-at-t', c: RFB, t: 'RFB 2023, Analista-Tributário, tarde', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'cns202-analista-tributario-da-receita-federal-do-brasil-atrfbcns202-tipo-1.pdf', gab: F + 'gabarito-definitivo-rfb_analista-_0.pdf' },
  { id: 'sefmg23-trib-m', c: 'SEFAZ-MG 2022 (prova em 2023)', t: 'SEFAZ-MG 2023, Auditor Fiscal (Tributação), manhã', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'auditor_fiscal_da_receita_estadual_-_tributacao_manha_-_tipo_1.pdf', gab: F + 'sefazmg2022_gabarito_definitivo_atualizado_28.02.2023.pdf' },
  { id: 'sefmg23-trib-t', c: 'SEFAZ-MG 2022 (prova em 2023)', t: 'SEFAZ-MG 2023, Auditor Fiscal (Tributação), tarde', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'auditor_fiscal_da_receita_estadual_tributacaocns003_tipo_1.pdf', gab: F + 'sefazmg2022_gabarito_definitivo_atualizado_28.02.2023.pdf' },
  { id: 'sefmg23-aud-t', c: 'SEFAZ-MG 2022 (prova em 2023)', t: 'SEFAZ-MG 2023, Auditor Fiscal (Auditoria e Fiscalização), tarde', b: 'fgv', year: 2023, o: 'fiscal', prova: F + 'auditor_fiscal_da_receita_estadual_auditoria_e_fiscalizacaocns002_tipo_1.pdf', gab: F + 'sefazmg2022_gabarito_definitivo_atualizado_28.02.2023.pdf' },
  { id: 'sefazam22-m', c: 'SEFAZ-AM 2022', t: 'SEFAZ-AM 2022, Auditor Fiscal, manhã', b: 'fgv', year: 2022, o: 'fiscal', prova: F + 'auditor_fiscal_de_tributos_estaduais_manhacns001_tipo_1.pdf', gab: F + 'sefazam2022_gabarito_definitivo.pdf' },
  { id: 'sefazam22-t', c: 'SEFAZ-AM 2022', t: 'SEFAZ-AM 2022, Auditor Fiscal, tarde', b: 'fgv', year: 2022, o: 'fiscal', prova: F + 'auditor_fiscal_de_tributos_estaduais_tardecns201_tipo_1.pdf', gab: F + 'sefazam2022_gabarito_definitivo.pdf' },
  { id: 'sefazes21-m', c: 'SEFAZ-ES 2021', t: 'SEFAZ-ES 2021, Auditor Fiscal, manhã', b: 'fgv', year: 2021, o: 'fiscal', prova: F + 'sefaz-es-auditor-fiscal-da-receita-estadual-p1-af01-tipo-1.pdf', gab: F + 'sefazes2021_gabarito_definitivo.pdf' },
  { id: 'sefazes21-t', c: 'SEFAZ-ES 2021', t: 'SEFAZ-ES 2021, Auditor Fiscal, tarde', b: 'fgv', year: 2021, o: 'fiscal', prova: F + 'sefaz-es-auditor-fiscal-da-receita-estadual-p2-af02-tipo-1.pdf', gab: F + 'sefazes2021_gabarito_definitivo.pdf' },
];

