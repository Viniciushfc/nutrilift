# Nutrilift

**Alimentação e treino do dia a dia num lugar só, fácil para quem está começando e rápido para quem já entende.**

O Nutrilift é um app web instalável no celular (PWA). Com ele você monta sua dieta e seu treino, marca o que fez durante o dia e vê quanto falta para a sua meta. Se não souber por onde começar, o coach com IA monta tudo com você e explica o porquê.

<p>
  <img src="docs/screenshots/mobile-hoje.png" width="230" alt="Tela Hoje no celular: calorias do dia, macros e refeições">
  <img src="docs/screenshots/mobile-refeicoes.png" width="230" alt="Refeições do dia no celular, com itens da dieta para marcar">
  <img src="docs/screenshots/mobile-treino-do-dia.png" width="230" alt="Treino do dia no celular, com exercícios e séries feitas">
</p>

---

## Sumário

- [A dor](#a-dor)
- [A ideia](#a-ideia)
- [O produto, tela por tela](#o-produto-tela-por-tela)
- [Tecnologias](#tecnologias)
- [Como funciona por dentro](#como-funciona-por-dentro)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como rodar](#como-rodar)
- [Testes](#testes)
- [Licença](#licença)

---

## A dor

Quem começa a cuidar da alimentação e a treinar esbarra sempre nos mesmos problemas:

- **Não sabe quanto comer.** Calorias, proteína, carboidrato: de onde sai esse número para o _meu_ corpo e o _meu_ objetivo?
- **Registrar cansa.** Nos contadores de calorias comuns, você busca e digita cada alimento, todo dia, em gramas. Em uma semana a pessoa desiste.
- **Dieta e treino ficam separados.** Um app para a comida, outro para o treino, uma planilha para o peso. Ninguém vê o todo.
- **A informação confunde.** Cada vídeo diz uma coisa, e quem não entende do assunto não tem a quem perguntar.

Quem já entende sofre com o mesmo atrito: perde tempo registrando, em vez de só seguir o plano.

## A ideia

**Planeje uma vez, marque no dia.**

1. Você monta a dieta e a rotina de treino da semana uma vez, sozinho ou com o coach.
2. No dia, só marca: "Comi" em cada item da refeição e "Fiz" em cada exercício. Um toque.
3. O app soma tudo e mostra quanto falta para a meta: calorias, macros, peso, volume de treino e recordes.

O planejado nunca conta sozinho. Só entra no total o que você marcou como feito, então os números mostram o que aconteceu de verdade.

Para quem **não entende nada**, o app calcula as metas a partir do perfil, e o coach com IA monta a dieta e o treino, responde dúvidas e ensina. Para quem **já entende**, tudo é editável: porções, séries com cargas diferentes, exercícios próprios.

---

## O produto, tela por tela

> Os prints usam uma conta de teste com dados fictícios.

### 1. Começo: o app descobre a sua meta

O cadastro tem 5 etapas curtas: dados pessoais, medidas, rotina e exercícios, objetivo e, por fim, as metas calculadas para você.

| Cadastro                                          | Objetivo                                                                          | Metas calculadas                                                   |
| ------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Cadastro](docs/screenshots/mobile-cadastro.png) | ![Onboarding, etapa do objetivo](docs/screenshots/mobile-onboarding-objetivo.png) | ![Onboarding, metas](docs/screenshots/mobile-onboarding-metas.png) |

Os objetivos são perder gordura, ganhar massa, recomposição corporal, desempenho e manter. Com um peso-alvo, o app estima em quantas semanas você chega lá.

### 2. Hoje: quanto falta

A primeira tela responde à pergunta do dia: quanto já comi e quanto falta. Mostra as calorias contra a meta, proteína, carboidrato e gordura, e o resumo de cada refeição. O peso do dia fica a um toque.

![Tela Hoje no desktop](docs/screenshots/desktop-hoje.png)

### 3. Refeições do dia: marcar com um toque

A dieta do dia vira uma lista de marcar. Tocou em "Comi", o item entra no total. Se comeu algo fora do plano, você adiciona como extra. A porção pode ser ajustada quando você comeu mais ou menos.

![Refeições do dia](docs/screenshots/desktop-refeicoes.png)

### 4. Minha dieta: o plano da semana

Cada dia da semana tem café, almoço, lanche e jantar. O total planejado aparece contra a meta, e dá para copiar um dia para os outros.

![Dieta da semana](docs/screenshots/desktop-dieta.png)

### 5. Alimentos: medidas de casa, números de referência

A base tem 597 alimentos da **TACO**, a tabela brasileira de composição de alimentos da UNICAMP, completada pelo USDA, e 116 medidas caseiras do IBGE. Você escolhe "2 unidades" ou "1 concha" em vez de pensar em gramas, e a porção aparece como uma conta: `[−] 1 [+] unidade = 150 kcal`.

![Detalhe do alimento](docs/screenshots/desktop-alimento.png)

### 6. Treino: rotina, dia e evolução

A **rotina** guarda os exercícios de cada dia da semana, com séries, repetições e carga. Cada série pode ter uma carga diferente, como na pirâmide ou no aquecimento. No **treino do dia**, "Fiz" registra as séries do plano. Dá para ajustar o que foi feito de verdade e somar exercícios fora do plano, inclusive um exercício novo digitado na hora.

| Treino do dia                                                | Rotina da semana                               |
| ------------------------------------------------------------ | ---------------------------------------------- |
| ![Treino do dia](docs/screenshots/desktop-treino-do-dia.png) | ![Rotina](docs/screenshots/desktop-rotina.png) |

O **histórico** mostra o volume da semana por grupo muscular, os treinos feitos e os recordes de carga de cada exercício.

![Histórico e recordes](docs/screenshots/desktop-historico.png)

### 7. Progresso: semana e mês

Mostra as calorias de cada dia contra a meta, a média de macros, vitaminas e minerais, e a evolução do peso.

| Semana                                                                | Mês                                                             |
| --------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Progresso da semana](docs/screenshots/desktop-progresso-semana.png) | ![Progresso do mês](docs/screenshots/desktop-progresso-mes.png) |

### 8. Coach IA: monta, registra e ensina

O coach está em todas as telas, por texto ou por voz. Ele:

- **monta a dieta e o treino** a partir das suas metas ("monta uma dieta de 2.200 kcal com comida simples");
- **registra o que você conta** ("almocei arroz, feijão e frango", "pesei 79,5", "fiz supino 3×10 com 60 kg");
- **responde dúvidas com fontes**, para quem quer aprender ("por que proteína importa para ganhar massa?").

Uma dieta proposta aparece num cartão: cada refeição com as calorias contra a sua fatia da meta, os alimentos com gramas, e P/C/G. **Nada muda até você responder "sim" ou tocar em "Aplicar".** Os registros são gravados na hora e têm "Desfazer".

![Coach com uma dieta proposta](docs/screenshots/desktop-coach.png)

| Coach no celular                                       | Perfil                                         |
| ------------------------------------------------------ | ---------------------------------------------- |
| ![Coach no celular](docs/screenshots/mobile-coach.png) | ![Perfil](docs/screenshots/desktop-perfil.png) |

### 9. Funciona sem internet

Na academia sem sinal, o app continua funcionando. Você vê a dieta e a rotina da semana, o dia, o histórico e o progresso. Também marca "Comi" e "Fiz" e registra séries. Os totais e o volume mudam na hora, e tudo é enviado em segundo plano quando a conexão volta. O app se instala no celular como um app comum, pelo botão "Instalar app" no Perfil.

### 10. Seus dados são seus

No Perfil você exporta todos os seus dados em JSON e pode apagar a conta. O coach não recebe seu nome nem seu e-mail.

---

## Tecnologias

### Por que um PWA

Publicar um app nas lojas (App Store e Google Play) é um processo pesado: contas pagas de desenvolvedor, revisão a cada versão, regras de cada loja e dois aplicativos para manter. Para validar o produto rápido, o Nutrilift foi feito como **PWA**: um site que se instala no celular como um app, abre em tela cheia, tem ícone na tela inicial e funciona sem internet. Uma versão nova chega a todo mundo assim que entra no ar, sem esperar aprovação.

O plano é, no futuro, transformar o Nutrilift num **app nativo em Kotlin Multiplatform**, com Android e iOS saindo do mesmo código. A versão web continua sendo a forma mais fácil de usar e testar o produto até lá.

### O que foi usado

| Camada    | Tecnologia                                                   | Por quê                                                                                  |
| --------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Framework | **SvelteKit 3** + **Svelte 5** (runes)                       | Servidor e interface no mesmo projeto. Os formulários funcionam mesmo sem JavaScript.    |
| Linguagem | **TypeScript**                                               | Tipos do banco até a tela.                                                               |
| Banco     | **SQLite** pelo `node:sqlite`, embutido no **Node 24**       | Sem servidor de banco e sem ORM: SQL direto e migrações numeradas.                       |
| Estilo    | **CSS puro** com variáveis                                   | Tema escuro próprio, sem framework de CSS. Fonte Archivo.                                |
| Gráficos  | **SVG feito à mão**                                          | Sem biblioteca de gráficos.                                                              |
| IA        | **Groq**, **Gemini** ou **Claude** (`@anthropic-ai/sdk`)     | O provedor é escolhido por variável de ambiente. O padrão é o Groq, que tem cota grátis. |
| HTTP      | **axios**                                                    | Um cliente só, com erros padronizados.                                                   |
| PWA       | Service worker nativo do SvelteKit + `manifest.webmanifest`  | Instalável e offline, sem dependência extra.                                             |
| Dados     | **TACO** (NEPA/UNICAMP), **USDA FoodData Central**, **IBGE** | Números de referência para comida brasileira, com medidas caseiras.                      |
| Testes    | **Vitest**, **Playwright**, **axe-core**                     | Unidade, ponta a ponta e acessibilidade (WCAG 2.1 AA).                                   |
| Qualidade | **ESLint**, **Prettier**, `svelte-check`                     | Lint, formatação e checagem de tipos.                                                    |
| Deploy    | `@sveltejs/adapter-node`                                     | Um processo Node: `node build`.                                                          |

Dependências de produção: só `axios` e `@anthropic-ai/sdk`.

---

## Como funciona por dentro

### Metas (`src/lib/services/metrics.ts`)

| Métrica               | Como é calculada                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Metabolismo basal     | Mifflin-St Jeor                                                                                                          |
| Gasto do dia a dia    | Basal × (fator − 1): sentado 1,4 · em pé 1,55 · trabalho braçal 1,75 (FAO/OMS)                                           |
| Gasto dos exercícios  | MET de cada modalidade e intensidade (Compendium 2024) × tempo × peso                                                    |
| Meta de calorias      | Perder: déficit de 0,5 a 1 % do peso por semana · ganhar: +150 a +500 kcal · recomposição: −10 % · nunca abaixo do basal |
| Proteína              | 1,6 a 2,2 g/kg conforme o objetivo (ISSN)                                                                                |
| Gordura e carboidrato | Gordura com 25 % das calorias; carboidrato com o restante                                                                |

### Coach IA (`src/lib/server/ai`, `coach.ts`, `coachTools.ts`)

O coach segue o padrão de **portas e adaptadores**. A porta (`provider.ts`) define uma função só, `complete(prompt, mensagens)`. Cada provedor (Gemini, Groq, Claude) é um adaptador. Cada chave preenchida no `.env` libera os modelos daquele provedor num seletor dentro do chat. Se o modelo escolhido falhar (limite de uso, fora do ar, chave inválida), o coach tenta o próximo provedor com chave, na ordem Gemini → Groq → Claude. Sem outro provedor, a mensagem diz que o coach não está disponível agora.

Cada pergunta passa por até duas chamadas curtas, para caber na cota gratuita:

```
pergunta ──► 1ª chamada (pode pesquisar na web)
             o modelo devolve JSON: { reply, sources, actions }
             com os alimentos pelo nome: "peito de frango grelhado", 150 g
          ──► o app busca cada nome na base (até 6 candidatos)
          ──► 2ª chamada, só se houver dúvida: "qual destes é o alimento?"
          ──► o código ajusta as porções à fatia da meta de cada refeição,
              calcula calorias e macros com os números da TACO e valida tudo
          ──► registro (comi, pesei, treinei): grava na hora, com "Desfazer"
              plano (dieta, treino, perfil): cartão com "Aplicar" / "Descartar"
```

- **O modelo nunca escreve números de calorias.** Ele escolhe os alimentos, e o código calcula com a base. Nenhum valor é inventado.
- **"sim" e "não" não gastam cota.** O app reconhece a resposta curta e aplica ou descarta o plano sem chamar a IA.
- **Desfazer é seguro.** O app guarda as linhas antes e depois de cada mudança e só desfaz se você não mexeu nelas depois.
- **Limites.** São 30 perguntas por usuário a cada 24 h. Quando o provedor atinge a cota, a mensagem diz em quantos minutos tentar de novo.

### Offline (`src/service-worker`, `src/lib/state/offline.svelte.ts`)

- **Cache:** o service worker guarda os arquivos do app (cache primeiro) e as páginas e os dados (rede primeiro, com cópia no cache). Online, o app pré-carrega as telas principais: o dia, a dieta e a rotina dos 7 dias, o histórico e o progresso.
- **Fila de ações:** "Comi", "Fiz" e "Adicionar série" vão para uma fila no `localStorage`. Hoje, Refeições e Treino do dia recalculam os totais no navegador com a fila aplicada, usando as mesmas funções puras do servidor (`dayChecklist`, `sumItems`, `dayTraining`).
- **Envio:** a fila é enviada em ordem e em segundo plano. Se falhar com sinal fraco, o app tenta de novo a cada 15 s. Cada série leva um id gerado no aparelho (`client_id`), então um reenvio nunca duplica a série.

### Segurança

- Senha com `scrypt` e sal aleatório. A sessão fica num cookie `httpOnly`, e o banco guarda só o hash do token.
- Toda consulta filtra pelo usuário da sessão, nunca por um id vindo do formulário.
- Limite de tentativas de login e proteção CSRF nativa do SvelteKit.
- Chaves de API só no servidor (`.env`, fora do git).

---

## Estrutura de pastas

```
nutrilift/
├── agents/spec/nutrilift-spec.md   especificação completa: regras, telas, banco
├── data/                           fontes da base de alimentos (TACO, USDA, IBGE)
├── docs/screenshots/               prints deste README
├── e2e/smoke.test.ts               teste de ponta a ponta (Playwright + axe)
├── scripts/                        geração da base de alimentos e dos ícones
├── static/                         ícones do PWA, logos, manifest
└── src/
    ├── hooks.server.ts             sessão e proteção das rotas
    ├── service-worker/             cache offline
    ├── routes/                     uma pasta por endereço
    │   ├── cadastro/ login/ onboarding/
    │   ├── api/foods/              busca de alimentos (JSON)
    │   └── (app)/                  área logada
    │       ├── +page.svelte        Hoje
    │       ├── refeicoes/[data]/   refeições do dia
    │       ├── dieta/              dieta da semana
    │       ├── alimentos/[code]/   detalhe do alimento e porção
    │       ├── treinos/            dia/[data], rotina, historico, [id]
    │       ├── progresso/          semana e mês
    │       ├── perfil/             dados, metas, exportar, apagar conta
    │       └── coach/              chat com a IA
    └── lib/
        ├── components/ui/          peças genéricas (abas, folha, navegação, botão de marcar)
        ├── components/features/    peças do produto (refeições, gráficos, chat, cartão de dieta)
        ├── services/               regras puras e testadas: metas, nutrição, treino
        ├── state/                  estado do navegador: fila offline, instalação do app
        ├── utils/                  datas, formatação, busca sem acento
        └── server/                 só roda no servidor
            ├── db/                 conexão, migrações SQL numeradas, consultas
            ├── ai/                 porta, adaptadores (Groq, Gemini, Claude) e prompt
            ├── coach.ts            fluxo de uma pergunta ao coach
            ├── coachTools.ts       validação, porções, gravação e desfazer
            ├── http.ts             cliente HTTP com erros padronizados
            └── auth.ts             senha e sessão
```

As dependências seguem uma direção só: `routes → components → services → server`. O SvelteKit impede que código de `server/` chegue ao navegador.

---

## Como rodar

Requisito: **Node 24 ou mais novo**.

```bash
npm install
cp .env.example .env     # edite se for usar o coach
npm run dev              # http://localhost:5173
```

O banco (`data/nutrilift.db`) é criado na primeira execução. As migrações e a carga dos alimentos rodam sozinhas.

### Variáveis de ambiente

| Variável            | Para quê                                             |
| ------------------- | ---------------------------------------------------- |
| `GEMINI_API_KEY`    | chave do Gemini; libera os modelos Gemini no chat    |
| `GROQ_API_KEY`      | chave do Groq; libera os modelos do Groq no chat     |
| `ANTHROPIC_API_KEY` | chave da Anthropic; libera os modelos Claude no chat |
| `FDC_API_KEY`       | chave do USDA, só para regenerar a base de alimentos |
| `DATABASE_PATH`     | caminho do banco (padrão `data/nutrilift.db`)        |

Sem nenhuma chave de IA, o coach fica desligado e todo o resto do app funciona normalmente.

### Scripts

| Comando                        | O que faz                                         |
| ------------------------------ | ------------------------------------------------- |
| `npm run dev`                  | servidor de desenvolvimento                       |
| `npm run build` e `node build` | build de produção                                 |
| `npm run check`                | checagem de tipos                                 |
| `npm run lint`                 | Prettier e ESLint                                 |
| `npm test`                     | testes unitários                                  |
| `npm run test:e2e`             | teste de ponta a ponta                            |
| `npm run foods:build`          | regenera a carga de alimentos a partir de `data/` |

---

## Testes

- **84 testes unitários (Vitest)**, num banco em memória: fórmulas de metas, porções, dieta marcada, treino, fila offline, migrações, cliente HTTP, adaptadores de IA com API falsa e o fluxo completo do coach (pedido, escolha do alimento, confirmação, desfazer, privacidade).
- **Um teste de ponta a ponta (Playwright)** no build de produção: cadastro → onboarding → busca → refeição → dieta → treino → coach → offline, inclusive marcar e criar séries sem internet e conferir o envio depois. Ele roda a auditoria de acessibilidade **axe (WCAG 2.1 AA) em cada tela**, falha com qualquer violação e confere que nenhuma tela rola para o lado em 320 px.

---

## Licença

[GPL-3.0](LICENSE). Dados da TACO © NEPA/UNICAMP; USDA FoodData Central (domínio público); medidas caseiras do IBGE (POF 2008-2009).
