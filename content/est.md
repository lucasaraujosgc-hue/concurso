=== est-descritiva
t: Estatística descritiva
m: 55
k: média, mediana, moda, variância, desvio padrão, coeficiente de variação, quartil, amplitude interquartil, boxplot, assimetria, curtose, distribuição de frequência, histograma, outlier, média ponderada
f: Edital RFB (Estatística); Edital SEFAZ-BA
---
## Variáveis e gráficos
**Qualitativas:** nominais (cor, Estado), ordinais (grau). **Quantitativas:** discretas (nº de autos), contínuas (valor).
**Gráficos:** barras (qualitativas), setores (partes de um todo), **histograma** (contínuas, em classes; **área** proporcional à frequência), **ogiva** (acumulada), ***boxplot***, dispersão.

## Medidas de posição
| Medida | Como | Sensível a extremos? |
|---|---|---|
| **Média** | Σx ÷ n; ponderada: Σ(x·p) ÷ Σp | **Sim** |
| **Mediana** | Valor central dos dados **ordenados**; n par: média dos dois centrais | Não |
| **Moda** | Mais frequente; pode não existir ou ser múltipla | Não |

**Outras médias:** geométrica (ⁿ√ do produto), harmônica (n ÷ Σ1/x). **Harmônica ≤ geométrica ≤ aritmética**.

**Propriedades da média:** somar k a todos soma **k**; multiplicar por k multiplica por **k**; soma dos **desvios** = **0**; a soma dos **quadrados** dos desvios é **mínima** em torno da média. A soma dos desvios **absolutos** é mínima em torno da **mediana**.

**Separatrizes:** quartis (Q1, Q2 = mediana, Q3), decis, percentis.

## Dispersão
$$ Variância populacional: σ² = Σ(x − μ)² ÷ N = média dos quadrados − quadrado da média
$$ Variância amostral: s² = Σ(x − x̄)² ÷ (n − 1)
$$ Desvio padrão = √variância;   Coeficiente de variação: CV = desvio padrão ÷ média

| Transformação | Média | Variância | Desvio padrão |
|---|---|---|---|
| **+ k** | + k | **não muda** | não muda |
| **× k** | × k | **× k²** | × \|k\| |

**CV** compara dispersão de conjuntos com unidades ou médias **diferentes**. Adimensional.

**Exemplo.** Dados: 2, 4, 4, 6, 9. Média = 5; mediana = 4; moda = 4. Desvios²: 9, 1, 1, 1, 16 = 28. σ² = 5,6; s² = **7**.

## Boxplot e extremos
$$ Amplitude interquartil: AIQ = Q3 − Q1
$$ Limites: Q1 − 1,5 × AIQ  e  Q3 + 1,5 × AIQ

Fora deles: ***outlier***. A caixa contém **50%** dos dados.

## Assimetria e curtose
| **Simétrica** | **Assimétrica à direita (positiva)** | **À esquerda (negativa)** |
|---|---|---|
| Média = mediana = moda | Moda < mediana < **média** | **Média** < mediana < moda |

A **média** é puxada para a **cauda**. Renda e arrecadação por contribuinte: assimetria **positiva**.
**Curtose:** **lepto**cúrtica (pontuda, caudas pesadas), **meso**cúrtica (normal), **plati**cúrtica (achatada).

## Dados agrupados em classes
Use o **ponto médio** para a média. **Mediana por interpolação:**
$$ Md = Li + [(n/2 − F anterior) ÷ f da classe] × amplitude

**Exemplo.** Classes 0–10 (f = 10), 10–20 (f = 20), 20–30 (f = 10). n/2 = 20 → classe 10–20: Md = 10 + (20 − 10) ÷ 20 × 10 = **15**.

**Moda bruta:** ponto médio da classe modal. **Czuber** usa as diferenças de frequência.
+++
Somar 10 a todos os dados altera o desvio padrão? :: Não.
Multiplicar os dados por 3 faz o quê com a variância? :: Multiplica por 9.
Fórmula prática da variância populacional? :: Média dos quadrados menos quadrado da média.
Divisor da variância amostral? :: n − 1.
Na assimetria positiva, qual a ordem de moda, mediana e média? :: Moda < mediana < média.
Para que serve o coeficiente de variação? :: Comparar dispersões de conjuntos com médias ou unidades diferentes.
Critério de outlier no boxplot? :: Abaixo de Q1 − 1,5 AIQ ou acima de Q3 + 1,5 AIQ.
Qual medida de posição é menos afetada por extremos? :: A mediana.
??? fgv 2
Os salários de uma empresa têm média de R$ 4.000,00 e desvio padrão de R$ 500,00. Todos os salários receberam reajuste de 10% e, depois, abono fixo de R$ 200,00. A nova média e o novo desvio padrão são, respectivamente,
= R$ 4.600,00 e R$ 550,00.
- R$ 4.600,00 e R$ 750,00.
- R$ 4.400,00 e R$ 550,00.
- R$ 4.600,00 e R$ 500,00.
- R$ 4.600,00 e R$ 605,00.
> Média: 4.000 × 1,1 + 200. Desvio: 500 × 1,1; a soma de constante não o altera.
??? ces 2
Considere o conjunto de dados: 3, 5, 5, 7, 10, 12. A mediana e a amplitude são, respectivamente,
= 6 e 9.
- 5 e 9.
- 7 e 9.
- 6 e 12.
- 7 e 7.
> n par: (5 + 7) ÷ 2 = 6. Amplitude: 12 − 3 = 9.
??? fgv 2
Em um conjunto de dados, o primeiro quartil é 20 e o terceiro quartil é 36. Segundo o critério usual do boxplot, será considerado valor atípico o valor
= 62.
- 58.
- 0.
- 44.
- 10.
> AIQ = 16. Limites: 20 − 24 = −4 e 36 + 24 = 60. Só **62** fica fora.

=== est-probabilidade
t: Probabilidade, probabilidade condicional e Bayes
m: 50
k: probabilidade, espaço amostral, eventos independentes, eventos mutuamente exclusivos, probabilidade condicional, teorema de Bayes, probabilidade total, árvore de probabilidades, sensibilidade, falso positivo
f: Edital RFB (Estatística); Edital SEFAZ-BA
---
## Base
$$ P(A) = casos favoráveis ÷ casos possíveis (igualmente prováveis)
$$ P(não A) = 1 − P(A)
$$ P(A ∪ B) = P(A) + P(B) − P(A ∩ B)

| **Mutuamente exclusivos** | **Independentes** |
|---|---|
| Não podem ocorrer juntos: P(A∩B) = **0** | Um não altera o outro: P(A∩B) = **P(A) × P(B)** |

!! Se A e B têm probabilidade positiva, **não** podem ser exclusivos **e** independentes ao mesmo tempo.

## Condicional
$$ P(A | B) = P(A ∩ B) ÷ P(B)
$$ P(A ∩ B) = P(B) × P(A | B)

=> "**Dado que**", "**sabendo-se que**", "**entre os** que": reduza o universo a B.

**Exemplo com tabela**
| | Regular | Irregular | Total |
|---|---|---|---|
| Comércio | 70 | 30 | 100 |
| Indústria | 45 | 5 | 50 |
| **Total** | 115 | 35 | 150 |

P(irregular) = 35/150. P(irregular | comércio) = 30/100 = **30%**. P(comércio | irregular) = 30/35 = **6/7**. Repare: são perguntas diferentes.

## Sorteios
**Com reposição:** independentes. **Sem reposição:** o total muda.
Urna com 5 boas e 3 ruins, 2 retiradas **sem** reposição: P(duas boas) = 5/8 × 4/7 = **5/14**. Uma boa e uma ruim: 2 × 5/8 × 3/7 = **15/28** (duas ordens!).

**Pelo menos um** = 1 − P(nenhum). Três autos, cada um com 10% de chance de erro, independentes: 1 − 0,9³ = **27,1%**.

## Probabilidade total e Bayes
$$ P(B) = Σ P(Aᵢ) × P(B | Aᵢ)
$$ P(A | B) = P(A) × P(B | A) ÷ P(B)

**Exemplo fiscal.** 10% das declarações têm fraude. O sistema aponta 80% das fraudulentas e, por engano, 5% das corretas. Uma declaração foi apontada. Qual a chance de ser fraudulenta?

| Em 1.000 declarações | Apontadas |
|---|---|
| 100 com fraude | 80 |
| 900 corretas | 45 |

P(fraude | apontada) = 80 ÷ 125 = **64%**.

=> Use **frequências naturais** (1.000 casos): é mais rápido e seguro que a fórmula.

**Valor esperado:** Σ x × P(x).
+++
Eventos independentes: P(A e B)? :: P(A) × P(B).
Eventos mutuamente exclusivos: P(A ou B)? :: P(A) + P(B).
Fórmula da probabilidade condicional? :: P(A|B) = P(A∩B) ÷ P(B).
"Pelo menos um" se calcula como? :: 1 − P(nenhum).
P(A|B) é igual a P(B|A)? :: Não, em geral.
Atalho para Bayes? :: Montar uma tabela com 1.000 casos e contar.
??? fgv 2
Em uma malha fiscal, 5% das declarações contêm inconsistências. Um algoritmo identifica corretamente 90% das inconsistentes e sinaliza, indevidamente, 10% das regulares. Se uma declaração foi sinalizada, a probabilidade de conter inconsistência é, aproximadamente, de
= 32%.
- 90%.
- 45%.
- 14%.
- 50%.
> Em 1.000: 50 inconsistentes (45 sinalizadas); 950 regulares (95 sinalizadas). 45 ÷ 140 = **32,1%**.
??? ces 2
A probabilidade de que um processo seja analisado no prazo é de 80%. Escolhendo-se 3 processos independentes, a probabilidade de que pelo menos um não seja analisado no prazo é de
= 48,8%.
- 51,2%.
- 60,0%.
- 20,0%.
- 0,8%.
> 1 − 0,8³ = 1 − 0,512 = **0,488**.
??? fgv 2
Sejam A e B eventos independentes, com P(A) = 0,4 e P(B) = 0,5. O valor de P(A ∪ B) é
= 0,70.
- 0,90.
- 0,20.
- 0,80.
- 0,45.
> 0,4 + 0,5 − 0,4 × 0,5 = **0,70**.

=== est-distribuicoes
t: Variáveis aleatórias e distribuições de probabilidade
m: 55
k: variável aleatória, esperança, variância, covariância, correlação, Bernoulli, binomial, Poisson, geométrica, hipergeométrica, uniforme, exponencial, distribuição normal, normal padrão, teorema central do limite, desigualdade de Chebyshev
f: Edital RFB (Estatística); Edital SEFAZ-BA
---
## Esperança e variância
$$ E(X) = Σ x · P(x);   Var(X) = E(X²) − [E(X)]²

| Propriedade | |
|---|---|
| E(aX + b) | a·E(X) + b |
| Var(aX + b) | **a²·Var(X)** |
| E(X ± Y) | E(X) ± E(Y), sempre |
| Var(X ± Y) | Var(X) + Var(Y) **± 2Cov(X, Y)** |
| Se **independentes** | Cov = 0; Var(X **−** Y) = Var(X) **+** Var(Y) |

$$ Cov(X, Y) = E(XY) − E(X)·E(Y);   Correlação: ρ = Cov ÷ (σx·σy), entre −1 e 1

Independência → correlação zero. O inverso **não** vale.

## Discretas
| Distribuição | Quando | P(X = k) | E(X) | Var(X) |
|---|---|---|---|---|
| **Bernoulli** | Uma tentativa | p ou 1 − p | p | p(1 − p) |
| **Binomial** (n, p) | Nº de sucessos em **n** tentativas **independentes** | C(n,k) pᵏ (1−p)ⁿ⁻ᵏ | **np** | **np(1 − p)** |
| **Geométrica** | Tentativas até o **1º** sucesso | (1−p)ᵏ⁻¹ p | 1/p | (1−p)/p² |
| **Hipergeométrica** | Amostra **sem reposição** | C(K,k)·C(N−K,n−k)/C(N,n) | n·K/N | menor que a binomial |
| **Poisson** (λ) | Ocorrências por **intervalo** | e^(−λ) λᵏ ÷ k! | **λ** | **λ** |

**Poisson:** média = variância. Intervalo muda, λ muda na proporção: 6 por hora = 3 por meia hora. Aproxima a binomial quando n é grande e p pequeno.

**Exemplo — binomial.** 4 autos, 20% de chance de impugnação cada. P(exatamente 1) = 4 × 0,2 × 0,8³ = **0,4096**.
**Exemplo — Poisson.** λ = 2 por dia. P(nenhuma) = e⁻² ≈ **0,135**.

## Contínuas
| Distribuição | Parâmetros | E(X) | Var(X) |
|---|---|---|---|
| **Uniforme** [a, b] | densidade 1 ÷ (b − a) | (a + b)/2 | (b − a)²/12 |
| **Exponencial** (λ) | Tempo **entre** ocorrências; **sem memória** | 1/λ | 1/λ² |
| **Normal** (μ, σ²) | Simétrica, em sino | μ | σ² |

Na contínua, P(X = x) = **0**; probabilidade é **área**.

### Normal
$$ Z = (X − μ) ÷ σ

- 68% entre μ ± 1σ; **95%** entre μ ± **1,96σ**; 99,7% entre μ ± 3σ.
- Pontos: 90% → **1,645**; 95% → **1,96**; 99% → **2,58**.
- Simetria: P(Z < −a) = P(Z > a).

**Exemplo.** Valores médios de 100, desvio 20. P(X > 130) = P(Z > 1,5) = 1 − 0,9332 = **6,68%**.

Soma de normais independentes é normal: médias se somam, **variâncias** se somam.

## Teorema central do limite
Para n grande (≥ 30), a **média amostral** é aproximadamente **normal**, qualquer que seja a população:
$$ X̄ ~ N(μ, σ²/n);   erro padrão = σ ÷ √n

## Chebyshev
Para **qualquer** distribuição: P(|X − μ| < kσ) ≥ 1 − 1/k². Com k = 2: pelo menos **75%**.
+++
Var(2X + 5) em função de Var(X)? :: 4 · Var(X).
Var(X − Y), independentes? :: Var(X) + Var(Y).
Média e variância da binomial? :: np e np(1 − p).
O que a Poisson tem de especial? :: Média igual à variância (λ).
Valor de z para 95% de confiança? :: 1,96.
Erro padrão da média? :: σ ÷ √n.
Correlação zero implica independência? :: Não.
Distribuição para amostra sem reposição? :: Hipergeométrica.
??? fgv 2
O número de autos de infração lavrados por dia em uma unidade segue distribuição de Poisson com média 3. A probabilidade de que, em dois dias, nenhum auto seja lavrado é de
= e⁻⁶.
- e⁻³.
- 2e⁻³.
- 3e⁻⁶.
- 1 − e⁻⁶.
> Em dois dias, λ = 6. P(0) = e⁻⁶ × 6⁰ ÷ 0! = **e⁻⁶**.
??? ces 2
A variável X tem distribuição binomial com média 12 e variância 4,8. O número de tentativas n é igual a
= 20.
- 12.
- 30.
- 24.
- 40.
> np = 12; np(1 − p) = 4,8 → 1 − p = 0,4 → p = 0,6 → n = **20**.
??? fgv 2
As arrecadações mensais de dois postos são independentes, normalmente distribuídas, com médias de 50 e 30 e desvios padrão de 6 e 8, em milhares de reais. O desvio padrão da soma das arrecadações é de
= 10.
- 14.
- 7.
- 2.
- 100.
> Somam-se **variâncias**: 36 + 64 = 100 → desvio **10**.

=== est-inferencia
t: Inferência: estimação, testes de hipóteses e amostragem
m: 55
k: estimador, viés, intervalo de confiança, margem de erro, tamanho da amostra, teste de hipóteses, hipótese nula, erro tipo I, erro tipo II, nível de significância, valor-p, poder do teste, distribuição t, qui-quadrado, amostragem aleatória, estratificada
f: Edital RFB (Estatística); Edital SEFAZ-BA (Estatística Aplicada)
---
## Amostragem
| Técnica | Como |
|---|---|
| **Aleatória simples** | Sorteio; todos com a mesma chance |
| **Sistemática** | Intervalo k = N/n, a partir de início sorteado |
| **Estratificada** | Grupos **homogêneos por dentro** e diferentes entre si; amostra de **cada** grupo |
| **Conglomerados** | Grupos **heterogêneos** (bairros); sorteia **grupos** inteiros |
| Não probabilística | Conveniência, julgamento, cotas |

## Estimadores
**Não viesado:** E(θ̂) = θ. **Eficiente:** menor variância. **Consistente:** converge com n. A **média** amostral é não viesada; a variância com **n − 1**, também.
**Máxima verossimilhança:** escolhe o parâmetro que torna a amostra mais provável.

## Intervalo de confiança
$$ Média: x̄ ± z · σ/√n   (σ desconhecido e n pequeno: usa-se t, com n − 1 graus de liberdade)
$$ Proporção: p̂ ± z · √[p̂(1 − p̂)/n]

**Interpretação:** em 95% das amostras, o intervalo **assim construído** conteria o parâmetro. **Não** é "95% de chance de μ estar neste intervalo".

- **Amplitude** aumenta com a **confiança** e a variabilidade; diminui com **√n**. Para reduzir a margem **à metade**, **quadruplique** n.

**Exemplo.** n = 100, x̄ = 50, σ = 10, 95%: 50 ± 1,96 × 1 = **[48,04; 51,96]**.

$$ Tamanho da amostra: n = (z·σ/E)²;   proporção: n = z²·p(1 − p)/E²   (pior caso: p = 0,5)

## Testes de hipóteses
**H₀:** hipótese nula (sempre com **igualdade**). **H₁:** alternativa (≠, > ou <).

| Decisão | H₀ **verdadeira** | H₀ **falsa** |
|---|---|---|
| **Rejeita** H₀ | **Erro tipo I** (α) | Acerto: **poder** (1 − β) |
| **Não rejeita** | Acerto | **Erro tipo II** (β) |

- **α = nível de significância** = P(rejeitar H₀ | H₀ verdadeira).
- Reduzir α **aumenta** β, mantido n. Só aumentar **n** reduz ambos.

### Valor-p
Probabilidade, **supondo H₀ verdadeira**, de obter resultado **tão ou mais extremo** que o observado.
$$ valor-p ≤ α → rejeita H₀

!! Valor-p **não** é a probabilidade de H₀ ser verdadeira. E "não rejeitar" não é "provar" H₀.

### Estatísticas de teste
| Teste | Distribuição |
|---|---|
| Média, σ conhecido ou n grande | **z** |
| Média, σ desconhecido, n pequeno | ***t* de Student** |
| **Variância**; **independência** em tabelas; aderência | **Qui-quadrado** |
| Comparar **variâncias**; ANOVA (3 ou mais médias) | **F** |

**Exemplo.** H₀: μ = 100; H₁: μ > 100. n = 64, x̄ = 103, σ = 16. z = 3 ÷ (16/8) = **1,5**. Crítico a 5% unilateral: 1,645 → **não rejeita**. Valor-p = 6,68%.

**Qui-quadrado de independência:** Σ (O − E)² ÷ E; graus de liberdade = (linhas − 1) × (colunas − 1).
+++
Erro tipo I? :: Rejeitar H₀ verdadeira; probabilidade α.
Erro tipo II? :: Não rejeitar H₀ falsa; probabilidade β.
Quando se rejeita H₀ pelo valor-p? :: Quando valor-p ≤ α.
O que fazer para reduzir a margem de erro à metade? :: Quadruplicar o tamanho da amostra.
Poder do teste? :: 1 − β: probabilidade de rejeitar H₀ falsa.
Estratificada × conglomerados? :: Estratificada: amostra de todos os grupos homogêneos. Conglomerados: sorteia grupos heterogêneos.
Quando se usa a t de Student? :: σ desconhecido e amostra pequena, população normal.
Graus de liberdade do qui-quadrado em tabela 3 × 4? :: 2 × 3 = 6.
??? fgv 2
Em um teste de hipóteses, obteve-se valor-p igual a 0,03. É correto concluir que
= a hipótese nula é rejeitada ao nível de 5% e não é rejeitada ao nível de 1%.
- a hipótese nula é rejeitada ao nível de 1% e não é rejeitada ao nível de 5%.
- a probabilidade de a hipótese nula ser verdadeira é de 3%.
- a probabilidade de erro tipo II é de 3%.
- o poder do teste é de 97%.
> 0,03 ≤ 0,05 → rejeita. 0,03 > 0,01 → não rejeita.
??? ces 2
Para estimar a proporção de contribuintes em dívida, deseja-se margem de erro de 5 pontos percentuais, com confiança de 95% (z = 1,96), sem informação prévia sobre a proporção. O tamanho mínimo da amostra é de, aproximadamente,
= 385.
- 97.
- 1.537.
- 196.
- 271.
> n = 1,96² × 0,25 ÷ 0,0025 = **384,16** → 385.
??? fgv 3
Uma amostra aleatória de 36 notas fiscais apresentou valor médio de R$ 520,00. O desvio padrão populacional é de R$ 90,00. O intervalo de confiança de 95% para o valor médio, usando z = 1,96, é
= [490,60; 549,40].
- [505,00; 535,00].
- [343,60; 696,40].
- [517,06; 522,94].
- [495,32; 544,68].
> Erro padrão = 90 ÷ 6 = 15. Margem = 1,96 × 15 = **29,40**.

=== est-regressao
t: Correlação, regressão linear, múltipla e logística; séries temporais
m: 55
k: correlação, regressão linear simples, mínimos quadrados, coeficiente de determinação, R quadrado, resíduos, regressão múltipla, multicolinearidade, regressão logística, odds ratio, séries temporais, tendência, sazonalidade, ARIMA, média móvel, heterocedasticidade
f: Edital RFB (Estatística)
---
## Correlação de Pearson
$$ r = Cov(X, Y) ÷ (sx·sy);   −1 ≤ r ≤ 1

Mede força e sentido da relação **linear**. r = 0 não exclui relação não linear. Não muda com troca de **unidade**. **Correlação não é causalidade**.

## Regressão linear simples
$$ Y = β₀ + β₁X + ε;   reta estimada: ŷ = b₀ + b₁x

**Mínimos quadrados:** minimizam a soma dos **quadrados dos resíduos**.
$$ b₁ = Sxy ÷ Sxx = r · (sy/sx);   b₀ = ȳ − b₁·x̄

- A reta **sempre** passa por (x̄, ȳ). Soma dos resíduos = **0**.
- **b₁:** variação média de Y para **+1** em X. **b₀:** Y quando X = 0 (pode não ter sentido prático).
- Sinal de b₁ = sinal de r.

**Exemplo.** x̄ = 10, ȳ = 50, Sxy = 120, Sxx = 40 → b₁ = 3; b₀ = 20. ŷ = 20 + 3x. Para x = 12: **56**.

### Qualidade do ajuste
$$ SQT = SQReg + SQRes;   R² = SQReg ÷ SQT = 1 − SQRes ÷ SQT

**R²:** proporção da **variação de Y explicada** pelo modelo. Na simples, **R² = r²**.

### Pressupostos dos erros
Média **zero**; variância **constante** (**homocedasticidade**); **independência** (sem autocorrelação); **normalidade** (para testes). Violações: **heterocedasticidade**, autocorrelação (Durbin-Watson).

**Teste de b₁:** H₀: β₁ = 0; t = b₁ ÷ erro padrão, com **n − 2** graus de liberdade. Teste **F**: modelo como um todo.

## Regressão múltipla
$$ Y = β₀ + β₁X₁ + … + βₖXₖ + ε

- Cada coeficiente: efeito de Xⱼ **mantidas as demais constantes** (*ceteris paribus*).
- R² **nunca diminui** ao incluir variável; por isso, usa-se o **R² ajustado**.
- **Multicolinearidade:** X's muito correlacionados; infla os erros padrão (VIF alto).
- Graus de liberdade dos resíduos: n − k − 1. Qualitativas: variáveis ***dummy*** (categorias − 1).

## Regressão logística
Y é **binário** (sonega ou não). Modela a **probabilidade**, entre 0 e 1:
$$ ln[p ÷ (1 − p)] = β₀ + β₁X   (logito);   p = 1 ÷ [1 + e^−(β₀ + β₁X)]

- **Chance** (*odds*) = p ÷ (1 − p). **Razão de chances** (*odds ratio*) = **e^β₁**: multiplica a **chance** a cada +1 em X.
- Estimada por **máxima verossimilhança**, e não por mínimos quadrados.

**Exemplo.** β₁ = 0,693 → OR = e^0,693 ≈ **2**: a chance **dobra**. Se p = 0,8, chance = 4.

## Séries temporais
Observações **ordenadas no tempo**. **Componentes:** **tendência**, **sazonalidade** (período fixo: Natal), **ciclo** (sem período fixo), **irregular**.
- **Aditivo:** Y = T + S + I (amplitude sazonal constante). **Multiplicativo:** Y = T × S × I (amplitude cresce com o nível).
- **Estacionária:** média, variância e autocovariância constantes. **Diferenciação** remove a tendência.
- **Suavização:** média móvel; exponencial simples (sem tendência), **Holt** (tendência), **Holt-Winters** (tendência e sazonalidade).
- **ARIMA(p, d, q):** p = autorregressivo; **d = nº de diferenças**; q = médias móveis. **FAC e FACP** ajudam a escolher.

Arrecadação mensal de ICMS: tendência + sazonalidade (dezembro e janeiro) → Holt-Winters ou SARIMA.
+++
R² na regressão simples é igual a quê? :: r² (quadrado da correlação).
Por qual ponto a reta de mínimos quadrados sempre passa? :: (x̄, ȳ).
Fórmulas de b₁ e b₀? :: b₁ = Sxy/Sxx; b₀ = ȳ − b₁x̄.
O que é multicolinearidade? :: Correlação alta entre variáveis explicativas.
Por que usar R² ajustado? :: Porque o R² nunca diminui ao incluir variáveis.
Na logística, e elevado a β₁ é o quê? :: Razão de chances (odds ratio).
Significado do d em ARIMA(p,d,q)? :: Número de diferenciações para tornar a série estacionária.
Correlação implica causalidade? :: Não.
??? fgv 2
Em uma regressão linear simples entre número de fiscalizações (X) e arrecadação (Y), em milhões, obteve-se ŷ = 12 + 0,8x, com coeficiente de correlação igual a 0,9. É correto afirmar que
= 81% da variação da arrecadação é explicada pelo modelo.
- 90% da variação da arrecadação é explicada pelo modelo.
- a cada fiscalização adicional, a arrecadação aumenta, em média, 12 milhões.
- as fiscalizações são a causa comprovada do aumento da arrecadação.
- a arrecadação prevista para 10 fiscalizações é de 8 milhões.
> R² = 0,9² = **0,81**. Inclinação: 0,8 milhão. Para x = 10: 20 milhões.
??? fgv 3
Um modelo de regressão logística para a ocorrência de fraude apresentou coeficiente igual a ln 3 para a variável binária "empresa com menos de 1 ano". Interpreta-se que, mantidas as demais variáveis, empresas com menos de 1 ano têm
= chance de fraude três vezes maior que as demais.
- probabilidade de fraude três pontos percentuais maior que as demais.
- probabilidade de fraude exatamente três vezes maior que as demais.
- chance de fraude 30% maior que as demais.
- logaritmo da probabilidade de fraude igual a 3.
> e^(ln 3) = 3 multiplica a **chance** p/(1 − p), e não a probabilidade.
??? ces 2
Em uma amostra, obtiveram-se: média de X igual a 5, média de Y igual a 40, Sxy igual a 60 e Sxx igual a 20. A reta de regressão de Y em X, pelo método dos mínimos quadrados, é
= ŷ = 25 + 3x.
- ŷ = 40 + 3x.
- ŷ = 3 + 25x.
- ŷ = 38,33 + 0,33x.
- ŷ = 55 − 3x.
> b₁ = 60 ÷ 20 = 3. b₀ = 40 − 3 × 5 = **25**.
