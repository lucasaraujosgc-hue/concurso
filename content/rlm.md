=== rlm-logica
t: Lógica proposicional: conectivos, tabelas-verdade, negações e equivalências
m: 55
k: proposição, conectivo, condicional, bicondicional, disjunção, conjunção, negação, equivalência lógica, contrapositiva, tabela-verdade, tautologia, contradição, condição suficiente, condição necessária, De Morgan
f: Edital RFB (RLM); matriz FGV e Cesgranrio
---
## Proposição
Frase **declarativa** que pode ser **V** ou **F**. **Não são:** perguntas, ordens, exclamações, frases sem verbo e **sentenças abertas** ("x + 2 = 5", "ele é auditor").

## Conectivos
| Nome | Símbolo | Quando é **falsa** | Palavra |
|---|---|---|---|
| **Conjunção** | p ∧ q | Se **alguma** for F (só é V com V e V) | e, mas |
| **Disjunção** inclusiva | p ∨ q | Só **F ou F** | ou |
| **Disjunção exclusiva** | p ⊻ q | Se os valores forem **iguais** | ou... ou |
| **Condicional** | p → q | Só **V → F** ("Vera Fischer é falsa") | se... então |
| **Bicondicional** | p ↔ q | Se os valores forem **diferentes** | se e somente se |

Número de linhas da tabela: **2ⁿ**.

**Tautologia:** sempre V (p ∨ ¬p). **Contradição:** sempre F (p ∧ ¬p). **Contingência:** depende.

## Condição suficiente e necessária
Em p → q: **p é suficiente** para q; **q é necessária** para p.
Outras formas de "se p, então q": "**quando** p, q"; "p **somente se** q"; "**todo** p é q"; "q, **se** p"; "p é condição suficiente para q".

!! "Só viajo se tiver férias" = viajo → tenho férias. O "**somente se**" aponta para o **consequente**.

## Negações
| Original | Negação |
|---|---|
| p ∧ q | **¬p ∨ ¬q** (De Morgan) |
| p ∨ q | **¬p ∧ ¬q** |
| **p → q** | **p ∧ ¬q** ("**Ma**ntém a 1ª **e** **ne**ga a 2ª": *MANÉ*) |
| p ↔ q | p ⊻ q |
| **Todo** A é B | **Algum** A **não** é B |
| **Nenhum** A é B | **Algum** A é B |
| **Algum** A é B | **Nenhum** A é B |
| Maior que | Menor **ou igual** |

**A negação de uma condicional nunca é outra condicional.**

## Equivalências da condicional
$$ p → q ≡ ¬q → ¬p ≡ ¬p ∨ q

- **Contrapositiva:** **inverte e nega** tudo.
- **"NEYMAR":** **ne**ga a 1ª **ou** **ma**ntém a 2ª.

**Não** são equivalentes: recíproca (q → p) e inversa (¬p → ¬q).

**Exemplo.** "Se o tributo é pago, então o crédito se extingue."
- Contrapositiva: "Se o crédito **não** se extingue, então o tributo **não** é pago."
- Disjunção: "O tributo **não** é pago **ou** o crédito se extingue."
- Negação: "O tributo é pago **e** o crédito **não** se extingue."

## Método para questões com várias premissas
1. Ache uma premissa **simples** ou uma **conjunção** (só há um jeito de ser V).
2. Propague: em p → q verdadeira, se **p é V**, q é V; se **q é F**, p é F.
3. Em p ∨ q verdadeira, se uma é F, a outra é V.

**Exemplo.** Premissas verdadeiras: (1) Se Ana audita, Beto revisa. (2) Beto revisa ou Caio assina. (3) Caio não assina.
(3) → Caio assina é F → por (2), Beto revisa é **V**. Sobre Ana, **nada** se conclui (V → V e F → V são possíveis).

=> Se o antecedente é F, a condicional é V. Não conclua nada sobre p só porque q é V: é a **falácia de afirmar o consequente**.
+++
Quando a condicional é falsa? :: Só quando a primeira é V e a segunda é F.
Negação de "se p, então q"? :: p e não q.
Contrapositiva de p → q? :: ¬q → ¬p.
Equivalente com "ou" de p → q? :: ¬p ou q.
Negação de "todo auditor é contador"? :: Algum auditor não é contador.
Negação de "p ou q"? :: Não p e não q.
Em "p somente se q", quem é a condição necessária? :: q.
Número de linhas da tabela-verdade com 4 proposições? :: 16.
??? fgv 2
Considere a afirmação: "Se a empresa emite nota fiscal, então ela recolhe o imposto". Uma afirmação logicamente equivalente é
= Se a empresa não recolhe o imposto, então ela não emite nota fiscal.
- Se a empresa não emite nota fiscal, então ela não recolhe o imposto.
- Se a empresa recolhe o imposto, então ela emite nota fiscal.
- A empresa emite nota fiscal e não recolhe o imposto.
- A empresa emite nota fiscal ou recolhe o imposto.
> Contrapositiva: inverte e nega. "Emite **e não** recolhe" é a **negação** da afirmação.
??? ces 2
A negação da proposição "Todos os contribuintes pagaram o tributo e nenhum recorreu" é
= Algum contribuinte não pagou o tributo ou algum recorreu.
- Nenhum contribuinte pagou o tributo e todos recorreram.
- Algum contribuinte não pagou o tributo e algum recorreu.
- Nenhum contribuinte pagou o tributo ou todos recorreram.
- Todos os contribuintes não pagaram o tributo ou algum recorreu.
> De Morgan: nega cada parte e troca **e** por **ou**. Negação de "todos" = "algum não"; de "nenhum" = "algum".
??? fgv 2
Sejam verdadeiras as premissas: "Se Carla é auditora, então Davi é analista"; "Davi não é analista ou Elisa é gerente"; "Elisa não é gerente". Conclui-se que
= Carla não é auditora e Davi não é analista.
- Carla é auditora e Davi é analista.
- Carla não é auditora e Davi é analista.
- Carla é auditora e Davi não é analista.
- nada se pode concluir sobre Carla.
> Elisa gerente é F → "Davi não é analista" é V → consequente da 1ª é F → antecedente é F: Carla **não** é auditora.

=== rlm-argumentos
t: Argumentos, diagramas lógicos e problemas de associação
m: 60
k: argumento válido, silogismo, modus ponens, modus tollens, falácia, diagramas lógicos, quantificadores, verdades e mentiras, associação lógica, sequências, princípio da casa dos pombos, orientação espacial, orientação temporal, calendário, relógio, fuso horário, cubo pintado, dado
f: Edital RFB (RLM)
---
## Argumento válido
Um argumento é **válido** quando, **supondo verdadeiras** as premissas, a conclusão é **necessariamente** verdadeira. Validade é **forma**, não conteúdo: argumento válido pode ter premissas falsas no mundo real.

| Forma válida | Estrutura |
|---|---|
| ***Modus ponens*** | p → q; p ∴ **q** |
| ***Modus tollens*** | p → q; ¬q ∴ **¬p** |
| **Silogismo hipotético** | p → q; q → r ∴ **p → r** |
| **Silogismo disjuntivo** | p ∨ q; ¬p ∴ **q** |

| **Falácia** (inválido) | Estrutura |
|---|---|
| Afirmar o **consequente** | p → q; q ∴ p |
| Negar o **antecedente** | p → q; ¬p ∴ ¬q |

**Técnica:** suponha premissas V e **tente** fazer a conclusão F. Se conseguir, é **inválido**.

## Diagramas lógicos
| Proposição | Desenho |
|---|---|
| **Todo** A é B | A **dentro** de B |
| **Nenhum** A é B | Conjuntos **separados** |
| **Algum** A é B | **Interseção** com pelo menos um |
| **Algum** A não é B | Parte de A **fora** de B |

**Regras rápidas**
- Todo A é B + todo B é C → **todo A é C**.
- Todo A é B + **nenhum** B é C → **nenhum A é C**.
- **Algum** A é B + **todo** B é C → **algum A é C**.
- Algum + algum → **nada** se conclui.
- "Todo A é B" **não** permite dizer que "todo B é A".

## Verdades e mentiras
1. Procure **contradição**: duas pessoas que se desmentem — uma mente, a outra diz a verdade.
2. Se não houver, **teste** cada hipótese e elimine a que gera conflito.

**Exemplo.** Um deles cometeu o erro. Ana: "Foi Beto." Beto: "Ana mente." Caio: "Não fui eu." Só **um** diz a verdade. Ana e Beto se contradizem: um dos dois diz a verdade. Logo, Caio **mente** → **foi Caio**.

## Associação lógica (tabela)
Monte uma **grade** (pessoas × características), marque as certezas, **elimine** linha e coluna, releia as pistas. Nada de "chutar" antes de usar todas.

## Pior caso (casa dos pombos)
"**No mínimo** quantos para **garantir**...": pense no **azar máximo** e some **1**.

**Exemplo.** Gaveta com 10 meias pretas e 8 brancas, no escuro. Para garantir um **par da mesma cor**: 2 + 1 = **3**. Para garantir **duas pretas**: 8 brancas + 2 = **10**.

**Aniversários:** para garantir 2 pessoas com aniversário no mesmo **mês**: 13.

## Calendário e sequências
- Dia da semana: divida o número de dias por **7** e use o **resto**.
- Ano comum avança **1** dia; bissexto, **2**.
- Sequências: teste diferenças, razões, alternância de duas séries, soma dos anteriores (Fibonacci), número de letras.

**Exemplo.** 1º/1/2027 é sexta-feira. Que dia será 1º/6/2027? Dias até lá: 31 + 28 + 31 + 30 + 31 = 151 = 7 × 21 + **4** → sexta + 4 = **terça-feira**.

## Orientação temporal
- **Bissexto:** divisível por **4**; os anos de século só se divisíveis por **400** (2000 foi; 2100 não será).
- **Contar dias:** de 3 a 10 **inclusive** são 10 − 3 + **1** = 8 dias; "**depois de** 3" até 10 são 7.
- **Ontem, anteontem, depois de amanhã:** fixe **hoje** e converta cada expressão em "hoje ± n". "O dia seguinte ao de depois de amanhã" = hoje + 3.
- **Relógio:** ângulo entre os ponteiros às h horas e m minutos = |**30h − 5,5m**| (se passar de 180°, use 360° menos o valor). O ponteiro das horas anda 0,5° por minuto; o dos minutos, 6°.
- **Fuso:** some a duração no horário de **partida** e só no fim converta para o fuso de **chegada**.

**Exemplo.** Às 3h40: |90 − 220| = **130°**.

## Orientação espacial
- **Giros:** direita = sentido **horário**. A partir do norte: direita → leste; esquerda → oeste; meia-volta → sul. Anote a direção a cada giro, e não o lado.
- **Mesa redonda:** "à direita de X" é do ponto de vista de **X**, sentado de frente para o centro. Com todos olhando para o centro, a direita de cada um fica no sentido **anti-horário**, visto de cima. Comece fixando quem tem mais pistas e quem está **em frente**.
- **Dado comum:** faces opostas somam **7**. Em dados empilhados, as faces escondidas de cada par oposto somam 7.
- **Cubo de aresta n pintado e cortado em n³ cubinhos:** 3 faces pintadas: **8** (vértices); 2 faces: **12(n − 2)** (arestas); 1 face: **6(n − 2)²**; nenhuma: **(n − 2)³**.
- **Quadrados numa grade n × n:** 1² + 2² + ... + n².
- **Espelho** troca esquerda e direita; **rotação** mantém a figura, só gira.
+++
O que torna um argumento válido? :: A conclusão é necessariamente verdadeira sempre que as premissas são verdadeiras.
Modus tollens? :: p → q; não q; logo, não p.
Afirmar o consequente é válido? :: Não. É falácia.
De "algum A é B" e "todo B é C", conclui-se? :: Algum A é C.
De "algum A é B" e "algum B é C"? :: Nada.
Quantas pessoas garantem dois aniversários no mesmo mês? :: 13.
Estratégia para verdades e mentiras? :: Achar a contradição: de duas falas opostas, exatamente uma é verdadeira.
Fórmula do ângulo entre os ponteiros? :: |30h − 5,5m|; acima de 180°, use 360° menos o valor.
2100 será bissexto? :: Não. Ano de século só é bissexto se divisível por 400.
Cubo 3 × 3 × 3 pintado: cubinhos sem tinta? :: 1, pois (3 − 2)³ = 1.
Faces opostas de um dado somam? :: 7.
??? fgv 2
Considere como verdadeiras: "Todo auditor é concursado" e "Alguns contadores são auditores". Conclui-se, corretamente, que
= alguns contadores são concursados.
- todos os contadores são concursados.
- todo concursado é auditor.
- nenhum contador é concursado.
- alguns auditores não são contadores.
> Algum C é A + todo A é S → algum C é S.
??? ces 2
Em uma caixa há 6 bolas vermelhas, 8 azuis e 10 verdes. Retirando-se bolas ao acaso, sem olhar, o número mínimo de retiradas que garante a saída de pelo menos uma bola de cada cor é
= 19.
- 3.
- 9.
- 15.
- 24.
> Pior caso: saem todas as 10 verdes e 8 azuis (18) antes de uma vermelha. 18 + 1 = **19**.
??? fgv 2
Três colegas, Rui, Sara e Téo, trabalham em setores diferentes: cobrança, fiscalização e julgamento. Sabe-se que: Rui não trabalha no julgamento; Sara não trabalha na fiscalização nem no julgamento. Assim,
= Téo trabalha no julgamento e Rui, na fiscalização.
- Téo trabalha na fiscalização e Rui, na cobrança.
- Téo trabalha na cobrança e Sara, no julgamento.
- Rui trabalha na cobrança e Téo, no julgamento.
- Rui trabalha no julgamento e Sara, na cobrança.
> Sara só pode estar na **cobrança**. Rui, não no julgamento, fica na **fiscalização**. Sobra o julgamento para Téo.
??? fgv 2
Uma auditora está de frente para o norte. Gira 90° para a direita, depois 180° e, em seguida, 90° para a esquerda. Ao final, ela está de frente para o
= sul.
- norte.
- leste.
- oeste.
- nordeste.
> Norte → direita: **leste** → meia-volta: **oeste** → esquerda: **sul**.
??? fgv 2
Um cubo de madeira de 4 cm de aresta teve todas as faces pintadas e foi cortado em cubinhos de 1 cm de aresta. O número de cubinhos com exatamente uma face pintada é
= 24.
- 8.
- 16.
- 36.
- 48.
> Uma face pintada: miolo de cada face, (4 − 2)² = 4, vezes 6 faces = **24**. Duas faces: 12 × 2 = 24; três: 8; nenhuma: 8. Total 64.
??? fgv 2
Se o dia de anteontem foi uma sexta-feira, o dia seguinte ao de depois de amanhã será
= quarta-feira.
- terça-feira.
- segunda-feira.
- quinta-feira.
- domingo.
> Anteontem = hoje − 2 = sexta → hoje é **domingo**. Depois de amanhã + 1 = hoje + 3 = **quarta**.
??? fgv 3
Um voo parte de Salvador às 22h40, no horário de Brasília, e dura 9 horas e 50 minutos. Em Lisboa, onde é 3 horas mais tarde que em Brasília, ele chega às
= 11h30 do dia seguinte.
- 8h30 do dia seguinte.
- 5h30 do dia seguinte.
- 11h30 do mesmo dia.
- 10h30 do dia seguinte.
> 22h40 + 9h50 = 8h30 do dia seguinte em Brasília; + 3 h = **11h30** em Lisboa.
??? fgv 2
O menor ângulo formado pelos ponteiros de um relógio às 3h40 mede
= 130°.
- 120°.
- 140°.
- 100°.
- 150°.
> |30 × 3 − 5,5 × 40| = |90 − 220| = **130°**. Quem dá 150° esquece que, em 40 minutos, o ponteiro das horas andou 20° além do 3.

=== rlm-conjuntos
t: Conjuntos, equações, funções, geometria e plano cartesiano
m: 60
k: conjuntos, diagrama de Venn, equação do primeiro grau, equação do segundo grau, função afim, função quadrática, geometria plana, ângulos, triângulos, polígonos regulares, escala, Tales, áreas, volumes, plano cartesiano, distância entre pontos, matrizes, sistemas lineares
f: Edital RFB (RLM)
---
## Conjuntos
$$ n(A ∪ B) = n(A) + n(B) − n(A ∩ B)
$$ n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A∩B) − n(A∩C) − n(B∩C) + n(A∩B∩C)

=> No diagrama, preencha **de dentro para fora**: primeiro a interseção tripla, depois as duplas (subtraindo a tripla), depois "**somente**".

**Exemplo.** De 100 servidores, 60 falam inglês, 45 espanhol e 20 ambos. Nenhum idioma: 100 − (60 + 45 − 20) = **15**. Só inglês: 40.

Subconjuntos de um conjunto com n elementos: **2ⁿ**.

## Equações
**2º grau:** ax² + bx + c = 0.
$$ Δ = b² − 4ac;   x = (−b ± √Δ) ÷ 2a
$$ Soma das raízes = −b/a;   Produto = c/a

Δ > 0: duas raízes reais; Δ = 0: uma; Δ < 0: nenhuma.

**Sistemas:** substituição ou adição. **Traduza** o enunciado: "o triplo de x, mais 5" = 3x + 5; "x excede y em 4" = x = y + 4.

**Exemplo — idades.** Hoje, o pai tem o triplo da idade do filho. Daqui a 10 anos, terá o dobro. 3x + 10 = 2(x + 10) → x = **10**; pai: 30.

## Funções
| **Afim:** f(x) = ax + b | **Quadrática:** f(x) = ax² + bx + c |
|---|---|
| Reta; a = taxa de variação; b = onde corta o eixo y | Parábola; a > 0: abre para cima (mínimo); a < 0: máximo |
| Cresce se a > 0 | Vértice: x = **−b/2a**; y = **−Δ/4a** |

**Exemplo.** Lucro L(x) = −2x² + 80x − 300. Máximo em x = −80 ÷ (−4) = **20**; L(20) = −800 + 1.600 − 300 = **500**.

## Geometria
| Figura | Área |
|---|---|
| Retângulo | b × h |
| Triângulo | b × h ÷ 2; equilátero: **l²√3 ÷ 4** |
| Trapézio | (B + b) × h ÷ 2 |
| Losango | D × d ÷ 2 |
| Círculo | **πr²**; comprimento: 2πr |

**Pitágoras:** a² = b² + c² (3-4-5; 5-12-13; 8-15-17). **Soma dos ângulos internos:** (n − 2) × 180°. **Diagonais:** n(n − 3) ÷ 2. **Semelhança:** se os lados estão na razão k, as áreas estão em **k²** e os volumes, em **k³**.

| Sólido | Volume |
|---|---|
| Prisma, cilindro | Área da base × altura |
| Pirâmide, cone | ⅓ × área da base × altura |
| Esfera | 4πr³ ÷ 3 |
| Cubo | a³; diagonal: a√3 |

**Unidades:** 1 m³ = **1.000 litros**; 1 hectare = **10.000 m²**; 1 litro = 1 dm³.

### Ângulos e triângulos
- **Complementares** somam 90°; **suplementares**, 180°; **opostos pelo vértice** são iguais.
- Paralelas cortadas por transversal: **alternos** e **correspondentes** são iguais; **colaterais** somam 180°.
- Triângulo: internos somam **180°**; o **ângulo externo** é igual à soma dos dois internos **não adjacentes**. Cada lado é **menor que a soma** dos outros dois (desigualdade triangular): 2, 3 e 6 não formam triângulo.
- Maior lado opõe-se ao maior ângulo. Isósceles: ângulos da base iguais.
- **Polígono regular** de n lados: ângulo externo = **360° ÷ n**; interno = 180° − externo.
- **Teorema de Tales e sombras:** objetos verticais ao mesmo tempo têm alturas proporcionais às sombras.
- **Escala** 1 : k: comprimentos multiplicam por k; **áreas**, por **k²**.
- Círculo: **setor** de α graus tem área πr² × α ÷ 360; **arco**, 2πr × α ÷ 360.

## Plano cartesiano
$$ Distância = √[(x₂ − x₁)² + (y₂ − y₁)²]
$$ Coeficiente angular: m = (y₂ − y₁) ÷ (x₂ − x₁)

Reta: y = mx + n. **Paralelas:** m iguais. **Perpendiculares:** m₁ × m₂ = **−1**. Ponto médio: médias das coordenadas.

## Matrizes
- Soma: mesma ordem. **Produto** A(m×n) · B(n×p) = C(**m×p**): linha por coluna. **Não comutativo**.
- **Determinante 2×2:** ad − bc. **3×3:** Sarrus.
- Inversa existe se det ≠ 0.
- **Sistema** 2×2: det ≠ 0 → solução **única**; det = 0 → infinitas ou nenhuma.

**Exemplo.** Preços [10 20] (1×2) vezes quantidades [3; 5] (2×1) = 10 × 3 + 20 × 5 = **130** (1×1).
+++
União de dois conjuntos? :: n(A) + n(B) − n(A∩B).
Soma e produto das raízes do 2º grau? :: −b/a e c/a.
x do vértice da parábola? :: −b ÷ 2a.
1 hectare equivale a quantos m²? :: 10.000 m².
1 m³ tem quantos litros? :: 1.000 litros.
Se o lado dobra, a área fica multiplicada por quanto? :: Por 4 (razão ao quadrado).
Condição para multiplicar matrizes? :: Número de colunas da primeira igual ao de linhas da segunda.
Retas perpendiculares: relação entre os coeficientes? :: Produto igual a −1.
Ângulo externo de um triângulo? :: Soma dos dois internos não adjacentes.
Ângulo externo de polígono regular de n lados? :: 360° ÷ n.
Escala 1 : 1.000: 1 cm² no mapa vale quanto? :: 100 m² (10 m × 10 m).
Lados 2, 3 e 6 formam triângulo? :: Não: 6 é maior que 2 + 3.
??? ces 2
Em uma pesquisa com 200 empresas, 120 declararam usar o sistema A; 90, o sistema B; e 30 não usam nenhum dos dois. O número de empresas que usam apenas o sistema A é
= 80.
- 40.
- 120.
- 50.
- 90.
> Usam algum: 170. Interseção = 120 + 90 − 170 = 40. Só A = 120 − 40 = **80**.
??? fgv 2
Um terreno retangular tem 600 m² de área. Se o comprimento excede a largura em 10 m, o perímetro do terreno é de
= 100 m.
- 50 m.
- 80 m.
- 120 m.
- 98 m.
> x(x + 10) = 600 → x = 20. Lados 20 e 30 → perímetro **100**.
??? fgv 2
Cada ângulo interno de um polígono regular mede 140°. O número de diagonais desse polígono é
= 27.
- 9.
- 14.
- 20.
- 35.
> Externo = 180° − 140° = 40° → n = 360 ÷ 40 = **9** lados. Diagonais: 9 × 6 ÷ 2 = **27**.
??? fgv 2
No mesmo instante, um poste de 3 m projeta sombra de 2 m e um prédio projeta sombra de 12 m. A altura do prédio é de
= 18 m.
- 8 m.
- 16 m.
- 24 m.
- 36 m.
> Proporção: 3/2 = h/12 → h = **18** m.
??? fgv 2
Na planta de um depósito, na escala 1 : 500, o piso é um retângulo de 8 cm por 5 cm. A área real do piso é de
= 1.000 m².
- 200 m².
- 2.000 m².
- 10.000 m².
- 100 m².
> Lados reais: 8 × 500 = 4.000 cm = 40 m; 5 × 500 = 2.500 cm = 25 m. Área = **1.000 m²**. Pela regra da escala: 40 cm² × 500² = 10.000.000 cm².
??? fgv 2
A arrecadação diária de um posto, em milhares de reais, em função do número x de atendentes, é dada por A(x) = −x² + 16x − 28. A arrecadação máxima é de
= 36 mil reais.
- 28 mil reais.
- 64 mil reais.
- 100 mil reais.
- 8 mil reais.
> x = −16 ÷ (−2) = 8. A(8) = −64 + 128 − 28 = **36**.

=== rlm-aritmetica
t: Proporção, regra de três, porcentagem e juros simples
m: 45
k: razão, proporção, regra de três composta, divisão proporcional, porcentagem, aumento sucessivo, desconto sucessivo, juros simples, desconto simples, misturas, velocidade, torneiras
f: Edital RFB (RLM); Edital SEFAZ-BA (Matemática)
---
## Proporção
$$ a/b = c/d  ⇔  a × d = b × c

**Divisão diretamente proporcional:** R$ 900 entre 2, 3 e 4 → k = 900 ÷ 9 = 100 → **200, 300 e 400**.
**Inversamente proporcional** a 2, 3 e 6 → proporcional a 1/2, 1/3, 1/6 = 3, 2, 1 (mmc 6) → de R$ 600: **300, 200, 100**.

## Regra de três composta
Compare **cada** grandeza com a da incógnita: **direta** mantém; **inversa** inverte.

**Exemplo.** 6 auditores, em 10 dias, trabalhando 8 h/dia, analisam 240 processos. Quantos dias para 4 auditores, 6 h/dia, analisarem 180?
- Auditores: inversa (6/4); horas: inversa (8/6); processos: direta (180/240).
- x = 10 × 6/4 × 8/6 × 180/240 = **15 dias**.

## Porcentagem
**Fator de multiplicação:** aumento de i% → × (1 + i); desconto → × (1 − i).

| Situação | Fator |
|---|---|
| +20% | 1,20 |
| −15% | 0,85 |
| +10% e depois +10% | 1,21 (**21%**, não 20%) |
| +20% e depois −20% | 0,96 (**−4%**) |

=> **Voltar ao original:** preço com 18% embutido "**por fora**": divida por 1,18. Imposto "**por dentro**" de 18%: preço = valor ÷ (1 − 0,18). É a conta do ICMS.

**Variação percentual** = (final − inicial) ÷ inicial. **Ponto percentual** ≠ por cento: de 10% para 12% são **2 pontos** ou **20%**.

**Lucro sobre o custo** × **sobre a venda:** custo 80, venda 100 → 25% sobre o custo; 20% sobre a venda.

## Trabalho conjunto
$$ 1/T = 1/a + 1/b

Torneira A enche em 6 h e B em 3 h: 1/6 + 1/3 = 1/2 → **2 h** juntas. Ralo entra com sinal negativo.

## Velocidade média
Distância **total** ÷ tempo **total** — não é a média das velocidades. Ida a 60 km/h e volta a 40: **48 km/h** (média harmônica: 2 × 60 × 40 ÷ 100).

## Juros simples
$$ J = C × i × n;   M = C × (1 + i × n)

Taxa e prazo na **mesma unidade**. Taxas **proporcionais** = equivalentes em juros simples: 24% ao ano = 2% ao mês. Crescimento **linear**. Para prazo **menor que 1 período**, juros simples rendem **mais** que compostos.

**Exemplo.** R$ 5.000 a 3% ao mês por 8 meses: J = 5.000 × 0,03 × 8 = **1.200**.
Juros **exatos**: 365 dias; **comerciais** (ordinários): 360 dias, mês de 30.

## Desconto simples
| **Comercial** ("por fora") | **Racional** ("por dentro") |
|---|---|
| Sobre o valor **nominal**: D = N × i × n | Sobre o valor **atual**: A = N ÷ (1 + i × n) |
| A = N × (1 − i × n) | D = N − A |

Comercial > racional, para a mesma taxa.
$$ D comercial = D racional × (1 + i × n)

**Exemplo.** Título de R$ 10.000, 4 meses antes, 5% ao mês. Comercial: D = 2.000; A = **8.000**. Taxa **efetiva** = 2.000 ÷ 8.000 = 25% em 4 meses. Racional: A = 10.000 ÷ 1,2 = 8.333,33; D = 1.666,67.
+++
Dois aumentos sucessivos de 10% equivalem a quanto? :: 21%.
Aumento de 20% seguido de desconto de 20%? :: Queda de 4%.
Como achar o preço com imposto de 18% por dentro? :: Dividir o valor sem imposto por 0,82.
Fórmula do montante em juros simples? :: M = C × (1 + i × n).
Desconto comercial simples? :: D = N × i × n, sobre o valor nominal.
Velocidade média de ida e volta, com velocidades v e u? :: 2vu ÷ (v + u).
De 10% para 12%: quantos pontos e quantos por cento? :: 2 pontos percentuais; 20%.
Trabalho conjunto: fórmula? :: 1/T = 1/a + 1/b.
??? ces 2
Uma mercadoria teve seu preço aumentado em 25% e, em seguida, recebeu desconto de 20%. Em relação ao preço original, o preço final
= ficou igual.
- aumentou 5%.
- diminuiu 5%.
- aumentou 1%.
- diminuiu 1%.
> 1,25 × 0,80 = **1,00**.
??? fgv 2
Uma empresa dividiu uma bonificação de R$ 7.800,00 entre três funcionários, em partes inversamente proporcionais ao número de faltas de cada um: 2, 3 e 4. O funcionário com menos faltas recebeu
= R$ 3.600,00.
- R$ 1.800,00.
- R$ 2.400,00.
- R$ 1.733,33.
- R$ 3.900,00.
> Proporcional a 1/2, 1/3, 1/4 = 6, 4, 3 (mmc 12). Soma 13; k = 600. 6 × 600 = **3.600**.
??? ces 2
Um título de valor nominal R$ 20.000,00 foi descontado 3 meses antes do vencimento, pelo desconto comercial simples, à taxa de 4% ao mês. O valor recebido foi de
= R$ 17.600,00.
- R$ 17.857,14.
- R$ 19.200,00.
- R$ 17.694,72.
- R$ 18.400,00.
> D = 20.000 × 0,04 × 3 = 2.400. A = **17.600**. O segundo valor seria o desconto **racional**.

=== rlm-financeira
t: Matemática financeira: juros compostos, taxas, séries e amortização
m: 60
k: juros compostos, taxa efetiva, taxa nominal, taxa real, taxa equivalente, desconto composto, valor presente, fluxo de caixa, VPL, TIR, série uniforme, Tabela Price, SAC, amortização, payback
f: Edital SEFAZ-BA (Matemática Financeira); Edital RFB
---
## Juros compostos
$$ M = C × (1 + i)ⁿ

Crescimento **exponencial**. **Exemplo.** R$ 10.000 a 2% ao mês por 3 meses: 10.000 × 1,061208 = **10.612,08**.

## Taxas
| Taxa | O que é |
|---|---|
| **Nominal** | Período da taxa ≠ da capitalização: "24% ao ano, **capitalizados mensalmente**" |
| **Efetiva** | Período igual ao da capitalização. Acha-se por **proporção**: 24% ÷ 12 = **2% ao mês** |
| **Equivalentes** | Geram o mesmo montante: (1 + i anual) = (1 + i mensal)¹² |
| **Real** | Descontada a inflação |

$$ (1 + i aparente) = (1 + i real) × (1 + inflação)

**Exemplo.** 24% ao ano com capitalização mensal → efetiva anual = 1,02¹² − 1 = **26,82%**.
**Exemplo.** Aplicação rendeu 15,5%, com inflação de 5%: real = 1,155 ÷ 1,05 − 1 = **10%** (e não 10,5%).

**Capitalização contínua:** M = C × e^(i·n).

## Desconto composto
**Racional** (o usual): A = N ÷ (1 + i)ⁿ. **Comercial:** A = N × (1 − i)ⁿ.

## Equivalência de capitais
Traga tudo para a **mesma data** (data focal). Em juros **compostos**, a data focal **não** altera o resultado; em simples, altera.

## Séries uniformes
$$ VP = PMT × [(1 + i)ⁿ − 1] ÷ [(1 + i)ⁿ × i]
$$ VF = PMT × [(1 + i)ⁿ − 1] ÷ i

**Postecipada:** 1ª parcela no fim do período. **Antecipada:** com entrada (multiplique por 1 + i). **Perpetuidade:** VP = PMT ÷ i.

**Exemplo.** Imóvel que rende R$ 2.000 por mês, para sempre, a 0,5% ao mês, vale 2.000 ÷ 0,005 = **400.000**.

## Amortização
$$ Prestação = Amortização + Juros (sobre o saldo devedor anterior)

| | **SAC** | **Price** (francês) |
|---|---|---|
| **Amortização** | **Constante** | Crescente |
| **Juros** | Decrescentes | Decrescentes |
| **Prestação** | **Decrescente** (PA) | **Constante** |
| Total de juros | Menor | Maior |

**Americano:** paga só juros; principal no fim. **SAM (misto):** média entre SAC e Price.

### SAC, exemplo
Dívida de R$ 12.000, 12 meses, 2% ao mês. Amortização = 1.000.
- 1ª: juros 240 → prestação **1.240**. 2ª: juros 2% × 11.000 = 220 → **1.220**. Cada prestação cai 20 (= i × A).
- Juros da parcela k = i × [D − (k − 1) × A]. 7ª: 2% × 6.000 = 120 → **1.120**.

### Price, exemplo
Dívida de R$ 10.000, 2 parcelas, 10%. PMT = 10.000 × 0,1 × 1,21 ÷ 0,21 = **5.761,90**.
- 1ª: juros 1.000; amortização 4.761,90; saldo 5.238,10. 2ª: juros 523,81; amortização 5.238,10. Saldo zero.

## Análise de investimentos
| Método | Regra |
|---|---|
| **VPL** | Σ fluxos descontados à **TMA** − investimento. VPL > 0: aceita |
| **TIR** | Taxa que **zera** o VPL. TIR > TMA: aceita |
| ***Payback*** | Tempo de recuperação; **simples** (sem descontar) ou **descontado** |
| **Índice de lucratividade** | VP das entradas ÷ investimento > 1 |

**Exemplo.** Investimento 1.000; entradas de 600 e 605; TMA 10%: VPL = 545,45 + 500 − 1.000 = **45,45**.

=> Quando a banca dá uma **tabela** de (1 + i)ⁿ, não calcule potências: procure o fator.
+++
Taxa efetiva mensal de 18% ao ano capitalizados mensalmente? :: 1,5% ao mês (proporcional).
Fórmula da taxa real? :: (1 + aparente) ÷ (1 + inflação) − 1.
O que é constante no SAC e na Price? :: SAC: amortização. Price: prestação.
Como se calculam os juros de cada prestação? :: Taxa × saldo devedor do período anterior.
Valor presente de uma perpetuidade? :: PMT ÷ i.
Quando aceitar um projeto pelo VPL e pela TIR? :: VPL maior que zero; TIR maior que a TMA.
Queda de cada prestação no SAC? :: i × amortização, constante.
??? ces 2
Um financiamento de R$ 60.000,00 será pago em 60 prestações mensais pelo Sistema de Amortização Constante, à taxa de 1% ao mês. O valor da 11ª prestação será de
= R$ 1.500,00.
- R$ 1.600,00.
- R$ 1.510,00.
- R$ 1.490,00.
- R$ 1.000,00.
> A = 1.000. Após 10 prestações, saldo = 50.000. Juros = 500. Prestação = **1.500**.
??? ces 2
Uma aplicação rendeu 13,4% em um ano em que a inflação foi de 5%. A taxa real de juros da aplicação foi de
= 8,0%.
- 8,4%.
- 18,4%.
- 19,1%.
- 2,7%.
> 1,134 ÷ 1,05 = 1,08.
??? fgv 2
Um capital de R$ 20.000,00 foi aplicado a juros compostos de 20% ao ano, capitalizados semestralmente. Após um ano, o montante será de
= R$ 24.200,00.
- R$ 24.000,00.
- R$ 28.800,00.
- R$ 22.000,00.
- R$ 24.400,00.
> Taxa efetiva: 10% ao semestre. 20.000 × 1,1² = **24.200**.
??? ces 3
Um empréstimo de R$ 10.000,00 será pago em prestações mensais iguais pela Tabela Price, a 2% ao mês. Se o valor de cada prestação é de R$ 1.113,27, o saldo devedor logo após o pagamento da primeira prestação será de
= R$ 9.086,73.
- R$ 8.886,73.
- R$ 9.000,00.
- R$ 10.200,00.
- R$ 9.800,00.
> Juros: 200. Amortização: 1.113,27 − 200 = 913,27. Saldo: 10.000 − 913,27 = **9.086,73**.

=== rlm-contagem
t: Análise combinatória e progressões
m: 40
k: princípio multiplicativo, permutação, permutação com repetição, permutação circular, arranjo, combinação, progressão aritmética, progressão geométrica, anagramas, comissões
f: Edital RFB (RLM)
---
## Princípios
- **Multiplicativo ("e"):** etapas sucessivas → **multiplica**.
- **Aditivo ("ou"):** casos exclusivos → **soma**.
- **Complementar:** "pelo menos um" = **total − nenhum**.

=> Comece pela posição com **mais restrições**.

## Qual fórmula?
| Pergunta | Ferramenta |
|---|---|
| Usa **todos** e a ordem importa | **Permutação:** n! |
| Com elementos **repetidos** | n! ÷ (a! × b! …) |
| Em **círculo** | (n − 1)! |
| Usa **parte** e a **ordem importa** (senha, pódio, cargos diferentes) | **Arranjo:** n! ÷ (n − p)! |
| Usa parte e a **ordem não importa** (comissão, grupo, jogo) | **Combinação:** n! ÷ [p! (n − p)!] |

=> Teste: troque dois escolhidos de lugar. **Mudou** o resultado? Arranjo. Não mudou? Combinação.

$$ C(n, p) = C(n, n − p)

**Exemplos**
1. **Anagramas** de FISCO: 5! = **120**. De TAXA: 4! ÷ 2! = **12**. De ARARA: 5! ÷ (3! 2!) = **10**.
2. Anagramas de FISCO com **vogais juntas**: trate I e O como bloco: 4! × 2! = **48**.
3. Números de 3 algarismos **distintos** com 1 a 5: 5 × 4 × 3 = **60**.
4. **Comissão** de 3 entre 8 pessoas: C(8,3) = **56**.
5. Comissão com 2 homens e 1 mulher, entre 5 homens e 4 mulheres: C(5,2) × 4 = **40**.
6. Comissão de 3 com **pelo menos uma** mulher: C(9,3) − C(5,3) = 84 − 10 = **74**.
7. Apertos de mão entre 10 pessoas: C(10,2) = **45**.
8. **Soluções inteiras não negativas** de x + y + z = 7: C(7 + 2, 2) = **36** (combinação com repetição).

## Progressões
| **PA** (soma r) | **PG** (multiplica q) |
|---|---|
| aₙ = a₁ + (n − 1) r | aₙ = a₁ × qⁿ⁻¹ |
| Sₙ = (a₁ + aₙ) n ÷ 2 | Sₙ = a₁ (qⁿ − 1) ÷ (q − 1) |
| Termo do meio = média **aritmética** | Termo do meio = média **geométrica** |
| | Infinita, \|q\| < 1: S = a₁ ÷ (1 − q) |

Juros **simples** formam PA; **compostos**, PG.

**Exemplo.** Soma dos números de 1 a 100: 101 × 50 = **5.050**.
**Exemplo.** Autuações: 20 no 1º mês, aumentando 5 a cada mês. No 12º: 20 + 11 × 5 = 75. No ano: (20 + 75) × 12 ÷ 2 = **570**.
+++
Comissão: arranjo ou combinação? :: Combinação (a ordem não importa).
Presidente, vice e secretário entre 10 pessoas? :: Arranjo: 10 × 9 × 8 = 720.
"Pelo menos um" se resolve como? :: Total menos nenhum.
Anagramas com letras repetidas? :: n! dividido pelos fatoriais das repetições.
Permutação circular de n? :: (n − 1)!.
Soma dos n termos de uma PA? :: (a₁ + aₙ) × n ÷ 2.
Soma da PG infinita? :: a₁ ÷ (1 − q), se |q| < 1.
??? fgv 2
De um grupo de 6 auditores e 4 analistas será formada uma equipe com 3 auditores e 2 analistas. O número de equipes possíveis é
= 120.
- 26.
- 252.
- 240.
- 60.
> C(6,3) × C(4,2) = 20 × 6 = **120**.
??? ces 2
Uma senha é formada por 2 letras distintas, escolhidas entre A, B, C, D e E, seguidas de 3 algarismos, que podem se repetir. O número de senhas possíveis é
= 20.000.
- 25.000.
- 14.400.
- 10.000.
- 2.000.
> 5 × 4 × 10 × 10 × 10 = **20.000**.
??? fgv 2
Uma comissão de 4 pessoas será escolhida entre 5 homens e 5 mulheres. O número de comissões com pelo menos um homem e pelo menos uma mulher é
= 200.
- 210.
- 205.
- 100.
- 190.
> Total: C(10,4) = 210. Só homens: 5. Só mulheres: 5. 210 − 10 = **200**.
