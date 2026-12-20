=== dad-conceitos
t: Dados: conceitos, qualidade e governança
m: 35
k: dado, informação, conhecimento, metadados, dados estruturados, dados não estruturados, qualidade de dados, governança de dados, DAMA, catálogo de dados, linhagem, dados mestres, ciclo de vida dos dados, dados abertos, LGPD
f: Edital RFB (Fluência em Dados); DAMA-DMBOK 2; Decreto 10.046/2019
---
## Do dado à decisão
**Dado** (fato bruto: 4.500) → **informação** (com contexto: NF de R$ 4.500) → **conhecimento** (padrão: o cliente compra sempre abaixo de 5 mil) → **sabedoria** (decisão). É a pirâmide **DIKW**.

| Tipo | Exemplo | Onde vive |
|---|---|---|
| **Estruturado** | Tabela de contribuintes | Banco relacional |
| **Semiestruturado** | **XML** da NF-e, **JSON**, HTML | Documentos |
| **Não estruturado** | Texto, imagem, áudio, PDF | *Data lake* |

**Metadados:** dados **sobre** dados. **Técnicos** (tipo, tabela), **de negócio** (definição, regra), **operacionais** (data da carga).

**Dados mestres** (*master data*): entidades centrais (contribuinte, produto), cadastro único. **De referência:** códigos e tabelas (NCM, município). **Transacionais:** eventos (notas).

## Qualidade: dimensões
| Dimensão | Pergunta | Exemplo de falha |
|---|---|---|
| **Completude** | Falta algo? | CPF em branco |
| **Unicidade** | Há duplicatas? | Mesmo CNPJ duas vezes |
| **Validade** | Segue o formato e o domínio? | UF "BB" |
| **Acurácia** | Corresponde à realidade? | Endereço antigo |
| **Consistência** | Bate entre sistemas? | Nome diferente no CPF e no IR |
| **Tempestividade** | Está atual? | Baixa de ontem não aparece |

**Tratamento:** *profiling* (conhecer) → **limpeza** → padronização → **deduplicação** → enriquecimento → monitoramento. **Valores ausentes:** excluir, imputar (média, mediana, modelo), marcar. *Garbage in, garbage out.*

## Governança de dados
**Autoridade e controle** (planejamento, monitoramento, execução) sobre a gestão dos dados. **Não** é só da TI.

**DAMA-DMBOK:** governança no **centro** da "roda", cercada por 10 áreas: arquitetura; modelagem; armazenamento; **segurança**; integração; documentos e conteúdo; dados mestres e de referência; *data warehousing* e BI; **metadados**; **qualidade**.

| Papel | Faz |
|---|---|
| ***Data owner*** | **Responde** pelo dado; decide acesso |
| ***Data steward*** (curador) | Cuida de definição e qualidade, no dia a dia |
| ***Data custodian*** | Guarda técnica (TI) |

**Linhagem** (*lineage*): de onde veio e o que sofreu. **Catálogo:** inventário pesquisável.

***Data mesh*:** propriedade **descentralizada** por domínio, dado como produto. ***Data fabric*:** camada integrada de acesso, com metadados ativos.

**Ciclo de vida:** planejar → coletar → armazenar → usar e compartilhar → arquivar → **descartar**.

## Setor público
- **Compartilhamento** entre órgãos federais (Decreto 10.046): **amplo**, **restrito**, **específico**. STF (ADI 6649) exige finalidade, necessidade e registro.
- **Dados abertos:** públicos, **legíveis por máquina**, licença livre. Escala 5 estrelas: 1 PDF; 3 CSV; 5 dados ligados.
- **Interoperabilidade:** ePING, padrões comuns.
- **LGPD e sigilo fiscal** limitam tudo acima.
+++
Dado × informação? :: Dado: fato bruto. Informação: dado com contexto e significado.
XML da nota fiscal é dado de que tipo? :: Semiestruturado.
O que são metadados? :: Dados sobre dados.
Acurácia × validade? :: Acurácia: corresponde à realidade. Validade: respeita formato e domínio.
Data owner × data steward? :: Owner responde e decide; steward cuida da definição e da qualidade.
O que está no centro da roda do DAMA-DMBOK? :: A governança de dados.
Linhagem de dados? :: Origem e transformações sofridas pelo dado.
Formato com 3 estrelas em dados abertos? :: Formato aberto e não proprietário, como CSV.
??? fgv 2
No cadastro de contribuintes, o campo "UF" de um registro está preenchido com "BA", mas a empresa transferiu sua sede para Sergipe há dois anos. Quanto à qualidade de dados, há problema de
= acurácia.
- validade.
- completude.
- unicidade.
- integridade referencial.
> "BA" é valor **válido** e está preenchido, mas não corresponde à **realidade** (também se discute atualidade).
??? fgv 2
Em uma estrutura de governança de dados, o responsável por zelar, no dia a dia, pelas definições, regras de negócio e qualidade dos dados de determinado domínio é o
= data steward.
- data custodian.
- engenheiro de dados.
- administrador de banco de dados.
- cientista de dados.
> O *custodian* é a guarda **técnica**; o *steward*, o curador do **significado**.
??? fgv 1
Arquivos XML de notas fiscais eletrônicas são classificados como dados
= semiestruturados.
- estruturados.
- não estruturados.
- mestres.
- anonimizados.
> Têm marcações que organizam o conteúdo, sem o esquema rígido de tabelas.

=== dad-banco
t: Bancos de dados: modelo relacional, normalização e NoSQL
m: 50
k: banco de dados relacional, SGBD, chave primária, chave estrangeira, modelo entidade-relacionamento, cardinalidade, normalização, primeira forma normal, terceira forma normal, transação, ACID, índice, NoSQL, MongoDB, teorema CAP, data warehouse
f: Editais RFB (Fluência em Dados) e SEFAZ-BA (Informática)
---
## Conceitos
**SGBD:** software que cria, acessa, protege (Oracle, PostgreSQL, MySQL, SQL Server). **Vantagens:** controle de redundância, integridade, concorrência, segurança, **independência de dados**.

**Três níveis (ANSI/SPARC):** **externo** (visões), **conceitual** (lógico), **interno** (físico).
**Modelagem:** **conceitual** (MER) → **lógica** (tabelas) → **física** (tipos, índices).

## Entidade-relacionamento
**Entidade** (retângulo), **atributo** (elipse), **relacionamento** (losango). Entidade **fraca** depende de outra. Atributo: simples, composto, **multivalorado**, **derivado** (idade).

| Cardinalidade | Vira |
|---|---|
| **1:1** | Chave em um dos lados |
| **1:N** | Chave **estrangeira no lado N** |
| **N:N** | **Tabela associativa**, com as duas chaves |

## Modelo relacional
**Relação** = tabela; **tupla** = linha; **atributo** = coluna; **domínio** = valores possíveis. Grau = nº de colunas; cardinalidade = nº de linhas.

| Chave | |
|---|---|
| **Superchave** | Qualquer conjunto que identifica |
| **Candidata** | Superchave **mínima** |
| **Primária** | Candidata escolhida; **única e não nula** |
| **Estrangeira** | Aponta para a primária de outra tabela; **pode** ser nula e repetir |
| **Substituta** (*surrogate*) | Artificial (ID) |

**Integridade:** de **entidade** (PK não nula), **referencial** (FK existe na origem), de **domínio**.

## Normalização: reduz redundância e anomalias
| Forma | Exige | Elimina |
|---|---|---|
| **1FN** | Valores **atômicos** | Multivalorados e grupos repetidos |
| **2FN** | 1FN + sem dependência **parcial** | Atributo que depende de **parte** da chave composta |
| **3FN** | 2FN + sem dependência **transitiva** | Não chave que depende de **não chave** |
| **FNBC** | Todo determinante é chave candidata | |

**Exemplo.** Itens(**nota, produto**, qtd, *descrição*, ...): descrição depende só de **produto** → viola a **2FN**. Notas(**nota**, cnpj, *razão social*): razão social depende de **cnpj** → viola a **3FN**.

**Desnormalizar:** redundância proposital para **leitura** rápida (*data warehouse*).

## Transações: ACID
**A**tomicidade (tudo ou nada), **C**onsistência, **I**solamento, **D**urabilidade. `COMMIT` confirma; `ROLLBACK` desfaz. Problemas: leitura **suja**, não repetível, fantasma; ***deadlock***.

**Índice** (árvore B): acelera **consulta**, atrasa **escrita**. **Visão** (*view*): consulta salva; **materializada**: guarda o resultado. ***Trigger*:** dispara em evento.

## NoSQL: escala horizontal e esquema flexível
| Tipo | Exemplo | Uso |
|---|---|---|
| **Chave-valor** | Redis, DynamoDB | Cache, sessão |
| **Documento** | **MongoDB** | JSON, catálogos |
| **Colunar** | Cassandra, HBase | Grandes volumes, escrita |
| **Grafo** | **Neo4j** | **Relações**: redes de empresas e sócios, fraude |

**Teorema CAP:** em partição de rede, escolha entre **consistência** e **disponibilidade**. **BASE** (basicamente disponível, estado flexível, consistência **eventual**) × ACID.

## OLTP × OLAP
| **OLTP** (transacional) | **OLAP** (analítico) |
|---|---|
| Muitas operações pequenas; normalizado; atual | Poucas consultas pesadas; histórico; desnormalizado |
+++
Chave primária: duas regras? :: Única e não nula.
Como se implementa N:N? :: Com tabela associativa que contém as duas chaves.
Dependência parcial viola qual forma normal? :: A segunda (2FN).
Dependência transitiva viola qual? :: A terceira (3FN).
ACID? :: Atomicidade, consistência, isolamento e durabilidade.
Banco indicado para analisar rede de sócios e empresas? :: Banco em grafo, como o Neo4j.
Índice acelera o quê e atrasa o quê? :: Acelera consultas; atrasa inserções e atualizações.
Teorema CAP: as três letras? :: Consistência, disponibilidade e tolerância a partição.
??? fgv 2
Considere a tabela NOTA(numero, cnpj_emitente, razao_social_emitente, valor), cuja chave primária é "numero". Sabe-se que o CNPJ determina a razão social. A tabela
= está na segunda forma normal, mas não na terceira.
- não está na primeira forma normal, por haver atributo multivalorado.
- está na terceira forma normal.
- não está na segunda forma normal, por haver dependência parcial.
- está na forma normal de Boyce-Codd.
> Chave **simples** não permite dependência parcial. numero → cnpj → razão social é **transitiva**.
??? ces 2
Em um banco de dados relacional, o relacionamento entre AUDITOR e PROCESSO em que um auditor pode atuar em vários processos e um processo pode ter vários auditores é implementado por meio de
= uma tabela associativa com as duas chaves estrangeiras.
- uma chave estrangeira na tabela AUDITOR.
- uma chave estrangeira na tabela PROCESSO.
- uma chave primária comum às duas tabelas.
- um atributo multivalorado na tabela PROCESSO.
> Cardinalidade **N:N**: cria-se uma terceira tabela, com uma linha para cada par auditor-processo. Chave estrangeira em uma das pontas só resolve **1:N**, pois guardaria um único auditor por processo.
??? fgv 2
Em uma transferência bancária, se ocorrer falha depois do débito e antes do crédito, o sistema deve desfazer a operação por completo. Essa garantia corresponde à propriedade de
= atomicidade.
- isolamento.
- durabilidade.
- redundância.
- disponibilidade.
> "Tudo ou nada." A **consistência** exige que a transação leve o banco de um estado válido a outro.

=== dad-sql
t: SQL na prática
m: 55
k: SQL, SELECT, WHERE, GROUP BY, HAVING, JOIN, LEFT JOIN, subconsulta, DDL, DML, DCL, função de agregação, ORDER BY, UNION, NULL, window function, view
f: Editais RFB (Fluência em Dados) e SEFAZ-BA (Informática)
---
## Sublinguagens
| Grupo | Comandos |
|---|---|
| **DDL** (estrutura) | `CREATE, ALTER, DROP, TRUNCATE` |
| **DML** (dados) | `INSERT, UPDATE, DELETE` (e `SELECT`, às vezes chamado **DQL**) |
| **DCL** (permissões) | `GRANT, REVOKE` |
| **TCL** (transações) | `COMMIT, ROLLBACK, SAVEPOINT` |

!! `DELETE` apaga **linhas** (com `WHERE`); `TRUNCATE` esvazia a tabela; `DROP` elimina a **estrutura**.

## Ordem de escrita × ordem de execução
```
SELECT uf, SUM(valor) AS total     -- 5
FROM nota                          -- 1
WHERE ano = 2026                   -- 2
GROUP BY uf                        -- 3
HAVING SUM(valor) > 1000           -- 4
ORDER BY total DESC                -- 6
LIMIT 10;                          -- 7
```
- **`WHERE`** filtra **linhas**, **antes** de agrupar. **`HAVING`** filtra **grupos**, **depois**.
- Coluna no `SELECT` sem agregação precisa estar no `GROUP BY`.

## Filtros
```
WHERE uf IN ('BA','SE')
  AND valor BETWEEN 100 AND 500    -- inclui os extremos
  AND nome LIKE 'A%'               -- começa com A; _ = um caractere
  AND data_baixa IS NULL           -- nunca "= NULL"
```
**NULL** é desconhecido: `NULL = NULL` não é verdadeiro. `COALESCE(x, 0)` troca nulo por 0.

## Agregações
`COUNT(*)` conta **todas** as linhas; `COUNT(col)` ignora **nulos**; `COUNT(DISTINCT col)`; `SUM, AVG, MAX, MIN` ignoram nulos.

**Cuidado:** valores 10, 20 e NULL → `AVG` = **15**, e não 10.

## Junções
| Junção | Traz |
|---|---|
| **`INNER JOIN`** | Só os que **casam** |
| **`LEFT JOIN`** | **Todos da esquerda** + os que casam (sem par: NULL) |
| **`RIGHT JOIN`** | Todos da direita |
| **`FULL OUTER JOIN`** | Todos dos dois lados |
| **`CROSS JOIN`** | Produto cartesiano (m × n) |

**Clássico: contribuintes que não entregaram declaração**
```
SELECT c.nome
FROM contribuinte c
LEFT JOIN declaracao d
       ON d.cpf = c.cpf AND d.ano = 2026
WHERE d.cpf IS NULL;
```
=> A condição do ano vai no **`ON`**. No `WHERE`, ela transformaria o `LEFT` em `INNER`.

## Subconsultas e conjuntos
```
SELECT nome FROM empresa
WHERE receita > (SELECT AVG(receita) FROM empresa);

SELECT c.nome FROM contribuinte c
WHERE NOT EXISTS (SELECT 1 FROM pagamento p WHERE p.cpf = c.cpf);
```
- **`UNION`** elimina duplicatas; **`UNION ALL`** mantém. `INTERSECT` (comum), `EXCEPT`/`MINUS` (diferença). Mesmo número de colunas e tipos compatíveis.
- `NOT IN` com **NULL** na lista não devolve nada: prefira `NOT EXISTS`.

## CASE e funções de janela
```
SELECT cnpj, mes, valor,
       SUM(valor) OVER (PARTITION BY cnpj ORDER BY mes) AS acumulado,
       RANK()     OVER (ORDER BY valor DESC)            AS posicao,
       CASE WHEN valor > 1e6 THEN 'grande' ELSE 'outro' END AS porte
FROM arrecadacao;
```
Janela **não** reduz linhas, ao contrário do `GROUP BY`. `RANK` pula posições em empate; `DENSE_RANK` não; `ROW_NUMBER` numera sem empate.

## Alterar dados
```
UPDATE processo SET situacao = 'ENCERRADO' WHERE id = 10;
DELETE FROM processo WHERE data < '2010-01-01';
```
**Sem `WHERE`**, atinge a tabela **inteira**.
+++
WHERE × HAVING? :: WHERE filtra linhas antes do agrupamento; HAVING filtra grupos depois.
Qual junção traz todos da tabela da esquerda? :: LEFT JOIN.
`COUNT(*)` × `COUNT(coluna)`? :: Todas as linhas × só as não nulas.
Como testar valor nulo? :: IS NULL ou IS NOT NULL.
DELETE, TRUNCATE e DROP? :: Apaga linhas; esvazia a tabela; elimina a tabela.
UNION × UNION ALL? :: UNION elimina duplicatas; UNION ALL mantém.
GRANT pertence a qual sublinguagem? :: DCL.
O que faz uma função de janela? :: Calcula sobre um conjunto de linhas sem reduzi-las.
??? fgv 2
Considere a tabela AUTO(id, uf, valor). Deseja-se listar as UFs cuja soma dos valores dos autos acima de R$ 1.000 seja superior a R$ 50.000. O comando correto é
= SELECT uf FROM auto WHERE valor > 1000 GROUP BY uf HAVING SUM(valor) > 50000;
- SELECT uf FROM auto WHERE SUM(valor) > 50000 GROUP BY uf HAVING valor > 1000;
- SELECT uf FROM auto GROUP BY uf WHERE valor > 1000 HAVING SUM(valor) > 50000;
- SELECT uf FROM auto HAVING SUM(valor) > 50000 AND valor > 1000;
- SELECT uf, SUM(valor) > 50000 FROM auto WHERE valor > 1000 ORDER BY uf;
> Filtro de **linha** no `WHERE`; filtro de **grupo** no `HAVING`. Função de agregação não pode estar no `WHERE`.
??? ces 2
A tabela PAGAMENTO tem, na coluna VALOR, os registros: 100, 200, NULL e 300. Os resultados de `COUNT(*)`, `COUNT(valor)` e `AVG(valor)` são, respectivamente,
= 4, 3 e 200.
- 4, 4 e 150.
- 3, 3 e 200.
- 4, 3 e 150.
- 3, 4 e 200.
> `AVG` ignora nulos: 600 ÷ 3 = **200**.
??? fgv 3
Considere as tabelas EMPRESA(cnpj, nome) e NOTA(numero, cnpj, valor). Para listar todas as empresas e o total de suas notas, incluindo as que não emitiram nenhuma, deve-se usar:
= SELECT e.nome, COALESCE(SUM(n.valor), 0) FROM empresa e LEFT JOIN nota n ON n.cnpj = e.cnpj GROUP BY e.cnpj, e.nome;
- SELECT e.nome, SUM(n.valor) FROM empresa e INNER JOIN nota n ON n.cnpj = e.cnpj GROUP BY e.cnpj, e.nome;
- SELECT e.nome, SUM(n.valor) FROM nota n LEFT JOIN empresa e ON n.cnpj = e.cnpj GROUP BY e.cnpj, e.nome;
- SELECT e.nome, SUM(n.valor) FROM empresa e, nota n GROUP BY e.cnpj, e.nome;
- SELECT e.nome, n.valor FROM empresa e LEFT JOIN nota n ON n.cnpj = e.cnpj WHERE n.valor > 0;
> `LEFT JOIN` a partir de EMPRESA preserva quem não tem nota; `COALESCE` mostra 0. Partindo de NOTA, o `LEFT JOIN` preservaria as **notas**, não as empresas.

=== dad-analise
t: Análise e visualização de dados, BI, big data e nuvem
m: 45
k: análise descritiva, análise preditiva, análise prescritiva, business intelligence, data warehouse, data lake, ETL, ELT, modelo estrela, OLAP, Power BI, Microsoft Fabric, dashboard, gráficos, big data, 5 Vs, Hadoop, Spark, computação em nuvem, IaaS, SaaS
f: Edital RFB (Fluência em Dados); Edital SEFAZ-BA (Informática)
---
## Quatro tipos de análise
| Tipo | Pergunta |
|---|---|
| **Descritiva** | O que aconteceu? |
| **Diagnóstica** | Por quê? |
| **Preditiva** | O que vai acontecer? |
| **Prescritiva** | O que devo fazer? |

## Arquitetura
**Fontes** → **ETL** (extrai, **transforma**, carrega) ou **ELT** (carrega e depois transforma, comum na nuvem) → **armazenamento** → análise.

| | ***Data warehouse*** | ***Data lake*** | ***Lakehouse*** |
|---|---|---|---|
| Dados | Estruturados, **tratados** | **Brutos**, qualquer formato | Os dois |
| Esquema | Na **escrita** | Na **leitura** | Tabelas abertas com ACID (Delta) |
| Risco | Rigidez | Virar **pântano** (*data swamp*) | |

**DW (Inmon):** orientado por **assunto**, **integrado**, **não volátil**, **variável no tempo**. ***Data mart*:** recorte por área. **Inmon:** *top-down*; **Kimball:** *bottom-up*, dimensional.

**Modelo dimensional:** **tabela fato** (medidas: valor, quantidade; chaves) + **dimensões** (tempo, produto, local). **Estrela:** dimensões desnormalizadas. **Floco de neve:** dimensões normalizadas.

**OLAP:** ***drill down*** (detalhar), ***roll up*** (resumir), ***slice*** (fatia: um valor), ***dice*** (subcubo), ***pivot*** (girar).

**Medalhão:** **bronze** (bruto) → **prata** (limpo) → **ouro** (pronto para o negócio).

## Microsoft Fabric e Power BI
**Fabric:** plataforma **SaaS** integrada sobre o **OneLake** (armazenamento único, formato Delta). Componentes: **Data Factory** (integração), **Engenharia de Dados** (Spark, *lakehouse*), **Warehouse** (SQL), **Ciência de Dados**, **Tempo Real**, **Power BI**.

**Power BI:** **Power Query** (linguagem **M**) trata dados; **DAX** cria **medidas** (calculadas na consulta) e **colunas calculadas** (gravadas na carga). Modos: **importação**, **DirectQuery**, **Direct Lake**. Segurança por linha (**RLS**).

## Qual gráfico?
| Objetivo | Use |
|---|---|
| **Comparar** categorias | **Barras** (eixo no **zero**) |
| **Evolução** no tempo | **Linhas** |
| **Parte do todo** (poucas) | Barras empilhadas; setores, até 4 ou 5 fatias |
| **Distribuição** | **Histograma**, *boxplot* |
| **Relação** entre duas variáveis | **Dispersão** |
| Duas dimensões + intensidade | **Mapa de calor** |
| Geográfico | Mapa coroplético (use **taxas**, e não totais) |

**Boas práticas:** título que diz a conclusão; pouca tinta sem dado (**Tufte**); cor com função; nada de 3D. **Enganos:** eixo truncado, escala dupla, período escolhido a dedo.
***Dashboard*:** visão rápida para monitorar. ***Storytelling*:** contexto, conflito, recomendação.

### Bibliotecas de visualização (edital, item 3)
| Linguagem | Biblioteca | Marca |
|---|---|---|
| **Python** | ***Matplotlib*** | A base: controle fino de cada elemento (*figure*, *axes*); estática |
| | ***seaborn*** | Sobre o Matplotlib, gráficos **estatísticos** com pouco código (distribuições, correlação, `hue` por categoria) |
| | ***Plotly*** | **Interativo** (zoom, *hover*); também em R e JavaScript |
| **R** | ***ggplot2*** | **Gramática dos gráficos**: dados + estética (`aes`) + camadas geométricas (`geom_*`), somadas com `+` |
| | ***Shiny*** | Painéis **web interativos** feitos em R |
| **JavaScript** | ***D3.js*** | Liga **dados ao DOM** (SVG, HTML) da página; máximo controle, mais código |
| | ***Chart.js*** | Gráficos prontos em *canvas*, simples de usar |

**Exemplo em Python:**
```
import seaborn as sns
sns.histplot(data=df, x="valor_declarado", hue="regime")
```
Histograma da variável, com uma cor por regime de tributação. Em R, o equivalente: `ggplot(df, aes(x = valor_declarado, fill = regime)) + geom_histogram()`.

!! A banca troca papéis: o **ggplot2** é de **R** (não de Python); o **D3** manipula o **DOM** no navegador; o **seaborn** depende do **Matplotlib**. No Fabric, a visualização "oficial" é o **Power BI**, mas os *notebooks* aceitam as bibliotecas de Python.

## Big data
**5 Vs:** **volume, velocidade, variedade**, veracidade, valor.
- **Hadoop:** **HDFS** (armazena em blocos replicados) + **MapReduce** (processa em disco) + YARN. **Spark:** em **memória**, mais rápido; *DataFrames*, SQL, *streaming*, MLlib.
- ***Batch*** (lotes) × ***streaming*** (contínuo: **Kafka**).

## Nuvem
**Cinco características (NIST):** autosserviço sob demanda, acesso amplo, *pool* de recursos, **elasticidade**, serviço **medido**.

| Modelo | Você cuida de | Exemplo |
|---|---|---|
| **IaaS** | Sistema operacional para cima | Máquina virtual |
| **PaaS** | Só aplicação e dados | Banco gerenciado |
| **SaaS** | Só configurar e usar | E-mail, Fabric |

**Implantação:** pública, privada, **híbrida**, comunitária. **Escalar:** vertical (máquina maior) × **horizontal** (mais máquinas). ***Serverless*:** paga pela execução.
+++
Quatro tipos de análise? :: Descritiva, diagnóstica, preditiva e prescritiva.
Data warehouse × data lake? :: DW: estruturado, tratado, esquema na escrita. Lake: bruto, qualquer formato, esquema na leitura.
Tabela fato × dimensão? :: Fato: medidas. Dimensão: contexto (tempo, local, produto).
Drill down? :: Aumentar o nível de detalhe.
5 Vs do big data? :: Volume, velocidade, variedade, veracidade e valor.
Armazenamento único do Microsoft Fabric? :: OneLake.
ggplot2 é de qual linguagem e qual a ideia? :: R; gramática dos gráficos, em camadas somadas com +.
D3.js faz o quê? :: Liga dados ao DOM da página (SVG e HTML), em JavaScript.
seaborn depende de qual biblioteca? :: Matplotlib.
DAX e M servem para quê? :: DAX: medidas e cálculos no modelo. M: transformação no Power Query.
Banco gerenciado é IaaS, PaaS ou SaaS? :: PaaS.
??? fgv 2
Um analista deseja mostrar a relação entre o faturamento declarado e o consumo de energia elétrica de 3.000 empresas, a fim de identificar casos atípicos. A visualização mais adequada é o gráfico de
= dispersão.
- setores.
- linhas.
- barras empilhadas.
- área.
> Duas variáveis **quantitativas**, muitos pontos, busca de *outliers*.
??? fgv 2
Em um data warehouse, o usuário analisa a arrecadação anual por Estado e, em seguida, passa a visualizá-la por município. Essa operação OLAP é denominada
= drill down.
- roll up.
- slice.
- pivot.
- dice.
> De Estado para município: **desce** na hierarquia, com mais detalhe. O caminho inverso é ***roll up***. ***Slice*** fixa um valor de uma dimensão; ***dice***, de várias; ***pivot*** gira os eixos.
??? fgv 2
Sobre arquiteturas de dados, é correto afirmar que, em um data lake,
= os dados ficam em formato bruto, com esquema aplicado na leitura.
- só se armazenam dados estruturados, previamente transformados.
- os dados são normalizados até a terceira forma normal.
- o esquema é definido antes da carga dos dados.
- não se admite o armazenamento de imagens e textos.
> *Schema-on-read*. Sem governança e metadados, o *lake* vira *swamp*.
??? fgv 2
Uma equipe quer criar, em R, um gráfico declarado em camadas, com o mapeamento das variáveis feito por uma função de estética e as formas geométricas acrescentadas com o operador "+". A biblioteca adequada é
= ggplot2.
- Matplotlib.
- D3.js.
- seaborn.
- Chart.js.
> A gramática dos gráficos do **ggplot2**: `ggplot(dados, aes(...)) + geom_...()`. Matplotlib e seaborn são de Python; D3.js e Chart.js, de JavaScript.
??? fgv 2
Sobre bibliotecas de visualização de dados, assinale a afirmativa correta.
= O D3.js associa dados a elementos do DOM para criar gráficos no navegador.
- O ggplot2 é a biblioteca gráfica padrão da linguagem Python.
- O seaborn substitui o Matplotlib e não depende dele para funcionar.
- O Plotly só produz gráficos estáticos, para impressão.
- O Chart.js é uma biblioteca do R para painéis interativos.
> D3 = *Data-Driven Documents*. O ggplot2 é de R; o seaborn é construído sobre o Matplotlib; o Plotly é interativo; painel interativo em R é o Shiny.

=== dad-python
t: Python, R e controle de versão
m: 40
k: Python, pandas, DataFrame, lista, dicionário, função, laço, numpy, R, dplyr, ggplot2, Jupyter, Git, commit, branch, merge, expressão regular, algoritmo
f: Edital RFB (Fluência em Dados)
---
A prova pede para **ler** código curto e dizer o que ele faz.

## Python essencial
```
aliquotas = [0.65, 3.0, 1.65]      # lista: ordenada, mutável
cfop      = (5102, 6102)           # tupla: imutável
ufs       = {"BA", "SE"}           # conjunto: sem repetição
empresa   = {"cnpj": "00", "uf": "BA"}  # dicionário: chave → valor

aliquotas[0]      # 0.65  (índice começa em 0)
aliquotas[-1]     # 1.65  (último)
aliquotas[0:2]    # [0.65, 3.0]  (o fim não entra)
empresa["uf"]     # 'BA'
```
**Indentação** define blocos. Tipos: `int, float, str, bool`. `//` divisão inteira; `%` resto; `**` potência; `==` compara; `=` atribui.

```
def iss(valor, aliq=0.05):
    if valor <= 0:
        return 0
    return valor * aliq

total = 0
for v in [100, 200, -50]:
    total += iss(v)
print(total)       # 15.0
```
**Compreensão de lista:** `[x * 2 for x in dados if x > 10]`.

## pandas: tabelas
```
import pandas as pd
df = pd.read_csv("notas.csv")

df.head()                       # 5 primeiras linhas
df.info(); df.describe()        # tipos e nulos; estatísticas
df[df["valor"] > 1000]          # filtro
df.loc[0:5, ["uf", "valor"]]    # por rótulo (inclui o 5)
df.iloc[0:5]                    # por posição (exclui o 5)
df.groupby("uf")["valor"].sum() # GROUP BY
df.merge(emp, on="cnpj", how="left")  # LEFT JOIN
df.isna().sum()                 # nulos por coluna
df["valor"].fillna(0); df.dropna(); df.drop_duplicates()
df.sort_values("valor", ascending=False)
df.pivot_table(index="uf", columns="ano", values="valor", aggfunc="sum")
```
**Outras bibliotecas:** **NumPy** (vetores), **Matplotlib/Seaborn** (gráficos), **scikit-learn** (aprendizado de máquina), **PySpark**. ***Jupyter notebook*:** código, texto e resultado juntos.

| SQL | pandas | R (dplyr) |
|---|---|---|
| `WHERE` | `df[cond]` | `filter()` |
| `SELECT` | `df[[cols]]` | `select()` |
| `GROUP BY` + agregação | `groupby().agg()` | `group_by() \|> summarise()` |
| `ORDER BY` | `sort_values()` | `arrange()` |
| Coluna nova | `df["x"] = ...` | `mutate()` |

## R em um minuto
Atribuição `<-`; índice começa em **1**; vetor `c(1, 2, 3)`; `mean(x, na.rm = TRUE)`; *pipe* `|>` ou `%>%`; **ggplot2** para gráficos; `data.frame` e `tibble`. `lm(y ~ x)`: regressão.

## Git: controle de versão **distribuído**
| Comando | Faz |
|---|---|
| `git clone` | Copia o repositório |
| `git add` | Prepara (*staging*) |
| `git commit` | Registra no histórico **local** |
| `git push` / `git pull` | Envia / traz e mescla do **remoto** |
| `git branch`, `git switch` | Cria / muda de ramo |
| `git merge` | Junta ramos (pode haver **conflito**) |
| `git revert` | Desfaz com **novo** commit |

***Pull request*:** pedido de revisão antes do *merge*. **Git** (ferramenta) ≠ **GitHub/GitLab** (serviços). Versionar também **dados e modelos** garante **reprodutibilidade**.

## Expressões regulares
`\d` dígito; `+` um ou mais; `*` zero ou mais; `{n}` exatos; `^` início; `$` fim; `[A-Z]`. CNPJ com pontuação: `^\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}$`. (Desde julho de 2026, o CNPJ pode ter **letras**: validações só numéricas falham.)
+++
Índice do primeiro elemento em Python e em R? :: 0 em Python; 1 em R.
Lista × tupla? :: Lista é mutável; tupla, imutável.
aliquotas[0:2] devolve quantos itens? :: Dois: posições 0 e 1.
Equivalente do GROUP BY no pandas? :: groupby().
df.merge(..., how="left") equivale a quê? :: LEFT JOIN.
git commit × git push? :: Commit registra no repositório local; push envia ao remoto.
df.dropna() faz o quê? :: Remove linhas com valores ausentes.
Função do dplyr para filtrar linhas? :: filter().
??? fgv 2
Considere o código em Python:
```
valores = [10, 20, 30, 40]
r = [v * 2 for v in valores if v > 15]
print(sum(r[1:]))
```
O valor exibido é
= 140.
- 180.
- 100.
- 120.
- 90.
> r = [40, 60, 80]. r[1:] = [60, 80]. Soma = **140**.
??? fgv 2
Em um DataFrame df com as colunas "uf" e "valor", a expressão df.groupby("uf")["valor"].mean() retorna
= a média dos valores para cada UF.
- a média geral da coluna "valor".
- a quantidade de registros por UF.
- as UFs com valor acima da média.
- os registros ordenados pela média.
> Equivale a `SELECT uf, AVG(valor) FROM t GROUP BY uf`.
??? fgv 2
Após alterar um script em seu computador, um analista deseja registrar a mudança no histórico local e, depois, disponibilizá-la no repositório remoto. A sequência correta de comandos Git é
= git add, git commit e git push.
- git commit, git add e git pull.
- git push, git commit e git add.
- git clone, git merge e git push.
- git pull, git add e git branch.
> *Add* (prepara) → *commit* (registra) → *push* (envia).

=== dad-ia
t: Ciência de dados e aprendizado de máquina
m: 55
k: ciência de dados, machine learning, aprendizado supervisionado, aprendizado não supervisionado, classificação, regressão, clusterização, k-means, árvore de decisão, random forest, rede neural, overfitting, matriz de confusão, precisão, recall, validação cruzada, mineração de dados, CRISP-DM
f: Editais RFB (Fluência em Dados) e SEFAZ-BA (Informática)
---
## Processo: CRISP-DM
Entender o **negócio** → entender os **dados** → **preparar** (a parte mais longa) → **modelar** → **avaliar** → **implantar**. É **cíclico**. **KDD:** seleção, pré-processamento, transformação, **mineração**, interpretação.

## Tipos de aprendizado
| Tipo | Há rótulo? | Tarefa | Algoritmos |
|---|---|---|---|
| **Supervisionado** | **Sim** | **Classificação** (categoria): fraude ou não | Árvore, *random forest*, SVM, KNN, **regressão logística**, *naive Bayes* |
| | | **Regressão** (número): prever arrecadação | Regressão linear, árvores |
| **Não supervisionado** | **Não** | **Agrupamento** | ***K-means***, hierárquico, DBSCAN |
| | | **Associação** | **Apriori** (cesta de compras) |
| | | **Redução de dimensão** | **PCA** |
| | | **Anomalias** | *Isolation forest* |
| **Por reforço** | Recompensa | Agente aprende por tentativa | Q-learning |
| **Semissupervisionado** | Poucos rótulos | | |

=> **Classificação × agrupamento:** na classificação as classes são **conhecidas**; no agrupamento, o algoritmo **descobre** grupos.

**Regras de associação:** **suporte** (frequência conjunta), **confiança** (P(B\|A)), **lift** (> 1: associação positiva).

## Algoritmos em uma linha
- **KNN:** copia a classe dos **k vizinhos** mais próximos. ***K-means*:** k **centroides**, grupos por distância; k é escolhido antes (cotovelo).
- **Árvore de decisão:** perguntas sucessivas (**entropia**, Gini); **explicável**; tende ao *overfitting*. ***Random forest*:** muitas árvores com amostras e variáveis sorteadas (***bagging***). ***Gradient boosting*** (XGBoost): árvores em **sequência**, corrigindo erros.
- **SVM:** maximiza a **margem**. ***Naive Bayes*:** supõe independência; bom em texto.
- **Redes neurais:** camadas, pesos, **ativação**, *backpropagation*. ***Deep learning*:** muitas camadas. **CNN** (imagens), **RNN/LSTM** (sequências), ***Transformer*** (texto).

## Treino e validação
Separar **treino / validação / teste**. ***K-fold*:** reveza a parte de validação.

| ***Overfitting*** | ***Underfitting*** |
|---|---|
| Decora o treino: bom no treino, **ruim no teste** | Simples demais: ruim **nos dois** |
| Alta **variância** | Alto **viés** |
| Mais dados, **regularização**, simplificar, *dropout* | Modelo mais complexo, mais variáveis |

**Vazamento de dados** (*leakage*): informação do futuro ou do teste entra no treino; resultado bom demais para ser verdade.

## Métricas de classificação
| | Previsto: fraude | Previsto: regular |
|---|---|---|
| **Real: fraude** | VP | **FN** |
| **Real: regular** | **FP** | VN |

$$ Acurácia = (VP + VN) ÷ total
$$ Precisão = VP ÷ (VP + FP)  — dos apontados, quantos eram fraude?
$$ Revocação (recall, sensibilidade) = VP ÷ (VP + FN)  — das fraudes, quantas achei?
$$ F1 = 2 × P × R ÷ (P + R)

!! **Classes desbalanceadas:** se 1% das declarações tem fraude, um modelo que diz "tudo regular" tem **99% de acurácia** e zero utilidade. Use precisão, *recall*, F1, **AUC**.

=> Baixar o limiar: ***recall* sobe, precisão cai** (mais fiscalizações inúteis). Equipe pequena → privilegie **precisão**. Não deixar escapar nada → ***recall***.

**Exemplo.** 1.000 declarações, 50 com fraude. O modelo aponta 80, das quais 40 são fraude. Precisão = 40/80 = **50%**; *recall* = 40/50 = **80%**; acurácia = (40 + 910)/1.000 = **95%**.

**Regressão:** **MAE** (erro absoluto médio), **RMSE** (pune erros grandes), **R²**.

**Preparação:** normalizar, codificar categorias (*one-hot*), tratar ausentes e *outliers*, criar variáveis (*feature engineering*), balancear (SMOTE).

**MLOps:** versionar, implantar, **monitorar** — ***drift***: os dados mudam e o modelo envelhece.
+++
Supervisionado × não supervisionado? :: Com rótulos × sem rótulos.
K-means é de qual tipo? :: Agrupamento, não supervisionado.
Precisão × recall? :: Precisão: dos apontados, quantos são positivos. Recall: dos positivos, quantos foram encontrados.
Bom no treino, ruim no teste: o que é? :: Overfitting.
Por que a acurácia engana com classes desbalanceadas? :: Porque prever sempre a classe majoritária já dá acurácia alta.
Primeira fase do CRISP-DM? :: Entendimento do negócio.
Random forest usa qual técnica de combinação? :: Bagging: várias árvores treinadas em amostras diferentes.
O que é data drift? :: Mudança na distribuição dos dados ao longo do tempo, que degrada o modelo.
??? fgv 2
Um modelo para detectar fraudes foi testado com 2.000 declarações, das quais 100 eram fraudulentas. Ele apontou 150 declarações como fraude, e 60 delas eram, de fato, fraudulentas. A precisão e a revocação (recall) do modelo são, respectivamente,
= 40% e 60%.
- 60% e 40%.
- 60% e 75%.
- 40% e 75%.
- 93,5% e 60%.
> Precisão = 60/150 = **0,40**. *Recall* = 60/100 = **0,60**.
??? fgv 2
Uma secretaria deseja identificar grupos de empresas com comportamento de faturamento semelhante, sem classes previamente definidas. A técnica adequada é
= agrupamento, como o *k-means*.
- classificação, como a árvore de decisão.
- regressão linear múltipla.
- classificação, como a regressão logística.
- aprendizado por reforço.
> Não há **rótulo** a aprender: é aprendizado **não supervisionado**, e o algoritmo forma os grupos pela proximidade. Classificação e regressão exigem exemplos com a resposta conhecida.
??? fgv 2
Ao avaliar um modelo, um analista observou acurácia de 99% nos dados de treinamento e de 62% nos dados de teste. Para melhorar a generalização, é adequado
= aplicar regularização ou reduzir a complexidade do modelo.
- aumentar o número de camadas e parâmetros do modelo.
- treinar também com os dados de teste.
- eliminar a etapa de validação cruzada.
- manter o modelo, pois o erro de treinamento é baixo.
> *Overfitting*. Incluir os dados de teste no treino mascara o problema (vazamento).

=== dad-ia-gen
t: IA generativa, linguagem natural e uso ético na Receita
m: 40
k: inteligência artificial generativa, LLM, token, prompt, engenharia de prompt, RAG, alucinação, embeddings, fine-tuning, processamento de linguagem natural, viés algorítmico, ética em IA, supervisão humana, Portaria RFB 647, injeção de prompt, agentes
f: Edital RFB (Fluência em Dados); Portaria RFB 647/2026; LGPD, art. 20
---
## Como funciona um LLM
Modelo de linguagem de grande porte, baseado em ***Transformer*** (mecanismo de **atenção**). Treinado para **prever o próximo *token*** (pedaço de palavra).

| Termo | O que é |
|---|---|
| ***Token*** | Unidade de texto; custo e limite são medidos nela |
| **Janela de contexto** | Quanto o modelo "enxerga" por vez |
| **Temperatura** | **Baixa:** respostas previsíveis. **Alta:** variadas |
| ***Embedding*** | Vetor que representa o **significado**; textos parecidos ficam próximos |
| ***Fine-tuning*** | Ajuste com dados específicos (muda os **pesos**) |
| **RAG** | Busca documentos **confiáveis** e os coloca no contexto; **não** muda os pesos |
| **Multimodal** | Texto, imagem, áudio |
| **Agente** | Modelo que planeja e **usa ferramentas** |

**Alucinação:** resposta **plausível e falsa** (lei, acórdão inexistente). O modelo não "sabe" que errou. Mitigar: **RAG** com citação da fonte, pedir que admita não saber, **conferência humana**.

=> Precisa de informação **atual** ou interna? **RAG**. Precisa de **estilo** ou formato específico? *Fine-tuning*.

## *Prompt*: boas práticas
**Papel + contexto + tarefa + formato + restrições.** Técnicas: ***zero-shot*** (sem exemplo), ***few-shot*** (com exemplos), **cadeia de raciocínio** (passo a passo), delimitadores.

## Linguagem natural (PLN)
Etapas clássicas: **tokenização** → remover *stopwords* → ***stemming*** (corta o radical) ou **lematização** (forma de dicionário) → representação (***bag of words*, TF-IDF**, *embeddings*).
**Tarefas:** classificação de texto, **análise de sentimento**, reconhecimento de **entidades** (NER), sumarização, tradução.

## Riscos
| Risco | Exemplo | Resposta |
|---|---|---|
| **Viés** | Seleção que prejudica grupo ou região | Auditar dados e resultados |
| **Opacidade** | "Caixa-preta" | **Explicabilidade** (SHAP, LIME) |
| **Vazamento** | Colar dado **sigiloso** em ferramenta pública | Só ambiente autorizado |
| **Injeção de *prompt*** | Documento com instrução escondida para o modelo | Separar dados de instruções; limitar permissões |
| **Envenenamento** | Dados de treino adulterados | Controle de origem |
| ***Deepfake*** | Voz e imagem falsas | Verificação por outro canal |
| **Automação acrítica** | Aceitar a sugestão sem conferir | **Supervisão humana** |

## Na Receita: Portaria RFB 647/2026
Política de IA do órgão. O que cai:
- **Supervisão humana** obrigatória: a decisão é **exclusiva do agente público**. **Vedada** a decisão totalmente **autônoma**.
- **Sigilo fiscal** e proteção de dados: dados da Receita **não podem treinar** modelos de terceiros.
- **Transparência** sobre o uso, **rastreabilidade**, prevenção de **vieses** e discriminação.
- **Curadores** responsáveis por acompanhar cada solução.

**LGPD, art. 20:** direito a pedir **revisão** de decisão tomada **unicamente** com tratamento automatizado, inclusive perfil. O controlador informa **critérios**, ressalvado segredo.

**Princípios gerais (OCDE, propostas brasileiras):** centralidade da pessoa humana, não discriminação, segurança, **prestação de contas**, classificação por **nível de risco**.

=> Frase-guia: a IA **apoia**; o auditor **decide, motiva e responde**.
+++
O que é alucinação em LLM? :: Resposta plausível, mas falsa.
RAG × fine-tuning? :: RAG traz documentos para o contexto, sem mudar o modelo. Fine-tuning ajusta os pesos com dados próprios.
Temperatura baixa gera o quê? :: Respostas mais previsíveis e estáveis.
Stemming × lematização? :: Stemming corta o radical; lematização devolve a forma de dicionário.
Injeção de prompt? :: Instrução maliciosa escondida nos dados lidos pelo modelo.
Na Portaria RFB 647/2026, quem decide? :: O agente público; é vedada a decisão autônoma da IA.
Dados da Receita podem treinar IA de terceiros? :: Não.
Direito do titular no art. 20 da LGPD? :: Revisão de decisões tomadas unicamente por tratamento automatizado.
??? fgv 2
Um servidor da Receita Federal usou ferramenta pública de IA generativa para resumir um dossiê com dados de contribuintes. A conduta é inadequada, principalmente, porque
= expõe informações protegidas por sigilo fiscal a ambiente não autorizado.
- a IA generativa não é capaz de resumir textos longos.
- a elaboração de resumos é atividade exclusiva do contribuinte.
- a LGPD proíbe qualquer uso de inteligência artificial no setor público.
- o uso de IA depende de autorização judicial.
> CTN, art. 198, LGPD e a política de IA do órgão. O problema não é a IA, e sim o **ambiente** e o **dado**.
??? fgv 2
Um órgão quer que seu assistente virtual responda a dúvidas com base em normas atualizadas diariamente, citando a fonte e reduzindo respostas inventadas. A abordagem mais indicada é
= a geração aumentada por recuperação (RAG), com busca em base oficial de normas.
- o aumento da temperatura do modelo.
- o treinamento de um novo modelo, do zero, a cada alteração normativa.
- a remoção das stopwords das perguntas dos usuários.
- o uso exclusivo de prompts sem exemplos.
> RAG atualiza a **base**, sem retreinar, e permite **citar** o documento.
??? fgv 2
Um sistema de IA sugeriu a autuação de uma empresa. Segundo os princípios de uso ético da inteligência artificial e a política da Receita Federal, o auditor-fiscal deve
= analisar criticamente a sugestão e decidir com motivação própria.
- lavrar o auto, pois a decisão do sistema é vinculante.
- encaminhar a sugestão ao contribuinte como auto de infração.
- descartar a sugestão, pois é vedado o uso de IA em fiscalização.
- solicitar que o próprio sistema redija e assine a autuação.
> O lançamento é ato **privativo** da autoridade (CTN, art. 142).

=== dad-seguranca
t: Segurança da informação, criptografia e engenharia social
m: 50
k: confidencialidade, integridade, disponibilidade, criptografia simétrica, criptografia assimétrica, hash, assinatura digital, certificado digital, ICP-Brasil, malware, ransomware, phishing, engenharia social, firewall, backup, autenticação, VPN, ISO 27001
f: Editais RFB e SEFAZ-BA; ISO/IEC 27001 e 27002; Lei 14.063/2020
---
## Pilares (CIDA + N)
| Propriedade | Garante que | Mecanismo |
|---|---|---|
| **Confidencialidade** | Só autorizados **leem** | **Criptografia**, controle de acesso |
| **Integridade** | Não foi **alterado** | ***Hash***, assinatura |
| **Disponibilidade** | Está **acessível** | *Backup*, redundância |
| **Autenticidade** | Veio de quem diz | Assinatura, certificado |
| **Não repúdio** | Autor **não pode negar** | **Assinatura digital** |

**Ameaça** explora **vulnerabilidade** e gera **risco** (probabilidade × impacto).

## Criptografia
| | **Simétrica** | **Assimétrica** |
|---|---|---|
| Chaves | **Uma**, compartilhada | **Par**: pública e privada |
| Velocidade | Rápida | Lenta |
| Problema | Distribuir a chave | Custo computacional |
| Exemplos | **AES**, 3DES, Blowfish | **RSA**, ECC, Diffie-Hellman |

=> **Para sigilo:** cifra com a **pública do destinatário**; só a privada **dele** abre.
=> **Para assinar:** usa a **privada do remetente**; todos conferem com a pública **dele**.

***Hash*** (SHA-256; MD5 e SHA-1 estão quebrados): resumo de tamanho **fixo**, **unidirecional**. Mudou um bit, muda tudo. **Não** é criptografia reversível.

**Assinatura digital** = *hash* do documento cifrado com a chave **privada** do autor → integridade + autenticidade + **não repúdio**. **Não** dá sigilo.

**HTTPS/TLS:** assimétrica para **trocar a chave**, simétrica para os **dados**.

**ICP-Brasil:** **AC-Raiz** (ITI) → **AC** (emite) → **AR** (confere identidade). Certificado liga a chave pública a uma pessoa. **A1** (arquivo, 1 ano); **A3** (cartão, *token* ou nuvem, até 5 anos). **Assinaturas (Lei 14.063):** simples, **avançada** (gov.br), **qualificada** (ICP-Brasil).

## *Malware*
| Tipo | Marca |
|---|---|
| **Vírus** | Precisa de **hospedeiro** e execução |
| ***Worm*** | Propaga-se **sozinho** pela rede |
| **Cavalo de Troia** | Parece legítimo |
| ***Ransomware*** | **Sequestra** (cifra) e cobra resgate |
| ***Spyware* / *keylogger*** | Espiona / grava teclas |
| ***Rootkit*** | Esconde-se no sistema |
| ***Bot*** | Controlado à distância; *botnet* → **DDoS** |
| ***Backdoor*** | Porta para retorno |

## Engenharia social: o alvo é a pessoa
| Golpe | Como |
|---|---|
| ***Phishing*** | Mensagem falsa em massa |
| ***Spear phishing*** | **Dirigido** a alguém; ***whaling***: a executivos |
| ***Smishing / vishing*** | Por SMS / por **voz** |
| ***Pharming*** | Adultera o **DNS**: endereço certo, site falso |
| ***Pretexting*** | História inventada |
| ***Baiting*** | Isca (pen drive) |
| ***Tailgating*** | Entra junto com quem tem acesso |

Gatilhos: **urgência, autoridade, medo, curiosidade**. Defesa: confirmar por **outro canal**.

## Defesas
- **Autenticação multifator:** algo que **sabe**, **tem**, **é**. Duas senhas **não** são dois fatores.
- **Controle de acesso:** **menor privilégio**; **RBAC** (papel); segregação. ***Zero trust*:** nunca confie, sempre verifique.
- ***Firewall*** (filtra tráfego), **WAF** (aplicação web), **IDS** (detecta) × **IPS** (**bloqueia**), **DMZ**, **VPN** (túnel cifrado), antivírus/EDR.
- ***Backup*:** **completo**; **incremental** (desde o **último *backup***: grava rápido, restaura devagar); **diferencial** (desde o último **completo**). Regra **3-2-1**: 3 cópias, 2 mídias, 1 fora. Testar a restauração.
- **Ataques comuns:** SQL *injection*, XSS, força bruta, *man-in-the-middle*, DDoS.

**Normas:** **ISO 27001** (requisitos do **SGSI**, certificável), **27002** (controles), **27005** (riscos). Continuidade: **RTO** (tempo para voltar) e **RPO** (quanto de dado se pode perder).
+++
Para enviar mensagem sigilosa com criptografia assimétrica, usa-se qual chave? :: A pública do destinatário.
Para assinar digitalmente, qual chave? :: A privada do remetente.
Assinatura digital garante sigilo? :: Não. Garante integridade, autenticidade e não repúdio.
Vírus × worm? :: Vírus precisa de hospedeiro; worm se propaga sozinho.
Backup incremental × diferencial? :: Incremental: desde o último backup. Diferencial: desde o último completo.
Pharming? :: Redirecionamento para site falso por adulteração do DNS.
IDS × IPS? :: IDS detecta e alerta; IPS bloqueia.
RTO × RPO? :: Tempo para restabelecer × perda de dados tolerada.
??? ces 2
Ana quer enviar a Bruno um documento de forma que só ele possa lê-lo e que fique comprovada a autoria. Usando criptografia assimétrica, Ana deverá
= assinar com sua chave privada e cifrar com a chave pública de Bruno.
- assinar com a chave pública de Bruno e cifrar com sua chave privada.
- assinar com a chave privada de Bruno e cifrar com a chave pública dele.
- cifrar com sua chave pública e assinar com a chave pública de Bruno.
- assinar e cifrar com sua chave privada.
> Sigilo: pública do **destinatário**. Autoria: privada do **remetente**.
??? fgv 2
Um servidor recebeu ligação de pessoa que se identificou como técnico do suporte e, alegando urgência, pediu sua senha para evitar o bloqueio do sistema. Trata-se de ataque de engenharia social conhecido como
= vishing.
- ransomware.
- pharming.
- SQL injection.
- worm.
> *Voice phishing*. Suporte legítimo **nunca** pede senha.
??? ces 2
Uma empresa faz backup completo aos domingos e incremental nos demais dias. Após falha na quarta-feira, antes do backup desse dia, a restauração exigirá
= o completo de domingo e os incrementais de segunda e terça.
- apenas o backup completo de domingo.
- o backup completo de domingo e o incremental de terça.
- apenas os incrementais de segunda e de terça.
- apenas o incremental de terça.
> Se fosse **diferencial**, bastariam o de domingo e o de **terça**.

=== dad-ti
t: Informática para a SEFAZ-BA: redes, sistemas, gestão de TI, UML e lógica
m: 50
k: redes de computadores, TCP/IP, DNS, protocolos, sistema operacional, ITIL, COBIT, UML, casos de uso, diagrama de classes, engenharia de software, requisitos, algoritmo, pseudocódigo, estrutura de repetição, planilha, internet, intranet
f: Edital SEFAZ-BA 2019 (Noções de Informática)
---
## Redes
**Alcance:** PAN < **LAN** < MAN < **WAN**. **Topologias:** estrela, barramento, anel, malha.
**Equipamentos:** **switch** (camada 2; encaminha na LAN pelo **MAC**), **roteador** (camada 3; liga **redes** pelo **IP**), *access point*, *hub* (repete para todos).

| Camada OSI | TCP/IP | Protocolos |
|---|---|---|
| 7 Aplicação, 6 Apresentação, 5 Sessão | **Aplicação** | HTTP, DNS, SMTP, FTP |
| 4 Transporte | **Transporte** | **TCP** (confiável), **UDP** (rápido) |
| 3 Rede | **Internet** | **IP**, ICMP |
| 2 Enlace, 1 Física | **Acesso à rede** | Ethernet, Wi-Fi |

| Protocolo | Função | Porta |
|---|---|---|
| **HTTP / HTTPS** | Web / web segura | 80 / 443 |
| **DNS** | **Nome → IP** | 53 |
| **DHCP** | **Distribui** IPs | 67-68 |
| **SMTP** | **Envia** e-mail | 25, 587 |
| **POP3 / IMAP** | Recebe: baixa / mantém **no servidor** | 110 / 143 |
| **FTP / SSH** | Arquivos / acesso remoto seguro | 21 / 22 |

**IPv4:** 32 bits. **IPv6:** 128 bits. **Intranet:** rede interna com tecnologia da internet. **Extranet:** aberta a parceiros.

## Sistemas e arquitetura
**CPU** (ULA, unidade de controle, registradores); **RAM** volátil; **cache** mais rápida; SSD/HD permanentes. **SO** gerencia processos, memória, arquivos, dispositivos.
**Arquiteturas:** cliente-servidor, **três camadas** (apresentação, negócio, dados), **microsserviços**, **API REST**. **Virtualização** × **contêineres** (Docker compartilha o **núcleo** do sistema).

## Engenharia de software
**Requisitos funcionais** (o que faz) × **não funcionais** (como: desempenho, segurança).
**Modelos:** **cascata** (sequencial), **incremental**, **espiral** (riscos), prototipação, **ágeis**. **Testes:** unidade, integração, sistema, **aceitação**; **caixa-branca** (código) × **caixa-preta** (entrada e saída); regressão.

## UML
| **Estruturais** (estáticos) | **Comportamentais** (dinâmicos) |
|---|---|
| **Classes**, objetos, componentes, implantação, pacotes | **Casos de uso**, **atividades**, **sequência** (ordem das mensagens), **estados**, comunicação |

- **Casos de uso:** ator e funcionalidades. **`<<include>>`:** sempre executado. **`<<extend>>`:** opcional.
- **Classes:** nome, atributos, métodos. **Herança** (é um), **associação**, **agregação** (parte existe sem o todo), **composição** (parte **não** existe sem o todo).
- **Orientação a objetos:** encapsulamento, herança, **polimorfismo**, abstração.

## Gestão e governança de TI
**ITIL 4** (boas práticas de **serviços** de TI): sistema de valor; **34 práticas**. **Incidente** (interrupção: restaurar rápido) × **problema** (**causa** raiz). **Mudança**, **nível de serviço** (ANS/SLA), central de serviços.
**COBIT 2019** (**governança** de TI): 40 objetivos em 5 domínios: **EDM** (avaliar, dirigir, monitorar — **governança**) e APO, BAI, DSS, MEA (**gestão**).

## Lógica de programação
```
inicio
  soma <- 0
  para i de 1 ate 5 faca
    se i mod 2 = 1 entao
      soma <- soma + i
    fimse
  fimpara
  escreva(soma)      { 1 + 3 + 5 = 9 }
fim
```
**Enquanto** testa **antes** (pode não executar). **Repita... até** testa **depois** (executa ao menos **uma** vez). **Estruturas:** vetor, **pilha** (último a entrar, primeiro a sair — **LIFO**), **fila** (**FIFO**), lista, árvore. Faça sempre o **teste de mesa**: uma coluna por variável.

## Planilhas
`=SOMASE(A1:A9;">10";B1:B9)`, `=PROCV(valor; tabela; coluna; FALSO)`, `=SE(cond; v; f)`, `=CONT.SE()`. **Referência:** `A1` relativa; **`$A$1` absoluta**; `$A1` mista. Copiar `=$A1+B$1` de C1 para D2 → `=$A2+C$1`.
+++
TCP × UDP? :: TCP garante entrega e ordem; UDP é mais rápido, sem garantia.
O que faz o DNS? :: Traduz nomes em endereços IP.
IMAP × POP3? :: IMAP mantém no servidor; POP3 baixa as mensagens.
Incidente × problema no ITIL? :: Incidente: interrupção a restaurar. Problema: causa raiz.
Include × extend em casos de uso? :: Include: obrigatório. Extend: opcional.
Pilha × fila? :: LIFO × FIFO.
"Repita até" executa no mínimo quantas vezes? :: Uma.
Composição × agregação na UML? :: Na composição, a parte não existe sem o todo.
??? ces 2
Considere o algoritmo: x recebe 10; y recebe 0; enquanto x > 3 faça: y recebe y + x; x recebe x − 3; fim-enquanto; escreva y. O valor exibido é
= 21.
- 24.
- 17.
- 10.
- 27.
> x = 10 → y = 10; x = 7 → y = 17; x = 4 → y = 21; x = 1: para. **21**.
??? ces 2
Na UML, o diagrama que mostra a ordem temporal das mensagens trocadas entre objetos é o diagrama de
= sequência.
- classes.
- casos de uso.
- implantação.
- componentes.
> É comportamental, com **linhas de vida** verticais. O de casos de uso mostra funcionalidades e atores.
??? ces 1
O protocolo responsável por atribuir automaticamente endereços IP aos dispositivos de uma rede é o
= DHCP.
- DNS.
- SMTP.
- HTTP.
- FTP.
> DNS **traduz** nomes; DHCP **distribui** endereços.
??? ces 2
Segundo o ITIL, a prática que busca restabelecer a operação normal do serviço o mais rápido possível, minimizando o impacto no negócio, é o gerenciamento de
= incidentes.
- problemas.
- mudanças.
- configuração.
- capacidade.
> Investigar a **causa** para evitar recorrência é gerenciamento de problemas.

=== dad-governanca
t: Governança de dados: papéis e modelos; big data e nuvem na prática; dados protegidos em painéis e em IA
m: 40
k: governança de dados, DAMA-DMBOK, conselho de dados, CDO, proprietário dos dados, data owner, curador, data steward, custodiante, centralizada, compartilhada, federada, data mesh, Hadoop, Spark, Kafka, arquitetura lambda, arquitetura kappa, medalhão, IaaS, PaaS, SaaS, AWS, Azure, Google Cloud, BigQuery, Databricks, classificação da informação, criptografia em repouso, criptografia em trânsito, TLS, VPN, segurança em nível de linha, rótulo de sensibilidade, vazamento em prompt, envenenamento de dados, vazamento de dados de treino
f: Edital RFB (Fluência em Dados, itens 4, 9, 10, 16 a 19); DAMA-DMBOK 2; ABNT NBR ISO/IEC 27001 e 27002; LGPD; CTN, art. 198
---
## Governança: quem decide sobre o dado
**Governança de dados** é o exercício de **autoridade, controle e decisão compartilhada** sobre os dados como ativo: políticas, padrões, definições, qualidade e acesso. A **gestão** executa; a **governança** define as regras e cobra.

| Papel | Faz o quê |
|---|---|
| **Conselho ou comitê de governança** | Aprova políticas, prioridades e resolve conflitos |
| **CDO** (*Chief Data Officer*) | Lidera a estratégia de dados da organização |
| **Proprietário** (*data owner*) | Gestor de **negócio** que **responde** pelo dado: decide quem acessa e como classifica |
| **Curador** (*data steward*) | Cuida da **definição**, da **qualidade** e dos **metadados** no dia a dia |
| **Custodiante** (*data custodian*) | **TI**: armazena, protege, faz cópias e aplica os controles definidos |
| **Consumidor** | Usa o dado conforme as regras |

!! O **proprietário** é do negócio e **responde**; o **custodiante** é técnico e **guarda**. A banca inverte.

### Três modelos de organização
| Modelo | Como funciona | Vantagem | Risco |
|---|---|---|---|
| **Centralizado** | Uma unidade central define **e** executa | Padronização | Gargalo, distância do negócio |
| **Compartilhado** (descentralizado ou replicado) | Cada área governa os próprios dados, com o mesmo modelo | Proximidade do negócio | Duplicidade e definições divergentes |
| **Federado** | O centro fixa **políticas e padrões**; as áreas executam com **autonomia** | Equilíbrio | Exige coordenação forte |

=> **Data mesh** leva o federado ao limite: cada domínio trata seus dados **como produto**, sob governança **federada** e automatizada.

## Big data, da arquitetura à entrega
| Peça | Exemplo | Para quê |
|---|---|---|
| Armazenamento distribuído | **HDFS**, armazenamento de objetos (S3, ADLS) | Guardar volumes enormes, baratos |
| Processamento em lote | **MapReduce**, **Spark** | Transformar grandes massas |
| Fluxo contínuo (*streaming*) | **Kafka**, Spark Streaming | Eventos em tempo quase real |
| Consulta | Data warehouse, **lakehouse** | Análise com SQL |

| Arquitetura | Ideia |
|---|---|
| **Lambda** | Duas trilhas: **lote** (precisa, lenta) e **velocidade** (rápida, aproximada), unidas na camada de servir |
| **Kappa** | Só **fluxo**: reprocessa tudo reproduzindo o log de eventos |
| **Medalhão** | Camadas **bronze** (bruto), **prata** (limpo) e **ouro** (pronto para negócio) |

Big data conversa com **estatística** (inferência), **aprendizado de máquina** (modelos), **BI** (painéis) e **engenharia de dados** (pipelines).

### Nuvem: modelos e plataformas
| Serviço | O cliente gerencia | Exemplo |
|---|---|---|
| **IaaS** | Sistema operacional, aplicação e dados | Máquina virtual |
| **PaaS** | Aplicação e dados | Banco gerenciado, Spark gerenciado |
| **SaaS** | Só o uso e os dados | Planilha on-line, e-mail |

Implantação: **pública**, **privada**, **híbrida** ou **multinuvem**.

| Provedor | Lago de dados | Processamento | Data warehouse |
|---|---|---|---|
| **AWS** | S3 | EMR, Glue | Redshift (e Athena para consulta) |
| **Microsoft Azure** | Data Lake Storage, **OneLake** (Fabric) | Databricks, Synapse | Synapse, **Fabric** |
| **Google Cloud** | Cloud Storage | Dataproc, Dataflow | **BigQuery** |
| Multinuvem | Databricks, Snowflake | Spark | Snowflake |

## Classificação e proteção da informação
**Classificar** é atribuir o nível de proteção conforme o **dano** que a divulgação causaria. Quem classifica é o **proprietário**. Níveis usuais nas empresas: **público**, **interno**, **confidencial** e **restrito**. No setor público há os graus da LAI (ultrassecreta, secreta e reservada), e dados de contribuintes têm **sigilo fiscal** (CTN, art. 198): não se classificam, já nascem protegidos.

| Proteção | Como |
|---|---|
| **Em repouso** | Criptografia do disco ou do banco (por exemplo, **AES-256**), backups cifrados, chaves guardadas à parte (KMS, HSM) |
| **Em trânsito** | **HTTPS** (TLS), **VPN**, transferência segura de arquivos |
| **Acesso** | **Menor privilégio**, grupos em vez de pessoas, autenticação **multifator**, revisão periódica |

### Compartilhar sem vazar
- Arquivos e pastas: compartilhe com **pessoas ou grupos**, nunca "qualquer pessoa com o link"; prazo de expiração; proíba download quando bastar ver.
- Painéis e relatórios: **segurança em nível de linha** (cada auditor vê só a sua carteira), dados **agregados** quando o detalhe não for necessário, **rótulos de sensibilidade** que acompanham a exportação.
- Riscos clássicos: **vazamento**, **alteração indevida**, **acesso não autorizado**, **perda** e **uso inadequado**.

## Dados e IA: onde mora o perigo
| Risco | Exemplo | Defesa |
|---|---|---|
| **Vazamento em prompt** | Colar CPF, declaração ou dado sob sigilo numa IA pública | Só ferramentas **aprovadas**; **anonimizar** ou pseudonimizar; mínimo necessário |
| **IA não autorizada** (*shadow AI*) | Servidor usa serviço externo por conta própria | Política clara, alternativa corporativa |
| **Envenenamento de dados** | Exemplos falsos inseridos na base de treino | Controle de origem e de integridade |
| **Vazamento entre conjuntos** | Dado de **teste** presente no **treino** infla o desempenho | Separar treino, validação e teste antes de tudo; versionar as bases |
| **Viés** | Base histórica que reproduz discriminação | Avaliar resultados por grupo; supervisão humana |
+++
Quem responde pelo dado e decide o acesso? :: O proprietário (data owner), do negócio.
Quem cuida da definição, qualidade e metadados no dia a dia? :: O curador (data steward).
Quem armazena e protege tecnicamente o dado? :: O custodiante, da TI.
Como funciona a governança federada? :: O centro fixa políticas e padrões; as áreas executam com autonomia.
Arquitetura com trilhas de lote e de velocidade? :: Lambda.
Arquitetura só de fluxo, que reprocessa pelo log? :: Kappa.
Camadas bronze, prata e ouro? :: Arquitetura medalhão: bruto, limpo e pronto para o negócio.
Data warehouse do Google Cloud? :: BigQuery.
Exemplo de criptografia em repouso e em trânsito? :: Repouso: AES-256 no disco ou banco. Trânsito: TLS (HTTPS) e VPN.
O que é segurança em nível de linha? :: Cada usuário do painel vê só as linhas a que tem direito.
O que é vazamento entre conjuntos de treino e teste? :: Dado de teste presente no treino, que infla o desempenho medido.
??? fgv 2
Em programa de governança de dados, o gestor da área de arrecadação responde pela base de pagamentos, define quem pode acessá-la e qual o seu nível de classificação; a equipe de TI mantém a base, executa cópias de segurança e aplica os controles de acesso definidos. Esses papéis correspondem, respectivamente, a
= proprietário dos dados e custodiante.
- custodiante e proprietário dos dados.
- curador e consumidor.
- encarregado e operador.
- consumidor e curador.
> O **proprietário** (negócio) responde e decide; o **custodiante** (TI) guarda e aplica os controles. Encarregado e operador são papéis da LGPD.
??? fgv 2
Uma organização instituiu escritório central que define políticas, padrões e glossário de dados, enquanto cada diretoria implementa as rotinas de qualidade e de acesso com autonomia, observando essas diretrizes. O modelo de governança adotado é o
= federado.
- centralizado.
- compartilhado, sem coordenação central.
- hierárquico de custódia.
- ad hoc.
> Federado: **centro** com políticas e padrões; **áreas** executam. No centralizado, o centro também executa.
??? fgv 2
Uma equipe precisa processar, em tempo quase real, transações recebidas como fluxo contínuo de eventos e, quando necessário, reprocessar todo o histórico reproduzindo o mesmo registro de eventos, sem manter uma trilha separada de processamento em lote. A arquitetura que atende a essa descrição é a
= Kappa.
- Lambda.
- Medalhão.
- OLTP.
- cliente-servidor de duas camadas.
> Lambda mantém **duas** trilhas (lote e velocidade); Kappa usa **só** o fluxo e reprocessa pelo log.
??? fgv 1
Um auditor pretende pedir a uma ferramenta pública de IA generativa um resumo de declaração de imposto de renda de contribuinte sob fiscalização. Considerando a segurança da informação, a conduta adequada é
= usar só ferramenta aprovada pela instituição, sem inserir dados sob sigilo fiscal e com o mínimo necessário.
- inserir os dados, desde que apague a conversa ao final.
- inserir os dados, pois o sigilo fiscal não alcança o uso interno pelo próprio auditor.
- substituir o nome do contribuinte por apelido e manter os demais dados, o que torna a informação anônima.
- usar a ferramenta, desde que acessada por VPN.
> CTN, art. 198, e diretrizes de uso de IA da Receita. Trocar só o nome não anonimiza; VPN protege o trânsito, não o destino.
