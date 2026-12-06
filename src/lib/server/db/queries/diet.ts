import { db } from '../db.ts';
import type { MealType } from '#lib/meals.ts';
import type { Portion } from './meals.ts';

export type DietItem = {
	id: number;
	type: MealType;
	food_code: string;
	name: string;
	grams: number;
	unit: string | null;
	qty: number | null;
	kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
};

export function dietFor(userId: number, weekday: number): DietItem[] {
	return db
		.prepare(
			`SELECT d.id, d.type, d.food_code, f.name, d.grams, d.unit, d.qty,
			        d.grams / 100.0 * f.kcal AS kcal, d.grams / 100.0 * f.protein_g AS protein_g,
			        d.grams / 100.0 * f.carbs_g AS carbs_g, d.grams / 100.0 * f.fat_g AS fat_g
			 FROM diet_items d JOIN foods f ON f.code = d.food_code
			 WHERE d.user_id = ? AND d.weekday = ? ORDER BY d.id`
		)
		.all(userId, weekday) as DietItem[];
}

export function addDietItem(
	userId: number,
	weekday: number,
	type: MealType,
	foodCode: string,
	p: Portion
) {
	db.prepare(
		`INSERT INTO diet_items (user_id, weekday, type, food_code, grams, unit, qty)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`
	).run(userId, weekday, type, foodCode, p.grams, p.unit, p.qty);
}

export function dietItemFood(userId: number, id: number) {
	const row = db
		.prepare('SELECT food_code FROM diet_items WHERE id = ? AND user_id = ?')
		.get(id, userId) as { food_code: string } | undefined;
	return row?.food_code;
}

export function updateDietItem(userId: number, id: number, p: Portion) {
	return db
		.prepare('UPDATE diet_items SET grams = ?, unit = ?, qty = ? WHERE id = ? AND user_id = ?')
		.run(p.grams, p.unit, p.qty, id, userId).changes;
}

export function deleteDietItem(userId: number, id: number) {
	return db.prepare('DELETE FROM diet_items WHERE id = ? AND user_id = ?').run(id, userId).changes;
}

export function copyDiet(userId: number, from: number, to: number[]) {
	type Row = { id: number; type: string; food_code: string };
	const items = (day: number) =>
		db
			.prepare(
				'SELECT id, type, food_code FROM diet_items WHERE user_id = ? AND weekday = ? ORDER BY id'
			)
			.all(userId, day) as Row[];
	db.exec('BEGIN');
	try {
		for (const day of to.filter((d) => d !== from)) {
			const old = items(day);
			const added = items(from).map((src) => {
				const r = db
					.prepare(
						`INSERT INTO diet_items (user_id, weekday, type, food_code, grams, unit, qty)
						 SELECT user_id, ?, type, food_code, grams, unit, qty FROM diet_items WHERE id = ?`
					)
					.run(day, src.id);
				return { ...src, id: Number(r.lastInsertRowid) };
			});
			for (const o of old) {
				const i = added.findIndex((n) => n.type === o.type && n.food_code === o.food_code);
				if (i >= 0) {
					db.prepare('UPDATE meal_items SET diet_item_id = ? WHERE diet_item_id = ?').run(
						added[i].id,
						o.id
					);
					added.splice(i, 1);
				}
				db.prepare('DELETE FROM diet_items WHERE id = ?').run(o.id);
			}
		}
		db.exec('COMMIT');
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

export function checkDietItem(userId: number, date: string, weekday: number, id: number) {
	db.exec('BEGIN');
	try {
		const d = db
			.prepare('SELECT * FROM diet_items WHERE id = ? AND user_id = ? AND weekday = ?')
			.get(id, userId, weekday) as
			| {
					type: MealType;
					food_code: string;
					grams: number;
					unit: string | null;
					qty: number | null;
			  }
			| undefined;
		if (d) {
			db.prepare(
				'INSERT INTO meals (user_id, date, type) VALUES (?, ?, ?) ON CONFLICT DO NOTHING'
			).run(userId, date, d.type);
			db.prepare(
				`INSERT INTO meal_items (meal_id, food_code, grams, unit, qty, diet_item_id)
				 SELECT id, ?, ?, ?, ?, ? FROM meals WHERE user_id = ? AND date = ? AND type = ?
				 ON CONFLICT DO NOTHING`
			).run(d.food_code, d.grams, d.unit, d.qty, id, userId, date, d.type);
		}
		db.exec('COMMIT');
		return !!d;
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

export function uncheckDietItem(userId: number, date: string, id: number) {
	return db
		.prepare(
			`DELETE FROM meal_items WHERE diet_item_id = ?
			 AND meal_id IN (SELECT id FROM meals WHERE user_id = ? AND date = ?)`
		)
		.run(id, userId, date).changes;
}
