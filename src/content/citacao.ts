// Citações de lei no texto das aulas, das questões e dos espelhos: "CTN, art. 150, § 4º", "art. 37, XIX, da CF".
// Sem dependência da tela: usado pelo leitor da lei seca (botões "abrir o artigo") e pelo teste que confere se o artigo existe.

/** Como cada norma aparece no texto, e o id dela em content/leis. */
export const NAMES: [RegExp, string][] = [
  [/^(CF|Constituição( Federal)?)\b/, 'cf'],
  [/^(CTN|Código Tributário Nacional)\b/, 'ctn'],
  [/^(Decreto( nº)? 70\.235(\/1972)?|PAF)\b/, 'paf'],
  [/^LC( nº)? 225(\/2026)?\b/, 'lc225'],
  [/^LC( nº)? 105(\/2001)?\b/, 'lc105'],
  [/^LC( nº)? 123(\/2006)?\b/, 'lc123'],
  [/^LC( nº)? 214(\/2025)?\b/, 'lc214'],
  [/^LINDB\b/, 'lindb'],
  [/^(LAI|Lei( nº)? 12\.527(\/2011)?)\b/, 'lai'],
  [/^(LGPD|Lei( nº)? 13\.709(\/2018)?)\b/, 'lgpd'],
  [/^(LEF|Lei( nº)? 6\.830(\/1980)?)\b/, 'l6830'],
  [/^(Decreto-Lei|DL)( nº)? 37(\/1966)?\b/, 'dl37'],
  [/^(Decreto-Lei|DL)( nº)? 1\.455(\/1976)?\b/, 'dl1455'],
  [/^(Regulamento Aduaneiro|RA|Decreto( nº)? 6\.759(\/2009)?)\b/, 'ra'],
  [/^(Código Penal|CP|Decreto-Lei( nº)? 2\.848(\/1940)?)\b/, 'cp'],
  ...(['8.112', '9.784', '14.133', '8.429', '8.987', '11.079', '12.846', '8.212', '8.213', '8.137', '8.397', '9.430', '9.249', '6.404', '4.729', '11.107', '7.689', '9.718', '10.637', '10.833', '9.393', '10.336'] as const).map(
    (n): [RegExp, string] => [new RegExp(`^Lei( nº)? ${n.replace('.', '\\.')}(/\\d{4})?\\b`), 'l' + n.replace('.', '')],
  ),
];
/** Nome de norma. "Constituição da Bahia" e "Constituição Estadual" não são a CF; "CPC" não é o CP. */
export const LAWS =
  /\b(CF|Constituição(?: Federal)?(?! (?:d[aoe]s? |Estadual|estadual))|CTN|Código Tributário Nacional|Código Penal|CP|LINDB|LAI|LGPD|LEF|PAF|RA|Regulamento Aduaneiro|(?:LC|Lei|Decreto-Lei|DL|Decreto)(?: nº)? [\d.]+(?:\/\d{4})?)\b/
    .source;
const ART = /\d[\d.]*º?(?:-[A-Z])?/.source;

export interface Citacao {
  /** a norma como está escrita */
  nome: string;
  /** id da norma no app, quando ela está lá */
  lei?: string;
  /** número do artigo sem ponto nem º: "150", "45-A" */
  a: string;
  /** trecho em volta, para a mensagem de erro */
  em: string;
}

export const leiDe = (nome: string) => NAMES.find(([re]) => re.test(nome))?.[1];
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** Todas as citações de artigo com norma identificada, na ordem em que os padrões as acham (pode repetir). */
export function citacoes(html: string): Citacao[] {
  const s = plain(html);
  const out: Citacao[] = [];
  const add = (nome: string, a: string, at: number) =>
    out.push({ nome, lei: leiDe(nome), a: a.replace('.', '').replace(/º/, ''), em: s.slice(Math.max(0, at - 30), at + 50) });
  // "CTN, art. 150" e "CTN, arts. 150 e 151"; o ADCT tem numeração própria e fica de fora
  for (const m of s.matchAll(new RegExp(`${LAWS},? (ADCT,? )?arts?\\. (${ART})(?:(?:, | e | a )(${ART})(?![\\d%/]))?`, 'g'))) {
    if (m[2]) continue;
    add(m[1], m[3], m.index);
    if (m[4] && Number.parseInt(m[4], 10) > 9) add(m[1], m[4], m.index);
  }
  // "art. 37, XIX, da CF"
  for (const m of s.matchAll(new RegExp(`arts?\\. (${ART})[^.;()]{0,60}? d[ao] ${LAWS}`, 'g'))) if (!/ADCT/.test(m[0])) add(m[2], m[1], m.index);
  // num parêntese que cita uma norma, os artigos seguintes são dela, até aparecer outra: "(RA, art. 660, § 1º, e art. 661)"
  for (const g of s.matchAll(/\(([^()]{1,300})\)/g)) {
    let cur = '';
    for (const m of g[1].matchAll(new RegExp(`${LAWS}|(ADCT,? )?arts?\\. (${ART})`, 'g'))) {
      if (m[1]) cur = m[1];
      else if (m[2]) cur = '';
      else if (cur) add(cur, m[3], g.index + m.index);
    }
  }
  return out;
}
