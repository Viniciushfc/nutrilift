# Nutrilift

App web instalável (PWA) para quem treina e quer comer de acordo com o objetivo. Você monta a dieta e a rotina de treino da semana, marca o que comeu e o que treinou, e acompanha calorias, macros, peso e carga. Um coach com IA monta dietas e treinos com números da tabela TACO e só grava quando você confirma.

Feito em SvelteKit e SQLite, sem ORM, sem biblioteca de gráficos e sem framework de CSS.

<p>
  <img src="docs/screenshots/mobile-hoje.png" width="230" alt="Tela Hoje no celular: calorias do dia, macros e refeições">
  <img src="docs/screenshots/mobile-refeicoes.png" width="230" alt="Refeições do dia no celular, com itens da dieta para marcar">
  <img src="docs/screenshots/mobile-treino-do-dia.png" width="230" alt="Treino do dia no celular, com exercícios e séries feitas">
</p>

![Tela Hoje no desktop](docs/screenshots/desktop-hoje.png)

---

## Sumário

- [O que o app faz](#o-que-o-app-faz)
- [Telas](#telas)
- [Como funciona](#como-funciona)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como rodar](#como-rodar)
- [Testes](#testes)
- [Review do produto](#review-do-produto)
- [Licença](#licença)

---

## O que o app faz

| Área                  | O que você faz                                                                                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Perfil e metas**    | Cadastro em 5 etapas. O app calcula IMC, TMB, gasto diário e a meta de calorias e macros pelo objetivo (perder gordura, ganhar massa, recomposição, desempenho, manter), com ritmo e peso-alvo.          |
| **Dieta da semana**   | Monta o plano de cada dia da semana por refeição (café, almoço, lanche, jantar) e copia de um dia para outros.                                                                                           |
| **Refeições do dia**  | A dieta do dia aparece como lista de marcar: só o que você marca como comido entra no total. O que comeu fora do plano entra como extra.                                                                 |
| **Base de alimentos** | 597 alimentos da TACO (UNICAMP), complementados pelo USDA, com 116 medidas caseiras do IBGE ("1 unidade = 50 g").                                                                                        |
| **Treino**            | Rotina semanal com séries, repetições e carga próprias (pirâmide, aquecimento). No treino do dia, "Fiz" registra as séries; dá para ajustar o que foi feito de verdade e somar exercícios fora do plano. |
| **Progresso**         | Calorias por dia na semana ou no mês contra a meta, média de macros, vitaminas e minerais, peso, volume por grupo muscular e recordes de carga.                                                          |
| **Coach IA**          | Chat em todas as telas, com voz. Monta dieta e treino, registra o que você conta ("almocei arroz e frango") e responde dúvidas com fontes. Planos esperam o seu "sim"; tudo tem "Desfazer".              |
| **Privacidade**       | Exportar os dados (JSON) e apagar a conta. O coach não recebe nome nem e-mail.                                                                                                                           |

---

## Telas

### Começo

| Cadastro                                          | Objetivo                                                                          | Metas calculadas                                                   |
| ------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Cadastro](docs/screenshots/mobile-cadastro.png) | ![Onboarding, etapa do objetivo](docs/screenshots/mobile-onboarding-objetivo.png) | ![Onboarding, metas](docs/screenshots/mobile-onboarding-metas.png) |

### Alimentação

**Refeições do dia:** resumo fixo à esquerda e as refeições em cartões. Cada item da dieta tem o botão "comi".

![Refeições do dia](docs/screenshots/desktop-refeicoes.png)

**Minha dieta:** o plano de cada dia da semana.

![Dieta da semana](docs/screenshots/desktop-dieta.png)

**Detalhe do alimento:** a porção como uma conta (`[−] 1 [+] unidade = 150 kcal`), em medida caseira ou em gramas.

![Detalhe do alimento](docs/screenshots/desktop-alimento.png)

### Treino

| Treino do dia                                                | Rotina da semana                               |
| ------------------------------------------------------------ | ---------------------------------------------- |
| ![Treino do dia](docs/screenshots/desktop-treino-do-dia.png) | ![Rotina](docs/screenshots/desktop-rotina.png) |

![Histórico e recordes](docs/screenshots/desktop-historico.png)

### Progresso

| Semana                                                                | Mês                                                             |
| --------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Progresso da semana](docs/screenshots/desktop-progresso-semana.png) | ![Progresso do mês](docs/screenshots/desktop-progresso-mes.png) |

### Coach IA e perfil

O coach propõe a dieta num cartão: cada refeição com as kcal contra a fatia da meta, os alimentos com gramas e kcal, e P/C/G. Nada muda até você tocar em "Aplicar" ou responder "sim".

![Coach com uma dieta proposta](docs/screenshots/desktop-coach.png)

| Coach no celular                                       | Perfil                                         |
| ------------------------------------------------------ | ---------------------------------------------- |
| ![Coach no celular](docs/screenshots/mobile-coach.png) | ![Perfil](docs/screenshots/desktop-perfil.png) |

> Os prints usam uma conta de teste com dados fictícios.

---

## Como funciona

### O dia a dia

1. **Planeje uma vez:** monte a dieta e a rotina da semana, à mão ou pedindo ao coach.
2. **Marque no dia:** em Refeições, toque em "comi" em cada item. No Treino, toque em "Fiz" em cada exercício.
3. **Acompanhe:** a tela Hoje mostra quanto falta para a meta. Progresso mostra a semana e o mês.

O planejado nunca conta sozinho. Só entra nos totais, no volume e nos recordes o que você marcou como feito.

### Cálculos (`src/lib/services/metrics.ts`)

| Métrica               | Fórmula                                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| TMB                   | Mifflin-St Jeor                                                                                                        |
| Gasto do dia a dia    | TMB × (fator − 1): sentado 1,4 · em pé 1,55 · trabalho braçal 1,75 (FAO/OMS)                                           |
| Gasto dos exercícios  | MET por modalidade e intensidade (Compendium 2024) × tempo × peso                                                      |
| Meta de calorias      | Perder: déficit de 0,5 a 1 % do peso por semana · ganhar: +150 a +500 kcal · recomposição: −10 % · nunca abaixo da TMB |
| Proteína              | 1,6 a 2,2 g/kg conforme o objetivo (ISSN)                                                                              |
| Gordura e carboidrato | gordura 25 % das kcal; carboidrato com o restante                                                                      |

### Coach IA (`src/lib/server/ai`, `coach.ts`, `coachTools.ts`)

O coach segue o padrão de portas e adaptadores. A porta (`provider.ts`) define uma função, `complete(prompt, mensagens)`. Os adaptadores falam com **Groq**, **Gemini** ou **Claude**, e o provedor é escolhido pela variável `AI_PROVIDER`.

Cada pergunta passa por duas chamadas curtas, para caber na cota gratuita do Groq:

```
pergunta ──► 1ª chamada (pode pesquisar na web)
             o modelo devolve JSON: { reply, sources, actions }
             com os alimentos pelo nome: "peito de frango grelhado", 150 g
          ──► o app busca cada nome no banco (até 6 candidatos)
          ──► 2ª chamada, só se houver dúvida: "qual destes é o alimento?"
          ──► o código ajusta as porções à fatia da meta de cada refeição,
              calcula kcal e macros com os números da TACO e valida tudo
          ──► registro (comi, pesei, treinei): grava na hora, com "Desfazer"
              plano (dieta, treino, perfil): cartão com "Aplicar" / "Descartar"
```

- **O modelo nunca escreve números de calorias.** Os números vêm do banco, então não há valor inventado.
- **"sim" e "não" não gastam cota:** o próprio app reconhece a resposta curta e aplica ou descarta o plano.
- **Desfazer é seguro:** ao gravar, o app guarda as linhas antes e depois da mudança. Ele só desfaz se você não mexeu nelas depois.
- **Limites:** 30 perguntas por usuário a cada 24 h. Quando o provedor atinge a cota, a mensagem diz quantos minutos esperar.

### Offline e instalação

Um service worker nativo guarda o app, e o app pré-carrega Hoje, as refeições e o treino do dia, a dieta e a rotina da semana, o histórico de treinos e o Progresso. Sem internet, você vê tudo isso, marca "Comi" e "Fiz" e registra séries no treino do dia: tudo fica no aparelho, os totais, as metas e o volume são recalculados na hora, e o envio acontece em segundo plano assim que a conexão permite, mesmo com sinal fraco. Histórico e recordes se atualizam depois do envio. Adicionar alimentos, editar porções e séries, mudar a rotina, registrar peso e o coach precisam de internet. O Perfil tem o botão "Instalar app", com o caminho certo para cada aparelho.

### Segurança

- Senha com `scrypt` e sal aleatório. Sessão em cookie `httpOnly`, e o banco guarda só o hash do token.
- Toda consulta filtra pelo usuário da sessão, nunca por um id vindo do formulário.
- Limite de tentativas de login.
- Proteção CSRF nativa do SvelteKit.
- Chaves só no servidor (`.env`, fora do git).

---

## Estrutura do projeto

```
nutrilift/
├── agents/spec/nutrilift-spec.md   especificação completa (regras, telas, banco)
├── data/                           fontes da base de alimentos (TACO, USDA, IBGE)
├── docs/screenshots/               prints deste README
├── e2e/smoke.test.ts               teste de ponta a ponta (Playwright + axe)
├── scripts/                        geração da base de alimentos e dos ícones
├── static/                         ícones do PWA, logos, manifest
└── src/
    ├── hooks.server.ts             sessão e proteção das rotas
    ├── service-worker/             cache offline
    ├── routes/                     uma pasta por URL
    │   ├── cadastro/ login/ onboarding/
    │   ├── api/foods/              busca de alimentos (JSON)
    │   └── (app)/                  área logada
    │       ├── +page.svelte        Hoje
    │       ├── refeicoes/[data]/   refeições do dia
    │       ├── dieta/              dieta da semana
    │       ├── alimentos/[code]/   detalhe e porção
    │       ├── treinos/            dia/[data], rotina, historico, [id]
    │       ├── progresso/          semana e mês
    │       ├── perfil/             dados, metas, exportar, apagar
    │       └── coach/              chat com IA
    └── lib/
        ├── components/ui/          peças genéricas (abas, folha, navegação)
        ├── components/features/    peças do domínio (lista de refeições, gráficos, chat)
        ├── services/               regras puras e testadas (metas, nutrição, treino)
        ├── utils/                  datas, formatação, busca sem acento
        └── server/
            ├── db/                 conexão, migrações SQL numeradas, consultas
            ├── ai/                 porta e adaptadores (Groq, Gemini, Claude)
            ├── coach.ts            fluxo da pergunta
            ├── coachTools.ts       validação, porções, gravação e desfazer
            ├── http.ts             cliente HTTP com erros padronizados
            └── auth.ts             senha e sessão
```

As dependências seguem uma direção só: `routes → components → services → server`. O SvelteKit impede que código de `server/` chegue ao navegador.

**Stack:** SvelteKit 3 · Svelte 5 · TypeScript · SQLite pelo `node:sqlite` embutido no Node 24 · CSS puro com variáveis · Vitest · Playwright. Dependências de produção: só `axios` e `@anthropic-ai/sdk`.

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

| Variável        | Para quê                                                          |
| --------------- | ----------------------------------------------------------------- |
| `AI_PROVIDER`   | `none` (padrão, coach desligado), `groq`, `gemini` ou `anthropic` |
| `AI_API_KEY`    | chave do provedor (obrigatória para Groq e Gemini)                |
| `AI_MODEL`      | modelo; vazio usa o padrão do provedor                            |
| `FDC_API_KEY`   | chave do USDA, só para regenerar a base de alimentos              |
| `DATABASE_PATH` | caminho do banco (padrão `data/nutrilift.db`)                     |

Sem coach configurado, todo o resto do app funciona normalmente.

### Scripts

| Comando                        | O que faz                                         |
| ------------------------------ | ------------------------------------------------- |
| `npm run dev`                  | servidor de desenvolvimento                       |
| `npm run build` e `node build` | build de produção (adapter-node)                  |
| `npm run check`                | checagem de tipos                                 |
| `npm run lint`                 | Prettier e ESLint                                 |
| `npm test`                     | testes unitários                                  |
| `npm run test:e2e`             | teste de ponta a ponta                            |
| `npm run foods:build`          | regenera a carga de alimentos a partir de `data/` |

---

## Testes

- **79 testes unitários (Vitest)**, rodando num banco em memória: fórmulas de metas, porções, dieta marcada, treino, migrações, cliente HTTP, adaptadores de IA (com API falsa) e o fluxo completo do coach (pedido, escolha do alimento, confirmação, desfazer, privacidade).
- **Teste de ponta a ponta (Playwright):** cadastro → onboarding → busca → refeição → progresso → dieta → treino → offline, com auditoria de acessibilidade **axe (WCAG 2.1 AA) em cada tela**. O teste falha com qualquer violação e confere que não há rolagem lateral em 320 px.

---

## Review do produto

Uma avaliação honesta de onde o produto está.

### O que funciona bem

- **Planejar uma vez, marcar no dia.** Esta é a ideia central e a mais forte. Em vez de buscar e digitar cada alimento todo dia, como na maioria dos contadores de calorias, você marca a dieta que já montou. Registrar uma refeição leva um toque.
- **Números confiáveis.** Tudo vem da TACO, a tabela brasileira de referência, e não de cadastro feito por usuários. O coach também não inventa valores: o modelo escolhe os alimentos e o código calcula.
- **Comida brasileira de verdade, com medidas caseiras.** "1 pão francês", "1 concha de feijão" em vez de só gramas faz diferença no dia a dia.
- **Coach que age, mas pede licença.** Ele monta a dieta e o treino por você. Os planos esperam o "sim", os registros têm "Desfazer", e o desfazer se recusa a apagar algo que você editou depois. É um bom equilíbrio entre automação e controle.
- **Treino sério.** Séries com cargas diferentes (pirâmide), "Fiz" com um toque, ajuste do que foi feito de verdade, volume por grupo e recordes. Atende quem faz musculação.
- **Desktop e celular de verdade.** Não é o layout do celular esticado: no desktop há quadro da semana, cartões em grade e colunas fixas.
- **Acessibilidade testada a cada mudança** (axe no e2e), funcionando sem JavaScript nos formulários principais.
- **Leve:** duas dependências de produção, SQLite embutido, sem ORM. Fácil de hospedar e de entender.

### Problemas encontrados ao gerar os prints

1. **Alimentos sem valores aparecem com "—" nas listas.** Alguns itens da TACO não têm todos os nutrientes medidos. "Leite, de vaca, integral" não tem nenhum, e "Azeite" mostra "P — · C —". O detalhe do alimento já escreve "não informado", mas nas refeições o total do dia fica menor sem aviso. _Sugestão:_ esconder da busca os alimentos sem calorias e avisar no total quando faltar algum valor.
2. **O botão flutuante "Coach" cobre o fim das listas no desktop.** Em Progresso, ele fica em cima do valor de Fósforo na tabela de vitaminas. _Sugestão:_ dar ao conteúdo um espaço no fim da página do tamanho do botão.
3. **Nomes longos de exercício são cortados no quadro da semana** da Rotina ("Desenvolvimento com ha…"), sem reticências. _Sugestão:_ `text-overflow: ellipsis` e o nome completo no `title`.
4. **Nomes da TACO são técnicos** ("Ovo, de galinha, inteiro, cozido/10minutos"). O cartão do coach já destaca o nome principal ("**Ovo**, de galinha…"); as outras telas ainda não. _Sugestão:_ usar o mesmo destaque em Refeições e Dieta.
5. **A spec ficou para trás em dois pontos da seção do coach:** ainda mostra a interface antiga com ferramentas e diz que o histórico envia 20 mensagens (hoje são 2).

### Riscos e limites

- **O coach depende da cota gratuita do Groq** (200 mil tokens por dia, dividida com outro projeto que usa a mesma chave). Com uso real, a cota acaba no meio do dia. Uma chave própria ou um plano pago resolve.
- **Vários servidores ao mesmo tempo ainda não funcionam.** O limite de tentativas de login fica na memória do processo, e o SQLite pede um servidor só. Isso está marcado no código e serve bem a um servidor único.
- **Offline é só leitura.** Registrar refeição sem internet ainda não funciona.
- **Sem leitor de código de barras** e sem integração com relógios. Esses são os pedidos mais comuns nesse tipo de app.

### Próximos passos sugeridos

1. Corrigir os itens 1 a 4 acima (são pequenos).
2. Registro offline com fila de sincronização.
3. Sugestões do coach a partir do histórico ("você ficou abaixo da proteína 4 dias seguidos").
4. Leitor de código de barras para industrializados, que a TACO não cobre.

---

## Licença

[GPL-3.0](LICENSE). Dados da TACO © NEPA/UNICAMP; USDA FoodData Central (domínio público); medidas caseiras do IBGE (POF 2008-2009).
