# Nutrilift — Spec de Desenvolvimento

> Versão 1.0 · 2026-12-04 · Status: implementada (F0–F5 concluídas). Pendente: revisão humana dos itens USDA (§5.2).
> App: **Nutrilift** · Projeto: `nutrilift` · Licença: GPL-3.0

---

## 1. Visão & escopo do MVP

Nutrilift é um PWA (mobile-first, com layout desktop) para **gestão alimentar e treino de academia**.

O MVP entrega:

1. **Perfil** do usuário com IMC, TMB (taxa metabólica basal), gasto diário estimado e meta calórica/macros de acordo com o objetivo (perder gordura, manter, ganhar massa, recomposição, desempenho; com ritmo e peso-alvo).
2. **Registro de refeições** usando a tabela brasileira TACO, complementada pelo USDA FoodData Central, com:
   calorias (kcal), proteínas, carboidratos, gorduras totais e saturadas, fibras, sódio, vitaminas e minerais.
3. **Estatísticas** de consumo **diárias, semanais e mensais** comparadas à meta.
4. **Rotina de treino semanal** (exercícios por dia da semana, do catálogo ou personalizados) em que se marca o que foi feito, mais séries fora do plano no dia, com histórico e volume semanal.
5. **Coach IA** (plugável) que aconselha e sugere alimentos coerentes com a dieta e o objetivo.

**Fora do MVP:** rede social, integração com wearables, leitor de código de barras, notificações push, planos de treino prontos (o usuário monta o próprio).

---

## 2. Stack

| Camada     | Escolha                                                                     | Motivo                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | SvelteKit 3 + Svelte 5 (runes) + TypeScript                                 | SSR + form actions + file-based routing                                                                                                  |
| Adapter    | `@sveltejs/adapter-node`                                                    | Servidor Node próprio (necessário para SQLite)                                                                                           |
| Banco      | **SQLite via `node:sqlite`** (embutido no Node ≥ 22.5; projeto usa Node 24) | Zero dependência, SQL puro                                                                                                               |
| ORM        | **Nenhum**                                                                  | Domínio pequeno; SQL direto + tipos TS escritos à mão bastam. Um ORM traria uma camada extra para aprender e depurar sem ganho real aqui |
| Migrations | Arquivos `.sql` numerados + runner de ~30 linhas                            | Sem ferramenta externa                                                                                                                   |
| Auth       | Sessão em cookie `httpOnly` + senha com `node:crypto` `scrypt`              | Sem lib de auth                                                                                                                          |
| PWA        | Service worker nativo do SvelteKit + `static/manifest.webmanifest`          | Zero dependência                                                                                                                         |
| Estilo     | CSS puro com custom properties (tokens)                                     | Sem framework CSS                                                                                                                        |
| Testes     | Vitest (unitário) + Playwright (smoke e2e + axe, a partir da F5)            |                                                                                                                                          |

---

## 3. Arquitetura

Princípios (definidos pelo projeto):

- **File-based routing**: `src/routes/` segue a convenção do SvelteKit (pastas = URLs).
- **Arquitetura em camadas**: em `$lib`, `components/` (apresentação) → `state/` (estado) → `services/` (lógica) → `server/` (dados).
- **Separação por tipo**: pastas por tipo de arquivo (componentes, serviços, utils), não por funcionalidade.
- **UI vs. features**: componentes genéricos "burros" (`components/ui`) separados dos componentes de domínio (`components/features`).

Regra de dependência: `routes → components → state → services → server`. Nada em `components/` ou `state/` importa de `server/` (o SvelteKit já bloqueia `$lib/server` no cliente).

```
nutrilift/
├── agents/
│   └── spec/                     ← esta spec
├── data/
│   ├── taco.csv                  ← TACO extraída do PDF oficial (ver §5.1)
│   ├── food-units.csv            ← medidas caseiras do IBGE (ver §5.3)
│   ├── usda-terms.txt            ← termo em inglês ; nome pt-BR ; grupo
│   ├── usda-curated.json         ← candidatos USDA, revisados à mão (ver §5.2)
│   └── usda-foods.json           ← nutrientes dos itens revisados
├── scripts/
│   ├── taco-extract.py           ← PDF da TACO → data/taco.csv
│   ├── usda-import.ts            ← candidates | fetch
│   ├── foods-build.ts            ← taco.csv + usda-foods.json → src/lib/server/db/foods.sql
├── src/
│   ├── app.html · app.css · app.d.ts
│   ├── hooks.server.ts           ← carrega sessão → event.locals.user
│   ├── lib/
│   │   ├── components/
│   │   │   ├── ui/               Button, Card, Input, Select, ProgressRing, ProgressBar,
│   │   │   │                     BottomNav, Sidebar, Fab, Sheet, EmptyState
│   │   │   └── features/         FoodSearch, FoodNutrients, MealCard, MacroSummary,
│   │   │                         PeriodStats, WorkoutLog, ExercisePicker, ChatCoach
│   │   ├── state/                *.svelte.ts (runes): ui.svelte.ts, mealDraft.svelte.ts
│   │   ├── services/
│   │   │   ├── metrics.ts        IMC, TMB, TDEE, metas (puro, testável)
│   │   │   ├── nutrition.ts      escalar por gramas, somar itens, % da meta (puro)
│   │   ├── server/
│   │   │   ├── db/
│   │   │   │   ├── db.ts         conexão única DatabaseSync + PRAGMAs + migrations + carga
│   │   │   │   ├── migrations/   001_init.sql, 002_meta.sql, …
│   │   │   │   ├── foods.sql     carga de alimentos gerada (UPSERT), aplicada se o hash mudar
│   │   │   │   └── queries/      users.ts, foods.ts, meals.ts, diet.ts, stats.ts, workouts.ts, workoutPlan.ts
│   │   │   ├── ai/               provider.ts, prompt.ts, anthropic.ts, index.ts (getProvider)
│   │   │   ├── coach.ts          contexto do usuário + limite + histórico (§8)
│   │   │   └── auth.ts           hash/verify senha, criar/validar/encerrar sessão
│   │   ├── types.ts              tipos de domínio compartilhados
│   │   └── utils/                datas (ISO, semana/mês), formatação pt-BR
│   └── routes/
│       ├── +layout.svelte        shell: BottomNav (mobile) / Sidebar (desktop)
│       ├── login/ · cadastro/
│       ├── onboarding/           coleta dados do perfil (1ª vez)
│       └── (app)/                grupo protegido (redirect se sem sessão)
│           ├── +page.svelte      "Hoje" (dashboard)
│           ├── alimentos/        busca + [code]/ detalhe
│           ├── refeicoes/        [data]/ refeições do dia
│           ├── treinos/          → dia/[data] (marcar a rotina + extras), rotina/, historico/, [id]/
│           ├── progresso/        estatísticas dia/semana/mês + peso
│           ├── perfil/           dados, objetivo, métricas, exportar/apagar conta
│           └── coach/            chat IA
│       └── api/
│           └── foods/+server.ts  GET ?q= (busca usada pelo FoodSearch)
└── static/                       ícones PWA, logos
```

Mutations usam **form actions** (progressive enhancement); `api/` só para o que é chamado via `fetch` (busca incremental).

---

## 4. Modelo de dados (SQL)

`db.ts` executa: `PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`

```sql
-- 001_init.sql
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,            -- scrypt: salt:hash (hex)
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,            -- sha256 do token do cookie
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE profiles (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  sex            TEXT NOT NULL CHECK (sex IN ('M','F')),
  birth_date     TEXT NOT NULL,           -- YYYY-MM-DD
  height_cm      REAL NOT NULL CHECK (height_cm BETWEEN 100 AND 250),
  daily_activity TEXT NOT NULL CHECK (daily_activity IN ('sitting','standing','manual')), -- fora do exercício
  activities     TEXT NOT NULL DEFAULT '[]'  -- JSON: [{modality, per_week 1–14, minutes 10–300, intensity}], até 10
                 CHECK (json_valid(activities) AND json_array_length(activities) <= 10),
  goal           TEXT NOT NULL CHECK (goal IN ('lose','maintain','gain','recomp','performance')),
  goal_pace      TEXT NOT NULL DEFAULT 'moderate' CHECK (goal_pace IN ('slow','moderate','fast')),
  target_weight_kg REAL CHECK (target_weight_kg BETWEEN 25 AND 400), -- opcional
  timezone       TEXT NOT NULL DEFAULT 'America/Sao_Paulo', -- IANA, capturado no onboarding
  kcal_override  INTEGER                  -- meta manual opcional
);

CREATE TABLE weight_logs (
  id        INTEGER PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  weight_kg REAL NOT NULL CHECK (weight_kg BETWEEN 25 AND 400),
  UNIQUE (user_id, date)
);
-- peso atual = último weight_log (sem coluna duplicada em profiles)

CREATE TABLE foods (
  code       TEXT PRIMARY KEY,            -- TACO-1, USDA-173178
  name       TEXT NOT NULL,
  search_name TEXT NOT NULL,             -- minúsculo e sem acento (preenchido no import)
  food_group TEXT NOT NULL,
  -- todos por 100 g de parte comestível; NULL = não informado; 0 = traço ("tr")
  kcal       REAL, protein_g REAL, carbs_g REAL, fat_g REAL,
  sat_fat_g  REAL, fiber_g REAL, sodium_mg REAL,
  micros     TEXT NOT NULL DEFAULT '{}'   -- JSON: {"calcio_mg":7.16,"vit_c_mg":7.32,…}
);
CREATE INDEX foods_search ON foods(search_name);

CREATE TABLE meals (
  id      INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT NOT NULL,                  -- YYYY-MM-DD (fuso do usuário)
  type    TEXT NOT NULL CHECK (type IN ('breakfast','lunch','dinner','snack')),
  UNIQUE (user_id, date, type)
);

CREATE TABLE meal_items (
  id        INTEGER PRIMARY KEY,
  meal_id   INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_code TEXT NOT NULL REFERENCES foods(code),
  grams     REAL NOT NULL CHECK (grams > 0 AND grams <= 5000),
  unit      TEXT,                            -- como foi informado: 'unidade' (NULL = em gramas)
  qty       REAL                             -- 5 (unidades); grams = qty × food_units.grams
);

-- dieta: o plano de cada dia da semana (migração 007); 1 = segunda … 7 = domingo
CREATE TABLE diet_items (
  id        INTEGER PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday   INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  type      TEXT NOT NULL CHECK (type IN ('breakfast','lunch','dinner','snack')),
  food_code TEXT NOT NULL REFERENCES foods(code),
  grams     REAL NOT NULL CHECK (grams > 0 AND grams <= 5000),
  unit      TEXT,
  qty       REAL
);
-- marcar "comi" copia o item da dieta para meal_items, ligado por diet_item_id (extras do dia: NULL).
-- Apagar o item da dieta não apaga o que já foi comido (ON DELETE SET NULL: vira extra no histórico).
ALTER TABLE meal_items ADD COLUMN diet_item_id INTEGER REFERENCES diet_items(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX meal_items_diet ON meal_items (meal_id, diet_item_id) WHERE diet_item_id IS NOT NULL;

-- medidas caseiras do IBGE (§5.3); migração 006, carregadas junto com foods.sql
CREATE TABLE food_units (
  food_code TEXT NOT NULL REFERENCES foods(code) ON DELETE CASCADE,
  unit      TEXT NOT NULL,                   -- 'unidade', 'fatia', 'colher de sopa'
  plural    TEXT NOT NULL,
  grams     REAL NOT NULL CHECK (grams > 0),
  position  INTEGER NOT NULL,                -- ordem na tela; a primeira é a padrão
  PRIMARY KEY (food_code, unit)
);

CREATE TABLE exercises (
  id           INTEGER PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  muscle_group TEXT NOT NULL              -- peito, costas, pernas, ombros, braços, core, cardio
);

CREATE TABLE workouts (
  id      INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT NOT NULL,
  notes   TEXT
);

CREATE TABLE workout_sets (
  id          INTEGER PRIMARY KEY,
  workout_id  INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  set_number  INTEGER NOT NULL,
  reps        INTEGER NOT NULL CHECK (reps > 0),
  load_kg     REAL NOT NULL DEFAULT 0 CHECK (load_kg >= 0)
);

-- 008_workout_plan.sql: plano por dia da semana (1 = segunda … 7 = domingo, ISO)
CREATE TABLE workout_plan_items (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  sets        INTEGER NOT NULL CHECK (sets BETWEEN 1 AND 20),
  reps        INTEGER NOT NULL CHECK (reps BETWEEN 1 AND 1000),
  load_kg     REAL NOT NULL DEFAULT 0 CHECK (load_kg BETWEEN 0 AND 1000)
);
-- série criada ao marcar "Fiz" aponta para o item do plano; extra = NULL
ALTER TABLE workout_sets ADD COLUMN plan_item_id INTEGER REFERENCES workout_plan_items(id) ON DELETE SET NULL;

-- 009_custom_exercises.sql: exercises ganha user_id (NULL = catálogo; senão, exercício
-- personalizado só daquele usuário) e o nome passa a ser único por dono:
--   UNIQUE INDEX exercises_owner_name ON exercises (COALESCE(user_id, 0), name COLLATE NOCASE)
-- Recria a tabela; migration que começa com "-- foreign_keys: off" roda com as chaves
-- estrangeiras desligadas e PRAGMA foreign_key_check antes do COMMIT.

-- 011_profile_activity.sql: troca activity_level por daily_activity + activities e amplia o
-- objetivo (goal_pace, target_weight_kg). O nível antigo vira "sentado" + um exercício "outro"
-- equivalente (light 2×45 leve … very_active 6×60 intensa).

-- 012_ai_proposals.sql: mudanças que o coach propõe; nada muda sem o usuário tocar em "Aplicar".
-- 013_ai_proposals_log.sql: kind ganha 'meal', 'weight' e 'workout' (registros).
-- 015_ai_proposals_undo.sql: o coach grava direto; status ganha 'undone' e a coluna undo
-- (JSON: dias ou data tocados + linhas antes e depois) para "Desfazer". Apaga a tabela guidelines.
CREATE TABLE ai_proposals (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id INTEGER NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE, -- resposta que propôs
  kind       TEXT NOT NULL CHECK (kind IN ('profile','diet','routine')),
  payload    TEXT NOT NULL CHECK (json_valid(payload)),  -- o que aplicar
  lines      TEXT NOT NULL CHECK (json_valid(lines)),    -- o que o cartão mostra
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','applied','dismissed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE ai_messages (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
```

**Regra:** valores nutricionais de um item **não são armazenados**; são calculados na consulta (`grams / 100.0 * f.kcal`). Fonte única de verdade = `foods`.

Exemplo de agregado (`queries/stats.ts`):

```sql
SELECT m.date,
       SUM(mi.grams / 100.0 * f.kcal)      AS kcal,
       SUM(mi.grams / 100.0 * f.protein_g) AS protein_g,
       SUM(mi.grams / 100.0 * f.carbs_g)   AS carbs_g,
       SUM(mi.grams / 100.0 * f.fat_g)     AS fat_g,
       SUM(mi.grams / 100.0 * f.sat_fat_g) AS sat_fat_g,
       SUM(mi.grams / 100.0 * f.fiber_g)   AS fiber_g,
       SUM(mi.grams / 100.0 * f.sodium_mg) AS sodium_mg
FROM meals m
JOIN meal_items mi ON mi.meal_id = m.id
JOIN foods f       ON f.code = mi.food_code
WHERE m.user_id = :user AND m.date BETWEEN :from AND :to
GROUP BY m.date
ORDER BY m.date;
```

Semana (segunda a domingo) e mês: a mesma query com intervalo maior; a média diária e o total do período são calculados em `services/nutrition.ts` sobre as linhas diárias (dias sem registro **não** entram na média — exibir "N dias registrados"). Micronutrientes do período: soma em TS sobre `micros` JSON (`json_each` só se virar gargalo).

---

## 5. Base de alimentos (TACO + USDA)

Decisão: **TACO** é a base principal (português, comida brasileira) e o **USDA FoodData Central** é o complemento (suplementos, importados, o que faltar). A **TBCA está fora** do plano: os termos de uso proíbem reprodução e alteração do conteúdo.

As duas fontes viram **um arquivo gerado**, `src/lib/server/db/foods.sql` (`npm run foods:build`), versionado e embutido no build. Ao subir, o servidor compara o sha256 do arquivo com `_meta.foods_hash` e, se mudou, aplica o UPSERT numa transação (`seed.ts`). O app nunca consulta fonte externa em runtime; atualizar a base = regenerar o arquivo e fazer deploy.

`search_name` = nome (mais o nome em inglês, no USDA) em minúsculas e sem acento (`utils/search.ts`), porque o `LIKE` do SQLite não ignora acentos. A busca exige todas as palavras digitadas (mín. 2 caracteres) e mostra primeiro os nomes que começam pela 1ª palavra.

| Fonte                            | Papel                        | Código em `foods.code` | Tradução                          |
| -------------------------------- | ---------------------------- | ---------------------- | --------------------------------- |
| TACO 4ª ed. (NEPA/Unicamp, 2011) | principal, ~600 alimentos    | `TACO-<número>`        | não precisa                       |
| USDA FoodData Central            | complemento curado           | `USDA-<fdcId>`         | IA na importação + revisão humana |
| Alimento do usuário (pós-MVP)    | produto de marca pelo rótulo | `USER-<id>`            | não precisa                       |

Sobre a idade da TACO: a composição de alimentos básicos (arroz, feijão, carnes, frutas, leite) muda pouco com o tempo; o que falta nela são produtos industrializados e suplementos — exatamente o papel do USDA.

### 5.1 TACO (`scripts/taco-extract.py`)

- **Origem:** PDF oficial da TACO 4ª ed. (`taco_4_edicao_ampliada_e_revisada.pdf`, NEPA/Unicamp). Extraído uma vez para `data/taco.csv` (separador `;`, UTF-8), versionado: `python3 -I scripts/taco-extract.py <pdf> data/taco.csv` (requer `pdftotext`/poppler).
- **Licença (confirmada no documento):** "É permitida a reprodução total ou parcial do material, desde que seja citada a fonte."
- **Como extrai:** `pdftotext -bbox` dá a posição de cada palavra; a coluna é a âncora mais próxima na linha de unidades do cabeçalho (`(g)`, `(mg)`…), porque há células vazias. Tabela 1 = duas páginas por bloco (centesimal + minerais / minerais + vitaminas); da Tabela 2 só entra a 1ª coluna (saturados). Grupo = último título de grupo visto; descrição quebrada em 2 linhas é unida; nota de rodapé solta no fim do nome é removida.
- **Parse de valor:** `"6,2" → 6.2`; `Tr` (traço) → `0`; `NA`, `*` e vazio → `null`; letra de nota (`20a`) é removida.
- **Autoverificação:** 597 alimentos numerados em sequência, todos com nome e grupo. Seis não têm kcal na própria TACO (450, 457, 458, 516, 517, 591); entram com `kcal = null` (sal tem sódio).
- **Colunas do CSV:** `number;name;group;kcal;protein_g;carbs_g;fat_g;sat_fat_g;fiber_g;sodium_mg` e os micros `colesterol_mg … vit_c_mg` (chave `nome_unidade`), que vão para `foods.micros` (JSON).

**Atribuição obrigatória** no detalhe do alimento e em "Sobre": _Fonte: Tabela Brasileira de Composição de Alimentos – TACO, 4ª ed. NEPA/UNICAMP, 2011._

### 5.2 USDA FoodData Central (`scripts/usda-import.ts`)

- **Licença:** domínio público (CC0 1.0). Pode copiar, alterar e redistribuir; citação pedida: _U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. fdc.nal.usda.gov._
- **Chave:** `FDC_API_KEY` no `.env` (já criado, fora do git; modelo em `.env.example`). Nunca commitar: chaves encontradas em repositório público são desativadas pelo USDA. Usada **só pelos scripts**, nunca pelo app.
- **Limite:** 3600 req/h na chave atual (`x-ratelimit-limit`); HTTP 429 bloqueia por 1 h. O volume curado (centenas de itens) cabe com folga.
- **Endpoints** (base `https://api.nal.usda.gov/fdc/v1`): `GET /foods/search?query=…&dataType=Foundation,SR Legacy` para achar candidatos; `POST /foods` (até 20 `fdcIds` por chamada) para os nutrientes.
- **Data types:** `Foundation` e `SR Legacy` (alimentos genéricos). `Branded` fica fora do MVP.

Fluxo de curadoria (re-executável; `node --env-file=.env`, a chave nunca é impressa):

1. **Termos:** `data/usda-terms.txt`, uma linha por alimento: `termo em inglês ; nome pt-BR ; grupo da TACO`. O nome em português é escrito ali, por quem cura — sem IA na importação (a lista é curta e a revisão humana é obrigatória de qualquer jeito).
2. **Candidatos:** `npm run usda:candidates` busca cada termo novo (`Foundation`, `SR Legacy`, 1º resultado) e acrescenta em `data/usda-curated.json` com `reviewed: false`. Não sobrescreve itens já presentes.
3. **Revisão humana:** conferir `description_en` × `name` (o 1º resultado às vezes erra: "casein" trouxe proteína de soja e foi removido) e marcar `reviewed: true`.
4. **Nutrientes:** `npm run usda:fetch` busca só os revisados (`POST /foods`, lotes de 20) → `data/usda-foods.json`.
5. **Carga:** `npm run foods:build` (§5) junta com a TACO.

Estado na F2: 19 candidatos (whey, iogurte grego, cottage, quinoa, chia, linhaça, granola, mirtilo, chocolate 70%, bebida de amêndoa, farelo de aveia, clara crua, biscoito de arroz, homus, peito de peru, pasta de amendoim) aguardando revisão; nenhum USDA na carga ainda.

Mapeamento (`nutrient.number` → coluna):

| USDA                                                                                                                                   | Coluna                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 208 Energy (kcal) — se ausente em Foundation, usar 957/958 (Atwater)                                                                   | `kcal`                           |
| 203 Protein                                                                                                                            | `protein_g`                      |
| 205 Carbohydrate, by difference                                                                                                        | `carbs_g`                        |
| 204 Total lipid (fat)                                                                                                                  | `fat_g`                          |
| 606 Fatty acids, total saturated                                                                                                       | `sat_fat_g`                      |
| 291 Fiber, total dietary                                                                                                               | `fiber_g`                        |
| 307 Sodium, Na                                                                                                                         | `sodium_mg`                      |
| 301 Ca, 303 Fe, 304 Mg, 305 P, 306 K, 309 Zn, 315 Mn, 312 Cu, 320 Vit A RAE, 404 B1, 405 B2, 406 B3, 415 B6, 401 Vit C, 601 Colesterol | `micros` (mesmas chaves da §5.1) |

Valores já vêm por 100 g.

**Atribuição obrigatória** (junto da TACO, nos alimentos `USDA-*`): _Fonte: USDA FoodData Central._

### 5.3 Medidas caseiras (IBGE)

A TACO só traz valores por 100 g; ninguém sabe quantos gramas tem "1 ovo". As medidas vêm de **IBGE, Pesquisa de Orçamentos Familiares 2008-2009: Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil (2011)**, que dá, por alimento e preparo, o peso de cada medida (ex.: _Ovo de galinha, cru, unidade = 45 g_). Decisão: só medidas prontas da fonte, sem medida criada pelo usuário; alimento sem medida fica só em gramas.

- `data/food-units.csv` (`code;unit;plural;grams;ibge`): curadoria à mão, 116 medidas para ~80 alimentos comuns da TACO. A coluna `ibge` guarda a linha de origem (`alimento|preparo|medida`) para conferência. Só entram linhas em que o preparo do IBGE corresponde ao da TACO (ex.: macarrão ficou de fora, pois o IBGE mede cozido e a TACO só tem cru). A ordem no arquivo é a ordem na tela.
- Conferência feita: cada linha do CSV bate com o texto extraído do PDF (`pdftotext -layout`) e com um código existente da TACO.
- `npm run foods:build` inclui as medidas em `foods.sql` (`DELETE` + `INSERT` em `food_units`), aplicadas pelo mesmo seed por hash.
- Itens guardam `grams` (fonte da verdade para todos os cálculos) e também `unit`/`qty`, para mostrar e editar como foi informado ("5 unidades · 225 g"). Conversão e validação em `src/lib/portion.ts` (`toGrams`), usada no cliente e no servidor; o total precisa ficar entre 1 e 5000 g.
- **Atribuição** no detalhe dos alimentos com medida: _Medidas caseiras: IBGE, POF 2008-2009, Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil (2011)._ Pendente: confirmar os termos de reuso do IBGE (a página de termos recusou acesso automático; o PDF traz apenas "© IBGE. 2011").

---

## 6. Regras de cálculo (`services/metrics.ts`)

> Correção de nomenclatura: **IMC** (índice de massa corporal) e **TMB** (taxa metabólica basal) são métricas diferentes. O app mostra as duas.

| Métrica               | Fórmula                                                                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IMC                   | `peso_kg / (altura_m)²` — faixas OMS: < 18,5 abaixo · 18,5–24,9 normal · 25–29,9 sobrepeso · ≥ 30 obesidade                                                                                                                  |
| TMB (Mifflin-St Jeor) | `10·peso + 6,25·altura_cm − 5·idade + 5` (M) / `− 161` (F)                                                                                                                                                                   |
| Dia a dia             | `TMB × (fator − 1)` — sitting 1.4 · standing 1.55 · manual 1.75 (faixas de PAL da FAO/OMS/UNU 2004, sem exercício)                                                                                                           |
| Exercícios            | `Σ vezes/sem × min/60 × (MET − 1) × peso ÷ 7` kcal/dia; MET por modalidade e intensidade do Compendium 2024 (`lib/activity.ts`)                                                                                              |
| TDEE                  | `TMB + dia a dia + exercícios`                                                                                                                                                                                               |
| Meta kcal             | lose `TDEE − peso × (0,5 / 0,75 / 1 %) × 7700 ÷ 7` · gain `TDEE + 150 / 300 / 500` (ritmo leve/moderado/acelerado) · recomp `TDEE × 0.90` · maintain e performance `TDEE` — piso: nunca abaixo da TMB; `kcal_override` vence |
| Semanas até o alvo    | `(alvo − peso) ÷ (Δkcal × 7 ÷ 7700)`, arredondado, mín. 1; vazio se o alvo está na direção contrária ou Δ = 0                                                                                                                |
| Proteína              | lose 2.0 · maintain 1.6 · gain 1.8 · recomp 2.2 · performance 1.8 g/kg (ISSN 2017: 1,4–2,0; mais alta no déficit)                                                                                                            |
| Gordura               | 25 % da meta kcal ÷ 9                                                                                                                                                                                                        |
| Carboidrato           | restante ÷ 4                                                                                                                                                                                                                 |
| Fibra                 | ≥ 25 g (F) / ≥ 38 g (M)                                                                                                                                                                                                      |
| Sódio                 | ≤ 2000 mg (referência OMS)                                                                                                                                                                                                   |
| Saturada              | ≤ 10 % da meta kcal ÷ 9                                                                                                                                                                                                      |

Testes Vitest obrigatórios com valores conhecidos, ex.: homem, 30 anos, 80 kg, 180 cm → TMB = 1780; sentado + musculação 4×60 moderada → dia a dia 712 + exercícios 183 → TDEE = 2675; IMC = 24,7 (normal).

Idade é derivada de `birth_date` na data de referência (não armazenada).

---

## 7. Treino

- **Catálogo** `exercises`: seed de 41 exercícios comuns em 7 grupos musculares (`004_seed_exercises.sql`, que também cria os índices de treino). Usuário pode criar exercício próprio (pós-MVP se apertar).
- **Rotina** (`/treinos/rotina?dia=N`): o plano semanal, igual à dieta. Abas Seg…Dom (ponto amarelo nos dias com treino); cada dia tem exercícios com 1–20 séries, **cada série com repetições (1–1000) e carga (0–1000 kg) próprias** (pirâmide, aquecimento); `workout_plan_items.sets` guarda a lista em JSON (`010_plan_sets.sql`). Adicionar começa com N séries iguais; ao abrir o exercício, uma tabela Série 1…N edita cada uma, com "+ Série" (repete a última) e "− Série" (tira a última). Resumo na lista: "3 × 10" + "60 kg" se iguais, "4 séries" + "40–70 kg" se não. O título do dia é o nome do treino pelos grupos musculares, na ordem ("Peito, braços e ombros"; vazio = "Descanso"). Editar e tirar da rotina abrindo o exercício; "Copiar a rotina de X para outros dias" substitui a rotina dos dias marcados. Na cópia, o que já foi marcado como feito segue o mesmo exercício no item novo; se o exercício sumiu, as séries ficam como extra.
- **Treino do dia** (`/treinos` abre `/treinos/dia/<hoje>`; setas para outros dias, só até hoje): a rotina do dia da semana como ficha. Topo: data pequena, nome do treino grande e uma barra com um segmento por exercício (amarelo quando feito). **Planejado não conta**: só séries feitas entram no volume, no histórico e nos recordes. "Fiz" cria as séries planejadas, cada uma com a sua carga, ligadas ao item da rotina (tocar de novo não duplica); desmarcar apaga essas séries. O alvo aparece por extenso ("12 × 40 · 10 × 50 · 8 × 60"). Séries feitas aparecem como etiquetas "10 × 60"; tocar numa abre uma folha para ajustar repetições/carga do que foi feito de verdade ou remover a série. "Fiz outro exercício" adiciona série fora da rotina só naquele dia; o formulário já vem com a última série. Botões "Editar rotina" e "Histórico e recordes".
- **Exercício personalizado**: a lista de exercícios (agrupada por grupo muscular) termina com "Outro (digitar o nome)", que mostra nome (até 60 letras) e grupo muscular — via CSS `:has`, sem JS. Nome igual a um do catálogo ou a um seu (sem diferença de maiúsculas) reaproveita o existente. Só o dono vê; apagar a conta apaga junto.
- **Histórico** (`/treinos/historico`, link no fim do treino do dia): lista por data com séries, volume e grupos (treino sem séries não aparece); detalhe em `/treinos/[id]` com remover série e apagar treino.
- **Progresso** (no Histórico): volume da semana (seg–dom) por grupo muscular (`Σ reps × load_kg`) e recorde de carga por exercício (PR: maior carga; empate → mais reps; exercícios sem carga ficam fora).
- Topo da aba Treino: alternância **Treino do dia | Rotina** (o mesmo componente `SectionTabs` de Refeições do dia | Minha dieta).
- Todas as consultas filtram pelo `user_id` (o id do treino/série vem da URL ou do formulário).
- O gasto do treino entra pela lista de exercícios do perfil (seção 6), não pelo que foi registrado no dia.

---

## 8. Coach IA (portas e adaptadores)

Código em `src/lib/server/ai/` (no servidor, porque lê a chave). **Porta** `provider.ts`: o contrato que o app usa (`AiProvider`, `CoachPrompt`, `CoachContext`, `ChatMessage`, `CoachError`, erro mostrável ao usuário). **Duas etapas curtas por pergunta** (a cota do provedor é por token): o modelo devolve o plano em JSON; o código acha os alimentos no banco, calcula e grava.

```ts
export interface CoachPrompt {
	instructions: string;
	data: string;
}
export interface AiProvider {
	// uma chamada; devolve o texto (JSON). search: pode pesquisar na web; sem ela, modo JSON
	complete(
		prompt: CoachPrompt,
		messages: ChatMessage[],
		opts?: { search?: boolean }
	): Promise<string>;
}
export interface AiProvider {
	// roda o laço: chama o modelo, executa as ferramentas pedidas (run) e devolve o texto final.
	// run devolve `done` depois de gravar: o app escreve a resposta e encerra sem outra rodada.
	chat(
		prompt: CoachPrompt,
		messages: ChatMessage[],
		tools: ToolDef[],
		run: RunTools
	): Promise<string>;
}
```

- **Chaves e modelos** (`src/env.ts`, `.env.example`, catálogo em `src/lib/aiModels.ts`): `GEMINI_API_KEY`, `GROQ_API_KEY` e `ANTHROPIC_API_KEY`. Cada chave preenchida libera os modelos do provedor num seletor no chat (`availableModels()`, escolha salva no aparelho em `localStorage`, enviada como `model` em cada pergunta; id fora da lista → 1º modelo liberado).
- **Fallback (`withFallback` em `provider.ts`):** o modelo escolhido primeiro, depois o modelo padrão (o 1º do catálogo) de cada outro provedor com chave, na ordem Gemini → Groq → Claude. Qualquer `CoachError` passa para o próximo, menos recusa. Sem próximo, vale a mensagem do último erro ("O coach não está disponível agora: …").
- **Sem chave nenhuma:** `getProvider()` devolve `null`; `/coach` mostra "não está configurado" e o resto do app funciona igual.
- **`anthropic`** (1º provedor real, SDK oficial `@anthropic-ai/sdk`): modelo padrão `claude-sonnet-5-5` (Opus 5.5 e Haiku 5.5 no seletor), `effort: medium`, sem streaming, `max_tokens` 16000. Fallback do lado do servidor ativado (`server-side-fallback-2026-07-01`, `fallbacks: "default"`): se o modelo recusar por política, a API refaz o pedido num modelo de reserva. Recusa final, 429, chave inválida e outros erros da API viram `CoachError` com texto em pt-BR. Com `search`: ferramenta `web_search_20260318` (até 3 buscas); `pause_turn` continua o turno até 3 vezes.
- **Cliente HTTP de terceiros (`src/lib/server/http.ts`, axios com adaptador `fetch`)**: `httpClient(serviço, config)` cria uma instância (JSON, timeout 30 s, ou o que o serviço pedir); um interceptor converte toda falha em `HttpError { service, kind, status, detail }`, com `kind` = `timeout` | `network` | `rate_limit` (429) | `auth` (401/403) | `not_found` | `bad_request` (outros 4xx) | `server` (5xx) | `bad_response` (2xx com JSON inválido), e loga uma vez (`[http]`), só com o caminho, sem URL com query nem cabeçalhos (onde ficam as chaves). Usado pelo Gemini, pelo Groq e por `scripts/usda-import.ts`; o Claude usa o SDK oficial, que tem o próprio tratamento de erros e novas tentativas. Testado em `http.spec.ts`. Em 429 com `Retry-After` de até 30 s, espera e tenta de novo (até 2 vezes, com aviso no log); repetir é seguro porque o pedido não foi processado.
- **`gemini`** (REST `generateContent` pelo cliente HTTP, sem SDK): modelo padrão `gemini-3.8-flash`, chave no cabeçalho `x-goog-api-key`; `systemInstruction` com instruções e dados, `responseMimeType: application/json`; partes `thought` ignoradas; bloqueio → recusa. Com `search`: `tools: [{google_search: {}}]` sem modo JSON (o `parseAnswer` acha o JSON no texto).
- **Limite do Groq (plano gratuito):** 8.000 tokens por minuto e 200.000 por dia, **por modelo e por conta** (a chave é a mesma do vagora). A 1ª etapa manda ~1.500 tokens (instruções ~750, dados do usuário, `HISTORY_SENT = 2` mensagens cortadas em 400 caracteres) mais o que a pesquisa trouxer; a 2ª, ~300. Cota esgotada → "ocupado"; resposta cortada (`finish_reason: length` ou JSON quebrado) → "não terminou, tente de novo", nada é gravado.
- **`groq`** (API compatível com OpenAI Chat Completions, pelo cliente HTTP): modelo padrão `openai/gpt-oss-120b` (o `.env` pode usar o `20b`); uma mensagem de sistema (instruções + dados) e a conversa. Com `search`: `tools: [{type: "browser_search"}]` (pesquisa feita no servidor do Groq, pela Exa; não aceita modo JSON junto nem limitar a sites: o prompt pede fontes oficiais). Sem `search`: `response_format: json_object` e `reasoning_effort: low`.
- **Erros (`providerCall`):** HTTP 429 → "ocupado", 401/403 → "mal configurado", outros → mensagem genérica e log no servidor.
- **Prompt:** o system prompt fixo vai primeiro com `cache_control` (igual para todos, cacheável); os dados do usuário vão num 2º bloco de system. Responder em pt-BR, curto, texto simples sem Markdown (a tela mostra o texto como está, com `white-space: pre-wrap`, sem HTML), alimentos comuns no Brasil, respeitar as metas, nunca prescrever medicação, encaminhar casos clínicos.
- **Etapas (`coach.ts` + `server/coachTools.ts`):** (1) `SYSTEM_PROMPT` curto + dados (`contextText` + o registrado hoje com ids), com pesquisa na web; o modelo devolve `{reply, sources, actions}` com alimentos **pelo nome comum** e gramas (`parseAnswer`; sem "{" o texto é a resposta). (2) `resolveFoods`: para cada nome, `foodCandidates` busca até 6 no banco (sem "de", "com"…; sem resultado, tira palavras do fim). Um candidato: ele. Vários: um pedido curto (`PICK_PROMPT` + `pickText`, só código e nome) escolhe; sem escolha válida o item sai com aviso (nunca o primeiro: para "frango grelhado" o primeiro é coração). Refeição que ficou sem itens sai do plano (lista vazia apagaria a refeição). (3) `runActions` grava ação por ação, cada uma numa transação: inválida vira "Não deu para fazer: …" e as outras seguem. Em `set_diet`, `fitMeal` ajusta as porções em múltiplos de 5 g (proteína mínima de 20 g nas principais; máximo = parte da meta de proteína × 1,25, mín. 40 g; até 10 % acima da fatia `MEAL_SHARE`). Resposta = texto do modelo + refeições com números do banco + avisos + "Pronto, já está gravado no app" + fontes (só links http/https).
- **Perfil do coach (igual em todos os provedores):** nutricionista esportivo + personal trainer; o papel sai da pergunta e da tela aberta. Nutricionista: fatia da meta por refeição (`MEAL_SHARE` em `lib/meals.ts`: café 25 %, almoço 32 %, lanche 13 %, jantar 30 %, já calculada em kcal no contexto), proteína em todas (20-40 g), composição de cada período (prato brasileiro), pré e pós-treino, a refeição de "agora" pela hora local (`timeIn` + `mealAt`, no contexto: "Agora: 15:40, hora do lanche"). Personal: repetições por objetivo (força 3-6, hipertrofia 6-12, resistência 12-20), 10-20 séries por grupo por semana, descanso, aquecimento, progressão dupla, encaixe com a modalidade praticada. **Formato fixo da resposta:** 1-2 frases diretas → lista "- " pelos nomes e porções caseiras (ou séries × repetições e descanso) → o porquê → oferta de montar ou registrar quando ele só perguntou, sem inventar botões do app. O servidor tira negrito e títulos de Markdown da resposta (`plainText`), porque o gpt-oss às vezes usa mesmo proibido. Groq: a última rodada vai sem a lista de ferramentas (com `tool_choice: none` o gpt-oss ainda chamava uma e o Groq devolvia 400).
- **Escopo e segurança (system prompt):** só nutrição, treino de qualquer modalidade e saúde ligada a isso; recusa outros assuntos. Sem remédios nem doses de suplementos; nunca abaixo da TMB nem perda > 1 % do peso/semana; sinais de transtorno alimentar, gestação, doença crônica ou menor de 18 → cuidado e encaminhar a um profissional. Para achar a melhor dieta: entender objetivo, rotina e preferências, propor e ajustar pelo peso registrado.
- **Ações (`actions[].type`):** planos — `set_diet` (dias + refeições; cada refeição pode ter os próprios `days`; substitui a refeição existente nesses dias; a mesma refeição duas vezes no dia é recusada), `set_routine` (substitui o treino dos dias; vazio = descanso), `update_profile` — **esperam o "sim"**; registros — `log_meal`, `log_weight`, `log_workout` — gravam na hora (o usuário contou um fato). Antes de montar dieta ou treino novo, se faltar algo importante (restrições, o que não come, refeições, dias de treino), o modelo pergunta só isso. Todas passam pelos validadores (data de hoje até 60 dias atrás, ids do próprio usuário, faixas de peso e gramas, grupo muscular da lista).
- **Cartão da dieta:** `set_diet` guarda em `payload.view` cada refeição já ajustada (dias como "Todos os dias"/"Seg a Sex", kcal × fatia da meta, alimentos com gramas e kcal, P/C/G, avisos do ajuste); o chat desenha o cartão (`DietPlan.svelte`) e o texto da resposta fica só com a explicação, sem tabelas. Cartões antigos, sem `view`, mostram as linhas.
- **Confirmar e desfazer:** cada mudança vira um cartão abaixo da resposta (`ai_proposals`). Plano: `pending`, com "Aplicar" e "Descartar" (`?/apply`, `?/dismiss`), e a resposta termina com "Quer que eu aplique?". Responder "sim" (ou "pode", "ok", "confirmo"…, só a palavra) aplica os planos pendentes da última resposta **sem chamar o provedor**; "não" descarta; qualquer outra coisa ("sim, mas com peixe") vai ao modelo, e um plano novo substitui o pendente. Aplicar confere tudo de novo numa transação (se algo mudou, "Não deu para aplicar… Peça de novo"). Aplicado (`applied`) ou registro: "Desfazer" (`?/undo`); ao gravar, o app guarda as linhas tocadas antes e depois (`undo`, migração 015: dieta e rotina pelos dias, diário e treino pela data, peso pela data, perfil). Desfazer só volta ao "antes" se as linhas ainda estão iguais ao "depois". A migração 015 também apaga a tabela `guidelines` (trocada pela pesquisa na web).
- **Contexto (`CoachContext`):** objetivo, sexo, idade, altura, peso, metas, consumo de hoje e dos últimos 7 dias, e `details`: data de hoje, objetivo com ritmo e alvo, dia a dia e exercícios, gasto detalhado, últimos 8 pesos, dieta e rotina por dia da semana. **Privacidade:** sem nome, e-mail nem id (há teste que confere).
- **Chat em todas as telas (`features/CoachChat.svelte`):** o mesmo componente na página `/coach` e num painel que abre por cima de qualquer tela (celular: ✦ do topo, folha que sobe; desktop: botão fixo "Coach" no canto e painel lateral na altura toda). Os dados vêm do layout (`depends('app:coach')`); os formulários postam nas actions de `/coach` (`?/ask`, `?/apply`, `?/dismiss`, `?/clear`) e, com JS, recarregam tudo, então a tela de trás mostra na hora o que foi aplicado. Sem JS, `/coach` funciona por form action. Config de IA errada desliga só o coach (`coachEnabled()`), não o layout.
- **Voz (`lib/voice.ts`, só navegador):** microfone ao lado de Enviar dita a pergunta (Web Speech API, `pt-BR`; o texto aparece no campo enquanto a pessoa fala) e envia ao terminar; a resposta de uma pergunta falada é lida em voz alta (`speechSynthesis`, voz do aparelho), e toda resposta tem "Ouvir"/"Parar". Os botões só aparecem onde o navegador tem a função (ditado: Chrome e Safari, não Firefox; o áudio vai para o Google ou a Apple). O ditado precisa de contexto seguro (https ou localhost): em http na rede local ele mostra o erro de permissão.
- **Tela atual (`lib/coachScreens.ts`):** a chave sai do id da rota (hoje, refeicoes, alimentos, dieta, treinos, progresso, perfil, coach); o painel mostra 2 atalhos daquela tela e manda a chave; o servidor só aceita chaves da lista e põe "Tela aberta agora: Refeições" no contexto (`CoachContext.screen`).
- **Histórico** em `ai_messages`: pergunta e resposta gravadas juntas só quando a resposta chega; envia as últimas 20 mensagens.
- **Limite:** 30 perguntas por usuário em **24 h móveis** (`created_at` é UTC; janela móvel evita depender do fuso), contadas na tabela `ai_usage` (migration 005), separada de `ai_messages` para que "Apagar conversa" não zere o limite. Perguntas que falharam não contam. Erros do SDK são logados no servidor (`[coach]`) e o usuário vê uma mensagem curta. Máx. 2000 caracteres por pergunta.
- Aviso fixo na tela: _"Sugestões geradas por IA. Não substituem nutricionista ou médico."_

---

## 9. Design system

### 9.1 Paleta (regra 60-30-10)

| Cor                            | Hex       | Proporção | Uso                                                                 |
| ------------------------------ | --------- | --------- | ------------------------------------------------------------------- |
| Grafite Escuro (Dark Charcoal) | `#222326` | 60 %      | fundo e superfícies (cards = mistura com off-white)                 |
| Branco Gelo (Off-White)        | `#F2F2F0` | 30 %      | texto, ícones, bordas, elementos secundários                        |
| Amarelo Elétrico               | `#FFFF00` | 10 %      | destaque: CTA, FAB, aba ativa, anéis de progresso, títulos de seção |

```css
:root {
	/* Paleta 60-30-10 (spec §9.1) */
	--color-charcoal: #222326; /* 60%: fundo */
	--color-offwhite: #f2f2f0; /* 30%: texto, ícones, bordas */
	--color-yellow: #ffff00; /* 10%: destaque, CTA, aba ativa */

	--bg: var(--color-charcoal);
	--surface: color-mix(in srgb, var(--color-charcoal) 92%, var(--color-offwhite));
	--surface-2: color-mix(in srgb, var(--color-charcoal) 84%, var(--color-offwhite));
	--text: var(--color-offwhite);
	--text-muted: color-mix(in srgb, var(--color-offwhite) 65%, var(--color-charcoal));
	--primary: var(--color-yellow);
	--on-primary: var(--color-charcoal);
	--accent: var(--color-yellow);
}
```

- **Tema escuro** é o padrão. Tema claro (off-white 60 %): pós-MVP.
- O amarelo é só **destaque** (10 %): nunca em blocos grandes nem em texto corrido longo.
- Texto sobre amarelo: sempre grafite (`--on-primary`), nunca branco (contraste 1,1:1).
- Macros (gráficos): proteína = amarelo, carboidrato = off-white, gordura = off-white tracejado/outline. Rótulo textual sempre presente (cor nunca é a única informação).
- **Contraste medido (WCAG AA ≥ 4,5:1):** off-white/fundo 14,0 · off-white/surface-2 8,7 · muted/surface 5,3 · amarelo/surface 11,6 · grafite/amarelo 14,6.
- Os logos atuais têm cores próprias (laranja/dourado/roxo) e fundo azul-marinho; na sidebar o fundo é fundido com `mix-blend-mode: lighten`. Ideal futuro: versão do logo na nova paleta (SVG).

### 9.2 Tipografia

- **Archivo** (variável, eixos de peso e largura; self-hosted via `@fontsource-variable/archivo`), uma família só, **sem itálico**.
- Mesma lógica do logo ("Nutri" pesado / "Lift" leve): números de destaque em `.display` (800, largura 125 %), rótulos em `.label` (400, cor `--text-muted`).
- Escala: display 64 px · título 22 px · corpo 16 px · rótulo 13 px. Sem caixa alta.
- Números: `font-variant-numeric: tabular-nums` (classe `.num`); formatação via `utils/format.ts` (`Intl.NumberFormat('pt-BR')`).

### 9.2.1 Princípios visuais

- O dado é o protagonista; hierarquia por tamanho e espaço, **não** por caixas. Só o que é clicável tem área própria (linhas de lista separadas por `--line`).
- Amarelo = "seu progresso / sua ação": progresso, aba ativa (ícone + barra), botão principal, "Adicionar". Nunca título nem decoração.
- Um único elemento ousado: **o zigue-zague do "N" do logo** como indicador de calorias do dia (`DayProgress`), preenchido em amarelo; o círculo do logo é a meta (vazado → preenchido ao atingir). Substitui o anel de progresso.
- Movimento: só o desenho do zigue-zague ao abrir a tela (respeita `prefers-reduced-motion`).

### 9.3 Logos

Originais em `brand/` (JPEG, fundo grafite). Os arquivos servidos ficam em `static/`, gerados a partir deles:

| Original                                       | Gera                                                                                                                                                                 | Uso                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `brand/icon_nutrilift.jpeg` (símbolo sólido)   | `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png` (símbolo em 58 % do quadro, dentro da zona segura), `icons/apple-touch-icon.png`, `favicon.png` | ícones do PWA e do navegador, fundo `#222326`          |
| `brand/icon_linear.jpeg` (símbolo em contorno) | `icons/monochrome-512.png` (branco, fundo transparente)                                                                                                              | ícone monocromático do Android (`purpose: monochrome`) |
| `brand/icon_horizontal.jpeg`                   | `logo-horizontal.webp` (fundo transparente)                                                                                                                          | topo da sidebar (desktop) e cabeçalho (mobile)         |
| `brand/icon_vertical.jpeg`                     | `logo-vertical.webp` (fundo transparente)                                                                                                                            | login/cadastro e splash (F1)                           |

Para regenerar: recortar o conteúdo, tornar o fundo transparente pela diferença de luminância e recompor sobre `#222326` nos ícones (`python3 scripts/brand-assets.py brand static`, requer Pillow). Ideal futuro: versão SVG.

---

## 10. Layout responsivo

| Breakpoint         | Navegação                                                                                                                                              | Conteúdo                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Mobile < 768 px    | **BottomNav** fixa, 5 abas: Hoje · Refeições · Treino · Progresso · Perfil. **FAB** "+" (adicionar alimento). Coach acessível pelo header da tela Hoje | Coluna única, cards empilhados      |
| Tablet 768–1023 px | BottomNav                                                                                                                                              | Grid 2 colunas                      |
| Desktop ≥ 1024 px  | **Sidebar** à esquerda (logo horizontal + itens + Coach)                                                                                               | Grid 2–3 colunas, max-width 1280 px |

Regras mobile: alvos de toque ≥ 44 × 44 px; `env(safe-area-inset-*)` no BottomNav/FAB; inputs numéricos com `inputmode="decimal"`; `Sheet` (bottom sheet) para adicionar alimento em vez de navegar de página.

Largura mínima suportada: **320 px**, sem rolagem lateral em nenhuma tela (o teste e2e mede `scrollWidth` em 320 px). Para isso, em `app.css`: `fieldset { min-width: 0 }` e `label { grid-template-columns: minmax(0, 1fr) }`, porque fieldset e itens de grid por padrão não encolhem abaixo do conteúdo (um `<select>` com opção longa estourava o Perfil). Colunas de grid usam `minmax(0, 1fr)`.

Botões (`.btn`): primário amarelo (`.btn-primary`), secundário com borda, e `.btn-danger` (texto e borda vermelhos, nunca preenchido) para apagar. Ao tocar, o botão afunda (`scale(.97)`). O hover só existe em `@media (hover: hover)`, porque no celular ele "gruda" depois do toque. `touch-action: manipulation` tira a espera do toque duplo, e o desabilitado fica com 45 % de opacidade. No celular, ações de conta ocupam a largura toda, uma embaixo da outra; pares de ações (Salvar / Tirar da rotina) dividem a linha e quebram quando não cabem. **Ações são botões, não links de texto.** Formulários secundários abrem numa **folha** (`Sheet`, `popover` nativo, sem JS): no celular sobe de baixo (alça, fundo escurecido, fecha ao salvar, erro aparece dentro dela); no desktop é janela no centro, ou, com `inline`, painel sempre aberto. **Dois layouts no mesmo HTML** (≥ 1024 px; `.mobile-only` / `.desktop-only`). No desktop o `main` ocupa toda a área à direita da barra lateral (sem largura máxima; cada página limita o texto onde precisa). Treino do dia: cabeçalho largo, exercícios em **grade de fichas** (`auto-fill`, 2–4 por linha; ficha feita com borda amarela) e coluna fixa de 360 px à direita com o formulário de extra aberto e os botões. Rotina: **quadro da semana** com 7 colunas (nome do treino + exercícios de cada dia; coluna estreita põe o número embaixo, via container query; clicar seleciona o dia), e embaixo o dia escolhido em grade + coluna fixa com o formulário de adicionar. No celular: abas Seg…Dom, lista e folhas. Refeições do dia e Minha dieta (desktop): resumo do dia fixo à esquerda (360 px) e refeições em grade de cartões no resto da tela (`auto-fill`, mínimo 300 px). Perfil (desktop): metas e peso numa coluna, dados e conta na outra. Nenhuma tela de desktop fica numa coluna estreita com a direita vazia. Em tela de toque (`pointer: coarse`) o botão tem 48 px. O Perfil usa as mesmas seções do cadastro, mas sem a numeração 1-2-3, que só faz sentido como sequência.

### Telas

- **Hoje:** data; número de kcal consumidas em destaque + zigue-zague de progresso (§9.2.1) + "Faltam N kcal"; 3 barras de macros; lista das 4 refeições (vazias mostram "Adicionar"). Desktop: resumo à esquerda, refeições à direita.
- **Alimentos:** busca incremental (debounce 250 ms, mín. 2 caracteres; termo normalizado — minúsculo, `normalize('NFD')` sem diacríticos — e buscado com `LIKE` em `search_name`, pois o `LIKE` do SQLite não ignora acentos) → detalhe: a porção como equação (`PortionEquation`: `[−] 5 [+] unidades = 322 kcal (225 g)`). Se o alimento tem medida caseira (§5.3), as medidas aparecem como botões acima ("unidade 45 g", "gramas") e a primeira é a padrão, começando em 1; − / + de 1 em 1 (abaixo de 1, só ½) e atalhos ½–5. Em gramas: − / + de 10 em 10 g até o múltiplo vizinho, atalhos 50–250 g. Trocar a medida volta para 1 unidade, ou para as gramas equivalentes. Total entre 1 e 5000 g, proteína/carboidrato/gordura da porção em 3 colunas, refeição em 4 botões (rádios nativos), "Adicionar ao almoço"; depois os demais nutrientes e micros da porção; atribuição da fonte.
- **Refeições/[data]:** navegação por dia (← →); topo com kcal **comidas** contra a meta (linha amarela fina), "Dieta de sexta: 4 de 7 itens comidos. Editar" (ou "Sem dieta para quinta. Montar dieta") e os 3 macros contra as metas. Cada refeição é uma lista de marcar: os itens da dieta do dia da semana aparecem com um botão redondo "comi" (`DietCheck`, `aria-pressed`, funciona sem JS). **Só o que foi marcado entra no total**; o item ainda não marcado aparece apagado, como planejado, com a porção da dieta. Marcar copia o item para o dia (`meal_items.diet_item_id`), e a partir daí a porção se edita como qualquer item (comeu mais ou menos). Desmarcar apaga esse registro. Abaixo de "Fora da dieta" ficam os extras, comidos fora do plano e registrados só naquele dia ("+ Comi outra coisa"). O cabeçalho da refeição mostra "305 de 395 kcal" (comido de planejado). Junção dieta + registros em `dayChecklist` (`services/nutrition.ts`, testada); se o item marcado vem de um plano que não existe mais, ele vira extra.
- **Dieta** (`/dieta?dia=1..7`): acesso pela alternância "Refeições do dia | Minha dieta" no topo das duas telas (`MealsTabs`). Na barra de baixo, a dieta acende a aba Refeições: uma 6ª aba não cabe em 320 px. No menu lateral do desktop, Dieta tem item próprio, logo abaixo de Refeições. uma dieta por dia da semana. Abas Seg…Dom (links), total planejado contra a meta e os 3 macros, e as 4 refeições com os itens (mesmo `MealItemRow`: editar porção, "Tirar da dieta"). "+ Adicionar ao almoço" abre a busca com `?dieta=N&refeicao=…`, e o detalhe do alimento troca o botão para "Pôr na dieta de segunda", voltando à dieta. "Copiar a dieta de sexta para outros dias" (checkboxes; substitui a dieta dos dias marcados, numa transação; o que já foi marcado como comido nesses dias continua marcado quando o mesmo alimento segue na mesma refeição, para não contar em dobro). A exportação LGPD inclui a dieta e marca os itens comidos que vieram dela (`from_diet`).
- **Treinos:** Treino do dia (ficha da rotina para marcar + extras); Rotina (semana); Histórico (volume, PR, lista) e detalhe.
- **Progresso:** seletor Dia / Semana / Mês; gráfico de barras kcal vs. meta; médias de macros; tabela de micronutrientes do período; gráfico de peso.
- **Perfil:** dados, dia a dia + lista de exercícios, objetivo com ritmo e peso-alvo, IMC/TMB/TDEE/metas exibidos com explicação curta; registrar peso; exportar dados (JSON); apagar conta.
- **Peso de hoje** (folha `weight` no layout do app, conteúdo `WeightCheckin`): no celular abre pelo **ícone de balança no topo**, ao lado do coach, com ponto amarelo enquanto o peso do dia não foi registrado; no desktop, pelo **mostrador no pé da barra lateral** (peso de hoje e variação, ou "Registrar peso de hoje" com borda amarela). Grava pela mesma ação do Perfil (`/perfil?/weight`, um peso por dia; registrar de novo no mesmo dia atualiza), mostra a diferença para o registro anterior e leva à evolução no Progresso. Sem JS, o envio cai no Perfil.
- **Coach:** chat + atalhos + aviso.
- **Onboarding (passo a passo):** 5 etapas com barra de progresso, Voltar/Continuar: sobre você (nome, sexo, nascimento) → seu corpo (altura, peso) → sua rotina (dia a dia e exercícios) → seu objetivo → suas metas (kcal, macros, plano e semanas até o alvo, calculados no navegador com o mesmo `parseProfileForm`/`profileMetrics` do servidor) e "Salvar e começar". Continuar confere só os campos da etapa; se o servidor recusar, abre na etapa do primeiro erro. As etapas se escondem por CSS (`data-step`), nunca re-renderizando os campos (apagaria o que foi digitado). Sem JS: tudo numa página, como antes.
- **Objetivo como "o que você quer?" (`types.ts`: `WANTS`, `goalFromWants`, `wantsFromGoal`):** marcar vários de Perder gordura, Ganhar massa muscular, Melhorar no meu esporte, Manter o peso e cuidar da saúde. O formulário manda `want` (vários); o servidor traduz para um `goal`: perder + ganhar = `recomp`; perder ou ganhar vencem esporte e saúde; esporte = `performance`; saúde = `maintain`. Abaixo aparece "Seu plano" (`GOAL_PLAN`) em linguagem do dia a dia. O Perfil usa o mesmo formulário.

Gráficos: SVG próprio (barras e linha simples), sem biblioteca de gráficos no MVP.

---

## 11. PWA / offline

- Manifest: `name: "Nutrilift"`, `short_name: "Nutrilift"`, `theme_color: #222326`, `background_color: #222326`, `display: standalone`, `lang: pt-BR`, ícones da §9.3.
- Service worker nativo (`src/service-worker/index.ts`): precache dos assets versionados (cache primeiro); páginas, `__data.json` e `GET /api/foods` em _network-first_ (cada resposta ok vai para o cache). Sem rede: devolve a cópia salva; navegação para página nunca vista recebe uma página "Sem internet" (503). O logout apaga todos os caches.
- O cache de `__data.json` ignora o parâmetro `x-sveltekit-invalidated`, para que o preload e a navegação usem a mesma cópia.
- Online, o layout `(app)` pré-carrega (`preloadData`) Hoje, as refeições e o treino do dia, a dieta e a rotina dos 7 dias, o histórico de treinos e o Progresso, para tudo isso abrir sem internet. Ao abrir offline, `invalidateAll()` troca os dados do HTML salvo pelos `__data.json` mais novos.
- "Comi", "Fiz" (`CheckToggle`) e "Adicionar série" do treino do dia sempre vão para uma fila de ações no `localStorage` (`#lib/state/offline.svelte.ts`: caminho, ação e campos do formulário; marcar e desmarcar o mesmo item ficam só com o último estado). Hoje, Refeições e Treino do dia recalculam totais, contagens e volume no cliente com a fila aplicada (`applyChecks`, `applyPlanChecks`, `applyAdds`); a série ainda não enviada aparece com borda tracejada e sem edição. A série é validada no cliente antes de entrar na fila. A fila é enviada em segundo plano, em ordem, para `?/<ação>`: na hora, quando a rede volta e, se o envio falhar com o aparelho "online", de novo a cada 15 s (o layout avisa "Conexão instável"). Cada item sai da fila assim que o servidor responde. Cada série leva um `client_id` (UUID gerado no aparelho, índice único parcial em `workout_sets`, migração 016), então um reenvio depois de uma resposta perdida não cria a série duas vezes; resposta inesperada (sessão expirada) para o envio e mantém o resto.
- O histórico e os recordes mostram o último dado sincronizado até a fila ser enviada. O resto (adicionar alimento, editar porção, editar ou remover série, mudar a rotina, peso, coach) continua exigindo internet. O layout mostra "Sem internet…" (`online` de `svelte/reactivity/window`).
- Instalação: o layout raiz guarda o evento `beforeinstallprompt` (`state/install.svelte.ts`) e o Perfil mostra "Instalar app" sempre que o app não está aberto como instalado: com o evento, abre o aviso do navegador; sem ele (iPhone, http, Firefox), mostra o caminho certo para aquele aparelho.

---

## 12. Segurança & privacidade

- Validação de todo input no servidor (form actions / endpoints), com os mesmos limites dos `CHECK` do schema; erros via `fail(400, …)`.
- Senha: `scrypt` com salt aleatório de 16 bytes, comparação `timingSafeEqual`; mín. 8 caracteres.
- Sessão: token aleatório de 32 bytes no cookie (`httpOnly`, `secure`, `sameSite=lax`, 30 dias); no banco só o `sha256` do token. Logout apaga a linha.
- CSRF: proteção nativa do SvelteKit (checagem de origin) ligada.
- Toda query filtra por `user_id` da sessão (nunca do form).
- Rate limit simples no login (5 tentativas/15 min por e-mail, em memória).
- **LGPD:** dados de saúde são sensíveis — consentimento explícito no cadastro, exportação (JSON) e exclusão de conta (`ON DELETE CASCADE`).
- Segredos só em `$app/env/private` (declarados em `src/env.ts`); `.env` no `.gitignore`.

---

## 13. Roadmap

| Fase                  | Entrega                                                                                                                                                               | Critério de aceite                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **F0** Fundação       | `npx sv create nutrilift` (TS, Vitest, Prettier, ESLint), adapter-node, tokens CSS, layout shell (BottomNav/Sidebar), ícones/manifest, `db.ts` + runner de migrations | App instala como PWA no celular; navegação entre abas vazias; `npm run check` e `npm test` verdes                   |
| **F1** Conta & perfil | cadastro, login, logout, onboarding, perfil, `metrics.ts` + testes, registro de peso                                                                                  | Usuário novo cria conta, completa onboarding e vê IMC/TMB/TDEE/metas corretos (testes de fórmula passam)            |
| **F2** Alimentação    | importar TACO + USDA curado (§5), busca, detalhe, refeições do dia, tela Hoje, estatísticas dia/semana/mês                                                            | Adicionar 150 g de um alimento atualiza Hoje e Progresso com valores = `150/100 × valor da tabela`                  |
| **F3** Treino         | seed de exercícios, exercícios personalizados, rotina semanal com marcação, séries extras no dia, histórico, volume e PR                                              | Registrar treino e ver volume semanal por grupo                                                                     |
| **F4** Coach IA       | interface + `none` + 1 provedor real, chat, atalhos, limite diário                                                                                                    | Sem chave de IA o app funciona; com provedor, resposta usa metas do usuário                                         |
| **F5** Polimento      | desktop refinado, offline, exportar/apagar conta, a11y (axe), Playwright smoke                                                                                        | Fluxo cadastro→refeição→progresso passa no e2e com axe sem violações (o Lighthouse 12 não tem mais a categoria PWA) |

---

## 14. Convenções

- Scripts npm: `dev`, `build`, `preview`, `check`, `lint`, `test`, `foods:build` (§5), `usda:candidates` e `usda:fetch` (§5.2), `test:e2e`.
- E2E: `npm run test:e2e` (Playwright, `playwright.config.ts`) faz build de produção, sobe `node build` na porta 4173 com banco descartável em `data/e2e.db` (gitignored) e usa o Chrome instalado (`channel: 'chrome'`). Um teste (`e2e/smoke.test.ts`) cobre cadastro → onboarding → busca → 150 g de arroz (186 kcal) em Hoje/Refeições/Progresso → dieta marcada → rotina de treino, "Fiz" e exercício personalizado extra → coach desligado → offline, com auditoria **axe (WCAG 2.1 A/AA) em cada tela**, que falha com qualquer violação.
- Depois de `npm install`, rode `npm run prepare` (ou reinicie o dev server) se aparecer `Failed to load tsconfig '$app/tsconfig'`: o install apaga o pacote gerado `node_modules/$app` até o próximo `svelte-kit sync`.
- Testes rodam num banco em memória (`DATABASE_PATH=:memory:` em `.env.test`), com migrations e carga de alimentos; um teste garante que nunca tocam `data/nutrilift.db`.
- Rotas `(app)` são protegidas em `hooks.server.ts` (não só no `+layout.server.ts`), porque form actions rodam antes do `load` do layout.
- Código, nomes de tabela/coluna e commits em **inglês**; UI e textos em **pt-BR**; rotas em pt-BR (`/refeicoes`, `/treinos`).
- Datas: armazenadas `YYYY-MM-DD` no fuso do usuário. O servidor calcula "hoje" com `profiles.timezone` (`Intl.DateTimeFormat('en-CA', { timeZone })`), nunca com o relógio do servidor (SSR roda em UTC); o fuso é capturado no onboarding via `Intl.DateTimeFormat().resolvedOptions().timeZone`. Timestamps em UTC.
- Números: `Intl.NumberFormat('pt-BR')`; 0 casas para kcal, 1 para gramas.
- Banco em `data/nutrilift.db` (no `.gitignore`); caminho via `DATABASE_PATH`. As migrations rodam sozinhas quando o servidor sobe (`src/lib/server/db/db.ts`), embutidas no build via `import.meta.glob`.
- SvelteKit 3: alias `#lib/...` (em vez de `$lib`), com extensão no import de `.ts` (`#lib/utils/nav.ts`); config em `vite.config.ts`; links com `resolve()` de `$app/paths` usando o id da rota (`resolve('/(app)/treinos')`).
- Lógica pura (`services/`) sempre com teste; componentes `ui/` sem lógica de domínio.

---

## 15. Questões em aberto

1. ~~Confirmar o texto de licença/citação da TACO~~ Confirmado (§5.1).
2. ~~Qual provedor de IA implementar primeiro na F4?~~ Anthropic (Claude), §8.
3. Hospedagem (VPS com Node + volume persistente para o SQLite; ex.: Fly.io, Railway, VPS próprio).
4. Meta de ganho/perda mais agressiva configurável pelo usuário ou fixa?
5. Termos de reuso da tabela de medidas do IBGE (§5.3): confirmar antes de publicar o app.
