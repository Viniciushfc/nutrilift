import { db } from '../db.ts';
import type { FoodUnit } from '#lib/portion.ts';
import { searchName } from '#lib/utils/search.ts';

export type Food = {
	code: string;
	name: string;
	food_group: string;
	kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
	sat_fat_g: number | null;
	fiber_g: number | null;
	sodium_mg: number | null;
	micros: Record<string, number>;
};

export function searchFoods(query: string, limit = 25) {
	const words = searchName(query).split(/\s+/).filter(Boolean).slice(0, 5);
	if (!words.length || words.join('').length < 2) return [];
	const like = (w: string) => '%' + w.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
	const where = words.map(() => "search_name LIKE ? ESCAPE '\\'").join(' AND ');
	return db
		.prepare(
			`SELECT code, name, food_group, kcal FROM foods WHERE ${where}
			 ORDER BY search_name LIKE ? ESCAPE '\\' DESC, length(name), name LIMIT ?`
		)
		.all(...words.map(like), words[0].replace(/[\\%_]/g, (c) => '\\' + c) + '%', limit) as Pick<
		Food,
		'code' | 'name' | 'food_group' | 'kcal'
	>[];
}

export function getFood(code: string): Food | undefined {
	const row = db.prepare('SELECT * FROM foods WHERE code = ?').get(code) as
		(Omit<Food, 'micros'> & { micros: string }) | undefined;
	return row && { ...row, micros: JSON.parse(row.micros) as Record<string, number> };
}

export function foodUnits(codes: string[]): Record<string, FoodUnit[]> {
	const out: Record<string, FoodUnit[]> = {};
	if (!codes.length) return out;
	const rows = db
		.prepare(
			`SELECT food_code, unit, plural, grams FROM food_units
			 WHERE food_code IN (${codes.map(() => '?').join(', ')}) ORDER BY position`
		)
		.all(...codes) as (FoodUnit & { food_code: string })[];
	for (const { food_code, ...u } of rows) (out[food_code] ??= []).push(u);
	return out;
}
