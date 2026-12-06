import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { searchName } from '../src/lib/utils/search.ts';

type Food = {
	code: string;
	name: string;
	name_en?: string;
	group: string;
	kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
	sat_fat_g: number | null;
	fiber_g: number | null;
	sodium_mg: number | null;
	micros: Record<string, number>;
};

const MAIN = [
	'kcal',
	'protein_g',
	'carbs_g',
	'fat_g',
	'sat_fat_g',
	'fiber_g',
	'sodium_mg'
] as const;
const round = (v: number | null) => (v == null ? null : Math.round(v * 100) / 100);

function taco(): Food[] {
	const [header, ...lines] = readFileSync('data/taco.csv', 'utf8').trim().split(/\r?\n/);
	const cols = header.split(';');
	return lines.map((line) => {
		const r = Object.fromEntries(line.split(';').map((v, i) => [cols[i], v]));
		const n = (k: string) => (r[k] === '' ? null : Number(r[k]));
		const micros: Record<string, number> = {};
		for (const k of cols.slice(cols.indexOf('colesterol_mg')))
			if (r[k] !== '') micros[k] = Number(r[k]);
		const main = Object.fromEntries(MAIN.map((k) => [k, n(k)])) as Pick<
			Food,
			(typeof MAIN)[number]
		>;
		return { code: `TACO-${r.number}`, name: r.name, group: r.group, ...main, micros };
	});
}

const usda = existsSync('data/usda-foods.json')
	? (JSON.parse(readFileSync('data/usda-foods.json', 'utf8')) as Food[])
	: [];

const q = (v: string | number | null) =>
	v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`;

const rows = [...taco(), ...usda].map((f) => {
	const search = searchName([f.name, f.name_en].filter(Boolean).join(' '));
	const micros = JSON.stringify(
		Object.fromEntries(Object.entries(f.micros).map(([k, v]) => [k, round(v)]))
	);
	return `(${[f.code, f.name, search, f.group, ...MAIN.map((k) => round(f[k])), micros].map(q).join(', ')})`;
});

const [, ...unitLines] = readFileSync('data/food-units.csv', 'utf8').trim().split('\n');
const units = unitLines.map((line, i) => {
	const [code, unit, plural, grams] = line.split(';');
	return `(${[code, unit, plural, Number(grams.replace(',', '.')), i].map(q).join(', ')})`;
});

const sql = `-- Gerado por scripts/foods-build.ts. Não editar à mão.
-- Fontes: TACO 4ª ed. (NEPA/UNICAMP, 2011), USDA FoodData Central (domínio público) e
-- IBGE, POF 2008-2009: Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil (2011).
INSERT INTO foods (code, name, search_name, food_group, kcal, protein_g, carbs_g, fat_g, sat_fat_g, fiber_g, sodium_mg, micros) VALUES
${rows.join(',\n')}
ON CONFLICT (code) DO UPDATE SET
  name = excluded.name, search_name = excluded.search_name, food_group = excluded.food_group,
  kcal = excluded.kcal, protein_g = excluded.protein_g, carbs_g = excluded.carbs_g,
  fat_g = excluded.fat_g, sat_fat_g = excluded.sat_fat_g, fiber_g = excluded.fiber_g,
  sodium_mg = excluded.sodium_mg, micros = excluded.micros;

DELETE FROM food_units;
INSERT INTO food_units (food_code, unit, plural, grams, position) VALUES
${units.join(',\n')};
`;
writeFileSync('src/lib/server/db/foods.sql', sql);
console.log(
	`${rows.length} alimentos (${usda.length} do USDA), ${units.length} medidas → src/lib/server/db/foods.sql`
);
