# Trilha Fiscal

Sistema de estudo para concursos de **auditor fiscal**: SEFAZ-BA (Cesgranrio), Receita Federal (FGV) e municipal. Funciona no navegador e instalado no tablet (PWA), com ou sem internet, e guarda tudo na sua VPS.

- **Guia de hoje**: revisões vencidas, reforços, caderno de erros e a próxima aula, dentro dos minutos que você tem no dia.
- **Trilha**: as aulas em ordem, misturando disciplinas e priorizando o que vale mais nos concursos escolhidos. A aula é carimbada com 70% de acertos nas questões; abaixo disso, volta no dia seguinte como reforço.
- **Aulas** com o material completo dentro do sistema. A S Pen escreve direto sobre o texto (o dedo continua rolando a página), com caneta, marca-texto e borracha, caderno pautado ao lado e notas digitadas.
- **Revisão espaçada**: 1, 3, 7, 15, 30 e 60 dias, mais rápida onde você acerta e mais lenta onde erra.
- **Questões**: treino inteligente, caderno de erros (cada erro volta até três acertos seguidos), filtros e importação de provas em PDF.
- **Simulados** cronometrados na proporção e com os mínimos de cada edital, avaliação ao fim de cada etapa e teste de nivelamento.
- **Edital verticalizado** e **Desempenho**, com nota projetada por concurso.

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

Para mexer no código: `npm run dev:server` em um terminal e `npm run dev` em outro. O projeto precisa do Node 22.15 ou mais novo.

## Importar provas

Em **Questões → Importar prova**, escolha o PDF da prova e o do gabarito (baixados do site da banca). O sistema separa as questões e os textos de apoio, casa com o gabarito, liga cada uma à aula correspondente e mostra tudo para você conferir antes de salvar. Se o gabarito trouxer vários cargos ou tipos de prova, ele pergunta qual é o seu.

Dois limites: figuras e fórmulas em imagem não vêm junto (a questão aparece marcada na conferência), e PDF escaneado precisa passar antes por um OCR.

As provas das bancas não estão no repositório: elas têm dono, e a importação é para o seu estudo. Boas fontes para começar:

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

Como as alternativas são embaralhadas na tela, a explicação não deve citar letra nem posição ("a segunda alternativa").

`npm run validate` confere o formato, as referências e os editais. O build para se houver erro.

## Dados e cópia de segurança

Tudo é salvo primeiro no aparelho e sincronizado com o servidor (SQLite em `/data/trilha.db`). Em **Ajustes** há botão para baixar e restaurar uma cópia completa.

## Créditos

- As aulas e as questões sem indicação de origem foram escritas com IA (Claude) a partir da legislação e da jurisprudência citadas em cada aula. Confira a lei antes da prova.
- 205 questões reais do Exame da OAB (FGV), com comentários próprios: [legal-nlp/oab-exams](https://github.com/legal-nlp/oab-exams), licença MIT (`content/banco/LICENCA-OAB.txt`).
- Fontes Atkinson Hyperlegible (Braille Institute) e Zilla Slab (Mozilla), licença SIL OFL.
