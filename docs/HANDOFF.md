# Handoff — estado do projeto e o que falta

> Documento de continuidade. Se você está começando uma sessão nova neste
> projeto, leia isto primeiro e depois o `README.md`.
> Última atualização: commit `0f02b47`.

---

## 1. O que é o projeto

**Sistema Fernando** — PWA em português do Brasil que funciona como sistema
operacional pessoal de um estudante do 3º ano do ensino médio (Colégio Augusto
Laranja, turma 3A) que se prepara para vestibular e quer ganhar massa muscular.

A tese do produto: **preparar o conteúdo um dia antes da aula**, usando a escola
como confirmação e espaço para tirar dúvidas — não como primeira exposição.

Regra de decisão para qualquer funcionalidade nova: *ela reduz o número de
decisões que o usuário toma no dia?* Se não, provavelmente não pertence ao app.

Tom das mensagens: direto, adulto, sem emoji, sem bajulação.

---

## 2. Onde as coisas estão

| | |
|---|---|
| Repositório | `pedrogellerg-sketch/Sistema-Operacional-Facul` |
| Branch de trabalho | `claude/sistema-fernando-pwa-1vna5p` |
| Branch padrão | `main` |
| App publicado | https://pedrogellerg-sketch.github.io/Sistema-Operacional-Facul/ |
| Deploy | GitHub Actions → Pages, a cada push em `main` |

**A branch de trabalho está à frente da `main`.** Os commits da Sprint 2 só vão
ao ar depois de um merge. O PR #1 (Sprint 1) já foi mergeado mas continua aberto.

---

## 3. Stack e princípios de arquitetura

Vite + React 19 + TypeScript + Tailwind v4 + Zustand + vite-plugin-pwa.
Sem backend. `localStorage` é a fonte da verdade.

Três decisões que sustentam o sistema — **não as quebre sem motivo forte**:

**1. Fato é armazenado, cronograma é calculado.** Nenhuma aula guarda a data em
que acontece. A data sai de `calendário escolar + grade semanal + offset da
disciplina`, resolvida em `src/lib/curriculum/schedule.ts`. É isso que faz
"o professor atrasou" ser `offset += 1` em vez de reescrever 40 registros, e que
permite editar a rotina sem corromper histórico.

**2. Aula e Tópico são coisas diferentes.** `CurriculumLesson` é registro factual
(o que a escola dá e quando). `Topic` é a unidade de aprendizado, onde vivem
estado, dúvidas e desempenho. Várias aulas podem apontar para o mesmo tópico —
Matemática gera 16 tópicos para 39 aulas. Se você der estado próprio à aula,
os dois modelos vão divergir.

**3. Dois stores separados.** `appStore` (estado do dia, muda a cada toque) e
`curriculumStore` (banco curricular, ~70 KB, muda só na importação). O Zustand
reescreve o blob inteiro a cada `set()`; juntos, marcar uma refeição reescreveria
os planos de aula.

**4. Um estado por tópico, e ele mora em `Topic.status`.** Até a Sprint 2 havia
duas máquinas de estado para a mesma coisa: `Topic.status` no `appStore` e um
mapa `topicStates` no `curriculumStore`. Preparar uma aula escrevia só a
segunda, então a tela de Estudos continuava achando que o assunto nunca fora
visto e o sugeria de novo. Hoje o estado é um só, com cinco valores
(`nao_iniciado` → `preparando` → `preparado` → `revisando` → `dominado`), e vive
no tópico — o que também impede que estudar reescreva o banco curricular.
`preparado` fica de fora da disputa em `pickNextTopic`: o que foi estudado na
véspera não volta para a fila no mesmo dia. **Não recrie um segundo lugar para
guardar progresso.**

**5. Uma aula se lê de um jeito só.** `components/study/LessonDetail.tsx` é a
leitura única de uma aula — título inteiro, objetivos, estratégias, páginas da
apostila em destaque e videoaulas. Três telas entram nela: preparar amanhã
(`Tomorrow`), confirmar o que caiu (`RealClass`) e abrir um dia do calendário
(`Calendar`). Antes cada tela tinha a sua versão, e a da confirmação truncava o
texto — justo onde ler errado desloca o cronograma inteiro. **Não crie uma
quarta.**

**6. AV1 e AV2 são períodos, não provas.** `data/assessments.ts` separa o
*formato* (fixo, definido pela escola) das *datas* (do calendário). Dois fatos
que parecem detalhe e não são:

- **A ordem inverte a cada bimestre** — no 3º a AV1 é a objetiva, no 4º é a
  dissertativa. Quem assumir "AV1 é sempre a objetiva" erra metade do ano.
- **Objetiva é num dia; dissertativa ocupa três.** A objetiva tem 90 questões em
  duas partes, mas as partes são *antes e depois do intervalo*, não dois dias.
  O código deixava a quantidade de datas do calendário decidir o formato, e uma
  data a mais na planilha da escola partia a prova em dois dias com metade das
  matérias em cada um. Hoje quem manda é o formato.

**7. Tela sem caminho é tela que não existe.** Duas funcionalidades inteiras
ficaram invisíveis por isso — o Calendário, que só estava no menu de desktop, e
o Banco de Dúvidas, que só se alcançava por um link dentro de Progresso. Nos
dois casos o código estava certo e o usuário jurava que a função não existia.
Antes de dar por pronta uma tela nova, percorra o caminho até ela **no celular**,
partindo da tela inicial. O que não está em `TABS`, em
`components/layout/AppShell.tsx`, precisa de um atalho explícito em alguma tela
que o usuário visita todo dia.

**Questões não entram no localStorage.** São dados de leitura, empacotados como
chunk por disciplina em `src/data/questions/`. Só as respostas do usuário são
persistidas.

---

## 4. O que está pronto e verificado

**Sprint 1** — rotina diária derivada, modo execução, plano de estudos com
trilhas, treino com modo baixa motivação, alimentação com estoque e lista de
compras, dashboard de consistência, onboarding, backup export/import.

**Sprint 2** — Banco Curricular; importador de PDF com prévia e correção
manual; cronograma escolar derivado; tela "Amanhã"; preparação de aula com
vídeo curado e exercícios; banco de dúvidas alimentado por erro em questão;
Aula Real com offset reversível; dashboard acadêmico; simulados; academia
editável; alimentação com calorias e proteína.

**Dados reais já embutidos:** grade semanal (35 aulas/semana, 13 disciplinas),
calendário do 2º semestre de 2026 com simulados e vestibulares, e **1.115 questões
reais de ENEM, Fuvest, FGV e Insper** (detalhe na seção 5.1).

Testes feitos no navegador com PDFs reais: 10/10 no fluxo da Sprint 2, 17/17 nas
telas novas, 11/11 no deploy com subcaminho. Zero erros de console.

---

## 5. O que falta — em ordem de prioridade

### 5.1 Banco de questões — RESOLVIDO para os quatro vestibulares-alvo

**1.115 questões.** Cada disciplina é um chunk próprio, carregado sob demanda;
nada disso entra no localStorage.

| Prova | Questões | Como entrou |
| --- | --- | --- |
| ENEM 2019–2023 | 552 | API pública enem.dev · `scripts/fetch-questions.mjs` |
| Fuvest (USP) | 386 | conjunto aberto BLUEX · `scripts/fetch-fuvest.mjs` |
| FGV 2026.2 | ~38 | PDF com camada de texto · `scripts/build-fgv-questions.mjs` |
| FGV 2025.1 | 56 | PDF digitalizado, transcrito à mão · `scripts/build-fgv-2025-questions.mjs` |
| Insper 2026.2 | 41 | PDF de duas colunas · `scripts/build-insper-questions.mjs` |
| Insper 2026.1 | 44 | mesmo script, outra edição |
| FGV 2025.2 | 54 | PDF com linhas preservadas · `scripts/build-fgv-2025-2-questions.mjs` |

Quatro caminhos diferentes porque as fontes são diferentes, e vale saber qual
tentar primeiro numa prova nova:

1. **Conjunto aberto, se existir.** A Fuvest veio do BLUEX
   (`portuguese-benchmark-datasets/BLUEX`, HuggingFace): USP e Unicamp de 2018 a
   2025, já estruturado, com gabarito e **etiquetado por matéria**. Escrever um
   leitor de PDF de duas colunas daria dias de trabalho por um resultado pior.
   FGV e Insper não têm nada equivalente.
2. **PDF com camada de texto.** Foi o caso da FGV 2026.2. Três armadilhas que já
   custaram caro e estão comentadas no script: dígitos de fórmula viram questão
   fantasma (varra os números **em sequência**, de 1 a 60); alternativas contêm
   parênteses de verdade, então ancore em `(A)`…`(E)` com `indexOf` encadeado; e
   sem saber onde a questão seguinte começa, a alternativa (E) engole a próxima
   questão inteira — daí as duas passadas.
3. **PDF digitalizado: transcreva à mão.** A FGV 2025.1 é imagem pura. O
   tesseract, mesmo com as colunas separadas, entregou 11 questões das 60 com as
   cinco alternativas em ordem — os marcadores saíam como "Ay", "Co". Não é
   problema de recorte, a informação não está lá. O que destravou foi ler o
   **gabarito comentado** (`D104GABARITO`), que traz enunciado, alternativas e a
   resposta certa destacada em amarelo, tudo na mesma página. A transcrição vive
   em `data/provas/fgv-2025-1-transcrito.json` e é versionada: o trabalho caro
   foi pago uma vez, e o script que converte para o banco é trivial.
4. **PDF com as linhas preservadas: leia por linha.** É o melhor caso, e o da
   FGV 2025.2. Quando o texto extraído mantém as quebras, **o número da questão
   fica sozinho na linha** — sinal muito mais forte que a varredura sequencial,
   e que dispensa toda a defesa contra questão fantasma. Aqui isso não é luxo: a
   ordem de leitura desta prova está embaralhada (a questão 15 sai entre a 11 e a
   12), e a varredura sequencial se perdia ali, casava com um "15" solto 42 mil
   caracteres à frente e derrubava as 45 seguintes. Lendo por linha, a ordem no
   arquivo deixa de importar. A armadilha em troca é que nem toda linha com
   número é marcador: os numeradores de fração da questão 8 saem sozinhos na
   linha. O que separa os dois é o que vem depois — enunciado começa com
   maiúscula e é longo.

   Ordem embaralhada cobra em outro lugar também. Uma questão que depende de
   figura sai partida, e o que sobra dela cai na alternativa (E) da vizinha, que
   é a única sem fronteira natural. Três cortes resolvem, e estão comentados no
   script: um segundo `(A)` só pode ser outra questão; o que sobra depois disso
   se reconhece pela fórmula com que a FGV fecha enunciado ("assinale a
   afirmativa incorreta"); e, por último, o tamanho — as cinco alternativas de
   uma questão são paralelas em extensão, então a (E) destoar denuncia intruso.
   Pelo mesmo motivo a passagem de apoio é enfileirada, não substituída: o aviso
   do trecho de Macunaíma sai entre as questões 25 e 26 embora sirva à 28, e
   trocar na hora dava Macunaíma a duas questões sobre Machado de Assis. Vale a
   contagem que a prova declara ("para responder às próximas seis questões"),
   não a posição.

FGV e Insper têm faixa fixa por matéria, então a etiqueta sai da numeração —
não é preciso adivinhar por vocabulário como no ENEM:

- **FGV**: 1-15 Matemática · 16-30 Português · 31-45 Inglês · 46-60 Humanas.
- **Insper**: 1-15 Português · 16-30 Matemática · Humanas · Biologia · 51-55
  Química · 56-60 Física. **Não tem inglês**, e a redação é caderno separado.
  Não há título de seção no caderno, então a divisão foi conferida questão a
  questão, edição por edição — e é preciso: a fronteira entre Humanas e Biologia
  se move (Biologia começa na 46 em 2026.1 e na 47 em 2026.2). Por isso a faixa
  é declarada por edição, em `EDICOES`, e não uma só para todas.

Só o bloco de humanas mistura História, Geografia, Filosofia e Sociologia sem
dizer qual é qual; ali o palpite é por vocabulário, e errar a etiqueta só muda em
que trilha a questão aparece.

#### Duas armadilhas específicas do Insper

**A prova tem duas colunas**, e é o detalhe que decide tudo. Extrair a página
inteira de uma vez embaralha as colunas e 18 das 60 questões saem sem enunciado.
Cortar cada página ao meio antes de extrair (A4 = 595 pt, corte em 298) resolve:
saem as 60 na ordem certa. O comando exato está no cabeçalho do script.

**Descartar questão que depende de imagem exige olhar o verbo, não a palavra.**
Procurar "figura", "mapa", "gráfico" solto derruba questão boa: "Mapa" é o
*título* do texto do Manuel Jorge Marmelo (três questões de interpretação),
"uma das figuras militares mais poderosas" é gente, "reconfiguração" tem "figura"
no meio da palavra, e "O gráfico da função f intersecta o eixo y" descreve o
gráfico por escrito. O que separa os casos é o verbo — figura que *mostra*,
gráfico que *relaciona* — ou o "conforme", que só existe para apontar para a
página. Tirinha e quadrinho dispensam verbo: num caderno de prova nunca são
outra coisa. Com o filtro certo o aproveitamento foi de 35 para 41 questões.

#### O que fica de fora, e por quê

Questão que depende de figura não entra: sem a imagem não há resposta possível.
Mesmo critério do ENEM e do BLUEX. Na FGV 2025.1 são quatro (4, 16, 17 e 24); no
Insper 2026.2 são 19 e no 2026.1 são 16 — a maioria com figura no enunciado, e
algumas cujas **alternativas** são imagem, caso que aparece em Matemática quando
as opções são fórmulas desenhadas.

Um detalhe que custou o soneto do Raul de Leoni: o anúncio do texto de apoio vem
nas duas ordens, e a inicial muda com ela — "Leia o conto […], para responder às
questões de 11 a 14" numa edição, "Para responder às questões de 03 a 06, leia o
soneto […]" na outra. A busca precisa ignorar maiúscula e o anúncio precisa ser
lido até o fim da frase, não até o fim do trecho casado.

### 5.2 Parsers dos planos — RESOLVIDO

Os nove planos importam corretamente. Química exigiu cobrir quatro arranjos
distintos no mesmo documento (a tabela de duas colunas quebra em ponto
diferente a cada página); Redação exigiu um perfil próprio, porque numera em
duplas e põe o título antes do número.

Contagem final: Matemática 39, Física 34, Química 38, Biologia 17, História 40,
Geografia 34, Redação 11, Literatura 20, EFL 14.

Números repetidos em Química (6) e Geografia (10) são erros dos documentos
originais, sinalizados na prévia para conferência manual — comportamento
projetado, não bug.

### 5.2b Videoaulas — RESOLVIDO, e a lição vale para o resto

O catálogo de videoaulas era escrito à mão, e **72 dos 73 links não existiam**.
Os títulos e os canais eram plausíveis — "LOGARITMO EM 15 MINUTOS", do Dicasdemat
Sandro Curió, é um vídeo real —, mas os identificadores de 11 caracteres eram
inventados. No app isso virava "vídeo indisponível", o oposto exato do que a
funcionalidade promete.

Hoje `src/data/videoCatalog.ts` é **gerado**, não escrito:
`node scripts/build-video-catalog.mjs` (ou `npm run videos`). O script busca no
YouTube, extrai os identificadores da página de resultados e **confere cada um
no oembed do YouTube**, que devolve título e canal reais e 404 para vídeo que não
existe. São 103 vídeos, todos conferidos.

Duas coisas para não repetir o erro:

- **`npm run videos:check`** confere o catálogo inteiro sem alterar nada, e sai
  com código 1 se algum morreu. Vídeo sai do ar; rode de vez em quando.
- **Não parseie o JSON interno da página de busca.** O formato muda sem aviso —
  já mudou uma vez durante este trabalho. Pegue só o identificador de 11
  caracteres e pergunte o resto ao oembed, que é endpoint documentado.

A regra geral, que vale para qualquer dado externo: **identificador não se
escreve de cabeça.** Ou se busca e se confere, ou não entra no produto.

### 5.3 Pendências menores

- **Persistência dos dados no celular**: proposto e não implementado —
  `navigator.storage.persist()` para impedir que o navegador apague os dados sob
  pressão de espaço, e um lembrete de backup a cada 30 dias. É a próxima da fila.
- **Dashboard acadêmico** mostra "de 184 no banco" ao lado de "255 aulas no
  Banco Curricular". Não está errado — tópico e aula são coisas diferentes —,
  mas os dois números lado a lado confundem.
- **Cinco aulas sem conteúdo**, por erro dos documentos originais ou por
  ausência neles: Geografia 20, Biologia I 14, Redação 16, EFL 15 e 16. O
  Fernando vai confirmar com os professores qual aula cai nesses dias e informar;
  a correção então é manual, pela tela de importação. Some-se a Biologia I 8,
  que existe no PDF como célula vazia e por isso ficou com um objetivo no lugar
  do título.

**Decidido com o usuário — não gastar tempo com:**

- **Filosofia, Sociologia e Inglês** ficam sem plano de propósito (6 aulas
  semanais sem conteúdo no app). Ele optou por ignorá-las.
- **Biologia II chegou** e está importada: 26 aulas e 3 provas, de 31/07 a 13/11.
  O documento traz **data explícita** em cada aula, o que rendeu um perfil de
  leitura novo (`data_solta`): número, data e só então o título, cada um na sua
  linha. É perfil próprio, e não mais uma variante em `parseNumeradaData`,
  porque a ordem lá é outra e aquele parser já cobre quatro arranjos da
  Química — mexer nele para atender um quinto é o caminho conhecido para
  quebrar Química. Uma aula pode ocupar mais de um encontro, e as datas vêm
  empilhadas (`017 / 09/10 / e / 16/10`): a quantidade vira `span`.
- **Leitor genérico de PDF de vestibular** continua fora do escopo: sofisticado
  demais para o retorno, a dois meses da prova. O que se faz é o caminho da
  seção 5.1 — uma prova por vez, com o script apontando para o arquivo. A troca
  acordada segue valendo para o que não couber: registrar no app o resultado das
  provas antigas feitas no papel, pelo cadastro de simulado que já existe.

---

## 6. Armadilhas do ambiente (economizam tempo)

- **`npx tsc --noEmit` não verifica nada neste projeto.** O `tsconfig` usa
  referências de projeto, e o comando solto passa mesmo com import faltando.
  Use `npm run typecheck` (`tsc -b --noEmit`) ou `npm run build`.

- **`Read` não abre PDF**: falta `poppler`. Extraia com `pdfjs-dist` em Node.
- **Python está quebrado** para PDF (`cryptography` com `_cffi_backend` faltando).
  Use Node.
- **Playwright**: o binário fica em
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (o caminho sem versão
  não existe). Instale `playwright` no scratchpad, não no projeto.
- **O navegador não alcança hosts externos** pelo proxy do ambiente — dá
  `ERR_CONNECTION_RESET`. Teste sempre contra `vite preview` local. `curl` e
  `fetch` do Node funcionam normalmente.
- **A API enem.dev limita taxa** (429). O script já faz recuo exponencial e
  cacheia em `.cache-enem/` (ignorado pelo git).
- **Congele o relógio nos testes** com `addInitScript` sobrescrevendo `Date`;
  sem isso o resultado muda conforme o dia da semana.
- **Cuidado com asserções de teste**: `textContent` não enxerga `placeholder`, e
  05/08/2026 é quarta — que não tem Matemática na grade. Dois testes meus
  falharam por isso, não por bug no app.

---

## 7. Como verificar que nada quebrou

```bash
npm install
npm run typecheck
npm run build
npx vite preview --port 4173 --host 127.0.0.1
```

Depois rode um teste de navegador contra `http://127.0.0.1:4173`. O padrão que
usei: completar o onboarding, importar um PDF real, e afirmar sobre o
`localStorage` (`sistema-fernando` e `sistema-fernando:curriculum`) em vez de
só olhar a tela.

Para conferir os parsers contra os nove planos de uma vez, extraia os PDFs para
texto e rode `parsePlan` em cada um, comparando a contagem de aulas com o
esperado.

---

## 8. Fatos sobre a escola que o código assume

- Primeiro dia letivo do 2º semestre: **29/07/2026, uma quarta-feira**.
- 7 aulas por dia, 35 por semana. Segunda a sexta.
- **Biologia I (Marcelo) e Biologia II (Carolina P) são trilhas distintas**,
  com professores diferentes.
- História usa "FRENTES" — trilhas paralelas dentro da disciplina.
- Só quatro feriados suspendem aula: 07/09, 12/10, 02/11 e 20/11.
  **A "Viagem EM" de agosto NÃO suspende** — o usuário confirmou.
- Vestibulares-alvo: ENEM, Fuvest, Unicamp, Unesp (o calendário da escola não
  menciona FGV nem Insper, embora a especificação os cite).

---

## 9. Como falar com este usuário

Ele não programa. Explique em português claro, sem jargão — e quando usar um
termo técnico, defina na hora. Ele acompanha bem o raciocínio de produto e faz
perguntas boas; o que atrapalha é vocabulário de engenharia sem tradução.

Ele valoriza honestidade sobre o que não foi feito. Duas vezes nesta sessão eu
entreguei algo incompleto sem sinalizar a lacuna com clareza, e ele cobrou — com
razão. Diga o que ficou de fora antes que ele descubra.
