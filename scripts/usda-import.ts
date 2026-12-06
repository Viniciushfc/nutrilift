import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { httpClient } from '../src/lib/server/http.ts';

const API = 'https://api.nal.usda.gov/fdc/v1';

type Curated = {
	fdcId: number;
	query: string;
	description_en: string;
	name: string;
	group: string;
	reviewed: boolean;
};
type Nutrient = { nutrient?: { number?: string }; amount?: number };

type SearchResult = { foods?: { fdcId: number; description: string }[] };
type FoodDetail = { fdcId: number; foodNutrients?: Nutrient[] };

function usda() {
	const key = process.env.FDC_API_KEY;
	if (!key) throw new Error('Defina FDC_API_KEY no .env');
	return httpClient('USDA', { baseURL: API, params: { api_key: key } });
}

async function candidates() {
	const http = usda();
	const path = 'data/usda-curated.json';
	const current: Curated[] = existsSync(path)
		? (JSON.parse(readFileSync(path, 'utf8')) as Curated[])
		: [];
	const known = new Set(current.map((c) => c.query));
	const lines = readFileSync('data/usda-terms.txt', 'utf8')
		.split('\n')
		.filter((l) => l.trim() && !l.startsWith('#'));
	for (const line of lines) {
		const [query, name, group] = line.split(';').map((s) => s.trim());
		if (known.has(query)) continue;
		const { data: r } = await http.get<SearchResult>('/foods/search', {
			params: { query, dataType: 'Foundation,SR Legacy', pageSize: 1 }
		});
		const hit = r.foods?.[0];
		if (!hit) {
			console.warn(`sem resultado: ${query}`);
			continue;
		}
		current.push({
			fdcId: hit.fdcId,
			query,
			description_en: hit.description,
			name,
			group,
			reviewed: false
		});
		console.log(`${query} → ${hit.description}`);
	}
	writeFileSync(path, JSON.stringify(current, null, '\t') + '\n');
}

const MAIN: Record<string, string> = {
	'203': 'protein_g',
	'205': 'carbs_g',
	'204': 'fat_g',
	'606': 'sat_fat_g',
	'291': 'fiber_g',
	'307': 'sodium_mg'
};
const MICROS: Record<string, string> = {
	'601': 'colesterol_mg',
	'301': 'calcio_mg',
	'304': 'magnesio_mg',
	'315': 'manganes_mg',
	'305': 'fosforo_mg',
	'303': 'ferro_mg',
	'306': 'potassio_mg',
	'312': 'cobre_mg',
	'309': 'zinco_mg',
	'320': 'rae_mcg',
	'404': 'tiamina_mg',
	'405': 'riboflavina_mg',
	'415': 'piridoxina_mg',
	'406': 'niacina_mg',
	'401': 'vit_c_mg'
};

export function mapNutrients(list: Nutrient[]) {
	const by = new Map(list.map((n) => [n.nutrient?.number ?? '', n.amount ?? null]));
	const kcal = by.get('208') ?? by.get('958') ?? by.get('957') ?? null;
	const main = Object.fromEntries(Object.entries(MAIN).map(([n, k]) => [k, by.get(n) ?? null]));
	const micros = Object.fromEntries(
		Object.entries(MICROS)
			.filter(([n]) => by.get(n) != null)
			.map(([n, k]) => [k, by.get(n)])
	);
	return { kcal, ...main, micros };
}

async function fetchFoods() {
	const http = usda();
	const curated = JSON.parse(readFileSync('data/usda-curated.json', 'utf8')) as Curated[];
	const ok = curated.filter((c) => c.reviewed);
	const out = [];
	for (let i = 0; i < ok.length; i += 20) {
		const batch = ok.slice(i, i + 20);
		const { data: foods } = await http.post<FoodDetail[]>('/foods', {
			fdcIds: batch.map((b) => b.fdcId),
			format: 'full'
		});
		for (const f of foods) {
			const c = batch.find((b) => b.fdcId === f.fdcId)!;
			out.push({
				code: `USDA-${c.fdcId}`,
				name: c.name,
				name_en: c.description_en,
				group: c.group,
				...mapNutrients(f.foodNutrients ?? [])
			});
		}
	}
	writeFileSync('data/usda-foods.json', JSON.stringify(out, null, '\t') + '\n');
	console.log(`${out.length} de ${curated.length} itens revisados → data/usda-foods.json`);
}

const cmd = process.argv[2];
if (cmd === 'candidates') await candidates();
else if (cmd === 'fetch') await fetchFoods();
else if (cmd) throw new Error('Use: candidates | fetch');
