import { db } from '../db.ts';
import { getProfile } from './profiles.ts';

export function exportUserData(userId: number) {
	const all = (sql: string) => db.prepare(sql).all(userId);
	return {
		exported_at: new Date().toISOString(),
		account: db.prepare('SELECT email, created_at FROM users WHERE id = ?').get(userId),
		profile: getProfile(userId),
		weights: all('SELECT date, weight_kg FROM weight_logs WHERE user_id = ? ORDER BY date'),
		meals: all(
			`SELECT m.date, m.type, mi.food_code, f.name AS food_name, mi.grams, mi.unit, mi.qty,
			        mi.diet_item_id IS NOT NULL AS from_diet
			 FROM meals m JOIN meal_items mi ON mi.meal_id = m.id JOIN foods f ON f.code = mi.food_code
			 WHERE m.user_id = ? ORDER BY m.date, m.type`
		),
		diet: all(
			`SELECT d.weekday, d.type, d.food_code, f.name AS food_name, d.grams, d.unit, d.qty
			 FROM diet_items d JOIN foods f ON f.code = d.food_code
			 WHERE d.user_id = ? ORDER BY d.weekday, d.id`
		),
		workouts: all(
			`SELECT w.date, w.notes, e.name AS exercise, s.set_number, s.reps, s.load_kg,
			        s.plan_item_id IS NOT NULL AS from_plan
			 FROM workouts w JOIN workout_sets s ON s.workout_id = w.id JOIN exercises e ON e.id = s.exercise_id
			 WHERE w.user_id = ? ORDER BY w.date, s.id`
		),
		workout_plan: (
			all(
				`SELECT p.weekday, e.name AS exercise, p.sets
				 FROM workout_plan_items p JOIN exercises e ON e.id = p.exercise_id
				 WHERE p.user_id = ? ORDER BY p.weekday, p.id`
			) as { sets: string }[]
		).map((r) => ({ ...r, sets: JSON.parse(r.sets) as unknown })),
		coach_messages: all(
			'SELECT role, content, created_at FROM ai_messages WHERE user_id = ? ORDER BY id'
		)
	};
}
