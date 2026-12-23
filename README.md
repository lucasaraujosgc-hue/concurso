# Trilha Fiscal

Sistema de estudo para o concurso de **Auditor-Fiscal da Receita Federal** (FGV, edital nº 1/2026, prova em 21/3/2027). Funciona no navegador e instalado no tablet (PWA), com ou sem internet, e guarda tudo na sua VPS.

- **Edital oficial**: as 15 disciplinas do Anexo I, com o número de questões e o peso de cada módulo (básicas valem 1 ponto, específicas 2), os mínimos de 50% por módulo e a regra de que zerar uma disciplina elimina. A trilha, o plano, as revisões, os simulados e a lei seca seguem esse edital. Os editais da SEFAZ-BA e municipal continuam no código, ocultos (`oculto: sim`).
- **Painel**: a próxima atividade, o plano do dia dentro dos seus minutos, metas, pendências, quanto do edital você estudou e quanto domina, onde está o maior ganho e como seu desempenho evolui. Retoma a última aula, revisão ou sessão de onde parou.
- **Trilha**: as aulas em ordem, por etapas, com o álbum de selos do que já foi fechado, misturando disciplinas e priorizando o que vale mais nos concursos escolhidos. A aula é carimbada com 70% de acertos, descontada a sorte; abaixo disso, volta no dia seguinte como reforço.
- **Aulas** com o material completo dentro do sistema. A S Pen escreve direto sobre o texto (o dedo continua rolando a página), com caneta, marca-texto e borracha, caderno pautado ao lado e notas digitadas.
- **Revisão espaçada** com intervalo próprio para cada aula: cresce quando você lembra, encolhe quando hesita e recomeça quando esquece. A agenda tem limite por dia, para nada acumular.
- **Questões**: mais de mil próprias, comentadas, e 53 modelos de conta que sorteiam números novos a cada sessão. Confiança declarada (chute, dúvida ou certeza), treino inteligente, caderno de erros, filtros por origem, banca e situação, e importação de provas em PDF.
- **Simulados** cronometrados na proporção e com os mínimos de cada edital, com leitura do resultado e próximos passos, avaliação ao fim de cada etapa e teste de nivelamento.
- **Edital** com duas contas separadas, estudado e dominado, a lista dos assuntos por pontos a ganhar e, em cada disciplina, os outros concursos para os quais ela também conta.
- **Desempenho**: indicador de preparação com faixa e limites declarados, relatórios por disciplina, assunto, banca e origem (inéditas separadas das repetidas), padrões de erro e relação entre confiança e acerto.
- **Banco de questões**: de onde vem cada uma, banca, ano e situação (gabarito oficial, conferida, a conferir, autoral), com conferência das importadas e retirada das que têm problema.
- **Discursiva**: 20 propostas inéditas no formato da prova (11 de Direito Tributário e 9 de Legislação Aduaneira), com caso, quesitos, espelho de correção, resposta-modelo e erros comuns. Escreve-se com a S Pen numa folha de 30 linhas numeradas, no tempo sugerido, com rascunho ao lado; o app conta as linhas usadas e avisa abaixo de 20 ou acima de 30. A correção é pelo espelho, item a item (completo, parcial ou faltou), mais a exposição, e os artigos citados abrem na lei seca. O plano sugere uma por semana, depois da aula principal de cada proposta, e devolve as de nota baixa dez dias depois.
- **Lei seca**: o texto das normas do edital, organizado por norma, título e artigo, com a data do texto e a última alteração. Cada aula aponta os artigos que cobra. O treino usa os trechos que a banca costuma trocar (prazos, exceções, quem faz, pode ou deve, conceitos) em quatro exercícios de dificuldade crescente: completar, achar a troca, escrever de memória e questão no estilo da prova. Marcar como lido não basta: o trecho só é dominado com acertos em três dias diferentes, um deles sem alternativas. Há caneta sobre o texto, leitura em voz alta, índice de erro por artigo e um diagnóstico que separa o que você erra de conceito do que erra de letra.

## Como o sistema decide

| Conta | Regra |
|---|---|
| **Estudado** | Aula lida e fechada com questões, ou item marcado por você no edital |
| **Em vários editais** | O progresso é da aula. Estudou Português uma vez, o avanço aparece em todos os editais que cobram as mesmas aulas, em foco ou não. Revisões e erros do que só cai fora do foco ficam em espera e voltam quando você mudar |
| **Dominado** | Domínio de 80% ou mais, em quatro questões diferentes e em dois dias diferentes |
| **Domínio** | Média das questões diferentes, pesando dificuldade, confiança e data. Repetir a mesma questão logo em seguida quase não conta; acerto no chute vale um quarto; assunto com revisão vencida perde domínio aos poucos |
| **Revisão** | 1 dia, depois de 3 a 6, e daí em diante o intervalo se multiplica conforme a sua facilidade naquele assunto |
| **Caderno de erros** | A questão volta em 1, 4 e 10 dias e sai com dois acertos marcados como certeza, ou três no total. Erro de assunto ainda não estudado espera a aula |
| **Começo da contagem** | Em **Ajustes**, o dia a partir do qual metas, dias cumpridos, sequência e atrasos contam (padrão: 22/12/2026). Antes dele, nada é falta; revisão que venceu antes vale como vencida no primeiro dia e pode ser repartida. Aulas, questões e revisões feitas antes continuam valendo |
| **Zerar o progresso** | Em **Ajustes**, apaga aulas estudadas, respostas, revisões, caderno de erros, simulados, lei seca, discursivas e marcas do edital, no servidor (`POST /api/reset`) e no aparelho; os outros aparelhos apagam ao sincronizar, e o que eles ainda tinham de antes não volta. Ficam ajustes, notas, tinta das aulas e provas importadas |
| **Plano do dia** | Reparte os minutos entre teoria, revisão, questões e simulado conforme o prazo até a prova, o peso dos assuntos, o que está vencido e o que a última semana teve de menos. Se não dá para ver tudo, as aulas que mais pesam passam na frente da ordem da trilha |
| **Preparação** | Domínio de cada assunto pelo peso na prova, somado aos simulados dos últimos 60 dias, com margem que diminui quando há mais evidência. Não considera concorrência, nota de corte, discursiva nem títulos |
| **Discursiva** | Cada questão vale 30 pontos: 27 do espelho (completo vale o item inteiro, parcial a metade) e 3 da exposição (boa, regular ou fraca), peso estimado pelo app, já que o edital só manda considerar fluência e coerência. A média das três últimas notas por disciplina mostra se você passaria dos 30 de 60 que o edital exige. No plano, entra uma por semana (a cada 4 dias na reta final), fora do dia do simulado; a começada vem antes de tudo |
| **Lei seca** | Trecho novo entra depois da aula que o cobra. Nível por evidência: novo, reforçar, consolidar e dominado (acertos em 3 dias diferentes desde o último erro, um deles sem alternativas, revisão em dia). Erro volta na mesma sessão e no dia seguinte. No plano, a lei leva de 13% a 22% do tempo, mais perto da prova; com mais de 30 trechos vencidos, esse tempo vai todo para a revisão antes de ler artigos novos |

Essas contas estão em `src/lib/learn.ts`, `plan.ts` e `report.ts`, sem dependência da tela, e são cobertas por `npm test`.

## Publicar no Easypanel

1. **Criar projeto → Serviço → App**. Em **Source**, escolha GitHub, repositório `lucasaraujosgc-hue/concurso`, branch `main`. Se o repositório for privado, gere antes um token do GitHub nas configurações do Easypanel.
2. Em **Build**, selecione **Dockerfile** (arquivo `Dockerfile`).
3. Em **Environment**, crie `APP_PASSWORD` com uma senha forte. Sem ela, o servidor não guarda nada.
4. Em **Mounts**, adicione um **Volume** com nome `dados` e caminho `/data`. É onde fica o banco; sem o volume, o progresso some a cada atualização.
5. Em **Domains**, aponte o domínio para a porta **8080** com HTTPS ligado. O HTTPS é necessário para instalar no tablet e usar sem internet.
6. **Deploy**. Para atualizar depois, basta clicar em Deploy de novo (ou ligar o Auto Deploy).

No tablet, abra o endereço no Chrome, entre com a senha em **Ajustes** e escolha **Instalar app** no menu do navegador.

## Rodar no computador

```bash
npm install
npm run build
APP_PASSWORD=minhasenha npm start   # http://localhost:8080
```

Para mexer no código: `npm run dev:server` em um terminal e `npm run dev` em outro. Antes de enviar, `npm test` e `npm run typecheck`. O projeto precisa do Node 22.15 ou mais novo.

## Importar provas

Em **Questões → Importar**, escolha o PDF da prova e o do gabarito (baixados do site da banca). O sistema reconhece a banca e o ano, separa as questões e os textos de apoio, casa com o gabarito, liga cada uma à aula correspondente e mostra tudo para você conferir antes de salvar. Se o gabarito trouxer vários cargos ou tipos de prova, ele pergunta qual é o seu. Questão que já existe no banco vem desmarcada, e a que tem sinal de erro de leitura vem com alerta.

O que você não conferir na hora entra como **a conferir**. Em **Questões → Banco**, dá para comparar uma a uma com o PDF, corrigir o texto, o gabarito ou a aula, e tirar do banco as que não prestam.

Dois limites: figuras e fórmulas em imagem não vêm junto (a questão aparece marcada na conferência), e PDF escaneado precisa passar antes por um OCR.

**Provas oficiais da FGV:** no topo da tela de importar há uma lista (Receita Federal 2022/23, SEFAZ-MG, SEFAZ-AM e SEFAZ-ES). Um toque em **Trazer** faz o servidor baixar a prova e o gabarito no site da banca (rota `/api/pdf-url`, que só aceita os sites das bancas) e a leitura segue igual. A lista fica em `src/content/provas.ts`. Em **Simulados → Provas da banca, na íntegra**, cada prova importada pode ser refeita como caiu: mesma ordem de questões e de alternativas, 3 minutos por questão, nota por disciplina.

O repositório é público, então guarda só os links: o texto das provas, que tem dono, vai para o seu banco, na sua VPS. Outras fontes:

- **Cesgranrio** (cesgranrio.org.br, concursos encerrados): provas de contabilidade, direito e auditoria.
- **FGV Conhecimento** (conhecimento.fgv.br/concursos): Receita Federal 2022/23 e fiscos estaduais e municipais.
- **FCC** (concursosfcc.com.br): SEFAZ-BA 2019, a última prova do cargo.

## Adicionar ou trocar um edital

Cada edital é um arquivo em `content/editais/`. Para incluir o do seu município, copie `mun.md`, mude o cabeçalho e as disciplinas:

```
id: minha-cidade
nome: Auditor Fiscal de Minha Cidade
curto: Minha Cidade
banca: ces                      (ces, fgv, fcc…)
situacao: texto livre
base: de onde veio o conteúdo
fonte: link do edital
prova: 2027-05-30               (opcional: data da prova, ano-mês-dia; pode ser mudada no app)
parte: P1 | Conhecimentos básicos | 50 | 120      (código | nome | mínimo em % | minutos)
---
# Língua Portuguesa | P1 | 15 | 1                 (disciplina | parte | nº de questões | peso)
- Interpretação de textos @por-interpretacao      (item @aula-que-cobre)
```

A trilha, os pesos, os simulados e o edital verticalizado se ajustam sozinhos. O progresso nas aulas é mantido.

## Escrever ou corrigir aulas

As aulas ficam em `content/*.md`, em texto simples:

```
=== id-da-aula
t: Título
m: 45                              (minutos)
k: palavras-chave, separadas por vírgula
f: fontes
---
## Título de seção
Texto com **negrito**, *itálico*, listas (- ou 1.) e tabelas (|).
!! pegadinha de prova
=> macete
§§ súmula, lei ou jurisprudência
$$ fórmula em destaque
+++
pergunta :: resposta               (flashcards)
??? fgv 2                          (banca e dificuldade de 1 a 3)
Enunciado
= alternativa correta
- errada (quatro)
> explicação
```

Para só acrescentar questões a aulas que já existem, use `content/questoes/*.md`: uma linha `=== id-da-aula` e, abaixo, as questões no mesmo formato. Assim o histórico das questões antigas não muda.

Várias questões sobre o **mesmo texto**: escreva o texto uma vez, antes delas, e chame-o pelo nome logo abaixo da linha `???`.

```
=== ing-leitura
@@@ borda | Text: A tax at the border
Primeiro parágrafo do texto.
Segundo parágrafo.
??? fgv 2
[texto: borda]
Enunciado
= alternativa correta
- errada (quatro)
> explicação
```

As alternativas são embaralhadas na tela: a explicação não pode citar letra nem posição ("a segunda alternativa"), e a certa não pode ser bem mais comprida que as outras, porque isso entrega a resposta. O validador recusa as duas coisas.

**Exercícios de conta com números sorteados** ficam em `src/content/geradas.ts`. Cada modelo traz o enunciado, a conta, os erros mais comuns (que viram as alternativas erradas) e a explicação passo a passo. O histórico é do modelo, e não dos números.

Para corrigir o texto de uma aula que você já anotou à caneta, ponha `[id: código]` na linha de cima do bloco, com o id que ele tinha (atributo `data-b` na página). A tinta continua presa a ele.

`npm run validate` confere o formato, as referências e os editais. O build para se houver erro.

## Dados e cópia de segurança

Tudo é salvo primeiro no aparelho e sincronizado com o servidor (SQLite em `/data/trilha.db`). Em **Ajustes** há botão para baixar e restaurar uma cópia completa.

**Mudança de formato.** A versão 2 acrescenta campos aos registros de aulas e de questões (intervalo próprio de revisão, primeira resposta, total de respostas) e não apaga nenhum. A conversão é automática: acontece ao abrir o app, ao sincronizar e ao restaurar uma cópia antiga. Antes da primeira gravação no formato novo, o servidor guarda uma cópia do banco em `/data/trilha-antes-do-formato-2.db`.

A versão 4 não muda o formato: acrescenta os registros da lei seca (`l:`), mesclados entre aparelhos como os de questões, e a tinta das páginas de lei.

A versão 4.1 também não muda o formato: acrescenta as tentativas de discursiva (`dc:`), a tinta da folha (`ink:dc:`) e a do rascunho (`ink:dcr:`).

A versão 3 não muda o formato. Ela acrescenta aos ajustes o edital em foco e uma data de prova por edital (a data única de antes continua valendo para quem não definiu outra). Aula que já tinha anotação à caneta mantém as letras e as medidas antigas, para a tinta não sair do lugar; as demais usam o visual novo.

## Lei seca: formato dos arquivos

O texto de cada norma fica em `content/leis/NORMA.md`, com cabeçalho (`id`, `curto`, `nome`, `norma`, `fonte`, `texto` = data do texto, `ultima` = última alteração e, se houver, `aviso`) e o corpo dividido por `=== artigo | título | grupo`, um dispositivo por linha. ` {LC 236/2026}` no fim da linha marca a lei que deu a redação; uma linha começada por `~ ` logo abaixo é a observação daquele dispositivo.

Esses arquivos saem de `scripts/leis.ts` (`npx tsx scripts/leis.ts PASTA-DAS-FONTES norma…`), conforme `scripts/leis.config.ts`. Lá ficam, por norma, as faixas de artigos, o `aviso` (por exemplo, a revogação do PIS e da Cofins em 1º/1/2027), as observações escritas à mão (`obs`, por endereço) e a redação que a cópia compilada ainda não traz (`novo`: [endereço, texto, norma que deu a redação]), usada no Simples para os dispositivos que a LC 214 põe em vigor em 2027.

Os trechos cobrados ficam em `content/letra/NORMA.md`, um por linha:

```
113 §1 I a p!: no prazo de 30 dias > no prazo de 15 dias | no prazo de 60 dias ~ nota curta
```

Endereço do dispositivo, categoria (`p` prazo ou número, `e` exceção ou alcance, `v` pode, deve ou vedado, `c` quem faz, `d` conceito; `!` quando cai muito), as palavras exatas da lei, as trocas que a tornariam falsa e uma nota opcional. `content/letra/aulas.md` liga cada aula aos artigos que ela cobra. `npm run validate` confere se cada trecho existe no texto e aparece uma vez só.

## Discursivas: formato do arquivo

As propostas ficam em `content/discursivas/*.md`, uma depois da outra:

```
=== dt-sucessao | Sucessão empresarial: alcance e multas
s: tri
aulas: tri-responsabilidade
min: 40
---
O caso, em parágrafos.

a) Primeiro quesito?
b) Segundo quesito?
--- espelho
a 4: O que a resposta precisa dizer, com o artigo (CTN, art. 133).
a 5: Outro item do quesito a.
b 3,5: Item do quesito b (vale meio ponto).
--- modelo
Resposta-modelo, em parágrafos.
--- erros
- Um erro comum e por que está errado.
```

`s` é a disciplina, `aulas` a aula principal e as complementares (a proposta entra no plano quando a principal foi estudada) e `min` o tempo sugerido. `npm run validate` confere que os quesitos vêm em ordem (a, b, c…), que cada um tem item no espelho, que o espelho soma 27 pontos, que a resposta-modelo cabe entre 20 e 30 linhas (72 letras por linha, parágrafo em linha nova) e que há pelo menos dois erros comuns. No espelho, todo artigo leva o nome da norma (`RA, art. 660`), para abrir no leitor da lei seca. Os casos são inventados: nenhuma questão de prova é reproduzida.

A folha tem a proporção da folha de papel (linha útil 20 vezes mais larga que alta), para caber em cada linha mais ou menos o mesmo tanto de letra que na prova. As tentativas ficam em `dc:<id>`, a tinta da folha em `ink:dc:<id>` e a do rascunho em `ink:dcr:<id>`, sincronizadas como o resto.

## Créditos

- As aulas e as questões sem indicação de origem foram escritas com IA (Claude) a partir da legislação e da jurisprudência citadas em cada aula. Confira a lei antes da prova.
- 205 questões reais do Exame da OAB (FGV), com comentários próprios: [legal-nlp/oab-exams](https://github.com/legal-nlp/oab-exams), licença MIT (`content/banco/LICENCA-OAB.txt`).
- Texto das normas: legislação federal, de domínio público, conferida no Planalto. Extraída com apoio de [ctresb/leis](https://github.com/ctresb/leis) (MIT), do [JurisForce Vade Mecum](https://github.com/JurisForce/jurisforce-vade-mecum) (CC BY-NC 4.0) e do [Lex Vade Mecum](https://github.com/oliveiracarlosadv/lex-vade-mecum) (CC BY 4.0).
- Fontes Gabarito (Naipe Foundry) e Literata (TypeTogether); Atkinson Hyperlegible (Braille Institute) e Zilla Slab (Mozilla) nas aulas anotadas antes da versão 3. Todas com licença SIL OFL.
