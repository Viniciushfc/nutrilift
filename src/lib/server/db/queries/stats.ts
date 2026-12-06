import { db } from '../db.ts';

export type DayTotals = {
	date: string;
	kcal: number;
	protein_g: number;
	carbs_g: number;
	fat_g: number;
	sat_fat_g: number;
	fiber_g: number;
	sodium_mg: number;
};

export function dailyTotals(userId: number, from: string, to: string): DayTotals[] {
	return db
		.prepare(
			`SELECT m.date,
			        COALESCE(SUM(mi.grams / 100.0 * f.kcal), 0)      AS kcal,
			        COALESCE(SUM(mi.grams / 100.0 * f.protein_g), 0) AS protein_g,
			        COALESCE(SUM(mi.grams / 100.0 * f.carbs_g), 0)   AS carbs_g,
			        COALESCE(SUM(mi.grams / 100.0 * f.fat_g), 0)     AS fat_g,
			        COALESCE(SUM(mi.grams / 100.0 * f.sat_fat_g), 0) AS sat_fat_g,
			        COALESCE(SUM(mi.grams / 100.0 * f.fiber_g), 0)   AS fiber_g,
			        COALESCE(SUM(mi.grams / 100.0 * f.sodium_mg), 0) AS sodium_mg
			 FROM meals m
			 JOIN meal_items mi ON mi.meal_id = m.id
			 JOIN foods f       ON f.code = mi.food_code
			 WHERE m.user_id = ? AND m.date BETWEEN ? AND ?
			 GROUP BY m.date ORDER BY m.date`
		)
		.all(userId, from, to) as DayTotals[];
}

export function microTotals(userId: number, from: string, to: string): Record<string, number> {
	const rows = db
		.prepare(
			`SELECT mi.grams, f.micros FROM meals m
			 JOIN meal_items mi ON mi.meal_id = m.id JOIN foods f ON f.code = mi.food_code
			 WHERE m.user_id = ? AND m.date BETWEEN ? AND ?`
		)
		.all(userId, from, to) as { grams: number; micros: string }[];
	const sum: Record<string, number> = {};
	for (const r of rows)
		for (const [k, v] of Object.entries(JSON.parse(r.micros) as Record<string, number>))
			sum[k] = (sum[k] ?? 0) + (r.grams / 100) * v;
	return sum;
}
