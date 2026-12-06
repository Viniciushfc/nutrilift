import { db, tx } from '../db.ts';

import type { MealType } from '#lib/meals.ts';

export type Portion = { grams: number; unit: string | null; qty: number | null };

export type MealItem = {
	id: number;
	type: MealType;
	food_code: string;
	name: string;
	grams: number;
	unit: string | null;
	qty: number | null;
	diet_item_id: number | null;
	kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
};

export function addMealItem(
	userId: number,
	date: string,
	type: MealType,
	foodCode: string,
	portion: Portion
) {
	tx(() => {
		db.prepare(
			'INSERT INTO meals (user_id, date, type) VALUES (?, ?, ?) ON CONFLICT DO NOTHING'
		).run(userId, date, type);
		const meal = db
			.prepare('SELECT id FROM meals WHERE user_id = ? AND date = ? AND type = ?')
			.get(userId, date, type) as { id: number };
		db.prepare(
			'INSERT INTO meal_items (meal_id, food_code, grams, unit, qty) VALUES (?, ?, ?, ?, ?)'
		).run(meal.id, foodCode, portion.grams, portion.unit, portion.qty);
	});
}

export function dayItems(userId: number, date: string): MealItem[] {
	return db
		.prepare(
			`SELECT mi.id, m.type, mi.food_code, f.name, mi.grams, mi.unit, mi.qty, mi.diet_item_id,
			        mi.grams / 100.0 * f.kcal AS kcal, mi.grams / 100.0 * f.protein_g AS protein_g,
			        mi.grams / 100.0 * f.carbs_g AS carbs_g, mi.grams / 100.0 * f.fat_g AS fat_g
			 FROM meals m JOIN meal_items mi ON mi.meal_id = m.id JOIN foods f ON f.code = mi.food_code
			 WHERE m.user_id = ? AND m.date = ? ORDER BY mi.id`
		)
		.all(userId, date) as MealItem[];
}

export function itemFood(userId: number, itemId: number) {
	const row = db
		.prepare(
			`SELECT food_code FROM meal_items
			 WHERE id = ? AND meal_id IN (SELECT id FROM meals WHERE user_id = ?)`
		)
		.get(itemId, userId) as { food_code: string } | undefined;
	return row?.food_code;
}

export function updateItemPortion(userId: number, itemId: number, portion: Portion) {
	return db
		.prepare(
			`UPDATE meal_items SET grams = ?, unit = ?, qty = ? WHERE id = ?
			 AND meal_id IN (SELECT id FROM meals WHERE user_id = ?)`
		)
		.run(portion.grams, portion.unit, portion.qty, itemId, userId).changes;
}

export function deleteItem(userId: number, itemId: number) {
	return db
		.prepare(
			'DELETE FROM meal_items WHERE id = ? AND meal_id IN (SELECT id FROM meals WHERE user_id = ?)'
		)
		.run(itemId, userId).changes;
}
