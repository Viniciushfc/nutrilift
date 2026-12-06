import { db, tx } from '../db.ts';
import type { DaySet } from '#lib/workouts.ts';
import type { PlanSet } from '#lib/services/training.ts';

export type PlanItem = {
	id: number;
	exercise_id: number;
	name: string;
	muscle_group: string;
	sets: PlanSet[];
};

type PlanRow = Omit<PlanItem, 'sets'> & { weekday: number; sets: string };
const planSql = `SELECT p.id, p.weekday, p.exercise_id, e.name, e.muscle_group, p.sets
	FROM workout_plan_items p JOIN exercises e ON e.id = p.exercise_id
	WHERE p.user_id = ?`;
const toItem = (r: PlanRow): PlanItem => ({ ...r, sets: JSON.parse(r.sets) as PlanSet[] });

export function planFor(userId: number, weekday: number): PlanItem[] {
	const rows = db.prepare(`${planSql} AND p.weekday = ? ORDER BY p.id`).all(userId, weekday);
	return (rows as PlanRow[]).map(toItem);
}

export function planWeek(userId: number): PlanItem[][] {
	const week: PlanItem[][] = [[], [], [], [], [], [], []];
	const rows = db.prepare(`${planSql} ORDER BY p.weekday, p.id`).all(userId) as PlanRow[];
	for (const r of rows) week[r.weekday - 1].push(toItem(r));
	return week;
}

export function addPlanItem(userId: number, weekday: number, exerciseId: number, sets: PlanSet[]) {
	db.prepare(
		'INSERT INTO workout_plan_items (user_id, weekday, exercise_id, sets) VALUES (?, ?, ?, ?)'
	).run(userId, weekday, exerciseId, JSON.stringify(sets));
}

export function updatePlanItem(userId: number, id: number, sets: PlanSet[]) {
	return db
		.prepare('UPDATE workout_plan_items SET sets = ? WHERE id = ? AND user_id = ?')
		.run(JSON.stringify(sets), id, userId).changes;
}

export function deletePlanItem(userId: number, id: number) {
	return db.prepare('DELETE FROM workout_plan_items WHERE id = ? AND user_id = ?').run(id, userId)
		.changes;
}

export function copyPlan(userId: number, from: number, to: number[]) {
	type Row = { id: number; exercise_id: number };
	const items = (day: number) =>
		db
			.prepare(
				'SELECT id, exercise_id FROM workout_plan_items WHERE user_id = ? AND weekday = ? ORDER BY id'
			)
			.all(userId, day) as Row[];
	db.exec('BEGIN');
	try {
		for (const day of to.filter((d) => d !== from)) {
			const old = items(day);
			const added = items(from).map((src) => {
				const r = db
					.prepare(
						`INSERT INTO workout_plan_items (user_id, weekday, exercise_id, sets)
						 SELECT user_id, ?, exercise_id, sets FROM workout_plan_items WHERE id = ?`
					)
					.run(day, src.id);
				return { ...src, id: Number(r.lastInsertRowid) };
			});
			for (const o of old) {
				const i = added.findIndex((n) => n.exercise_id === o.exercise_id);
				if (i >= 0) {
					db.prepare('UPDATE workout_sets SET plan_item_id = ? WHERE plan_item_id = ?').run(
						added[i].id,
						o.id
					);
					added.splice(i, 1);
				}
				db.prepare('DELETE FROM workout_plan_items WHERE id = ?').run(o.id);
			}
		}
		db.exec('COMMIT');
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

export function daySets(userId: number, date: string): DaySet[] {
	return db
		.prepare(
			`SELECT s.id, s.exercise_id, e.name, s.set_number, s.reps, s.load_kg, s.plan_item_id
			 FROM workouts w JOIN workout_sets s ON s.workout_id = w.id JOIN exercises e ON e.id = s.exercise_id
			 WHERE w.user_id = ? AND w.date = ? ORDER BY s.id`
		)
		.all(userId, date) as DaySet[];
}

function dayWorkout(userId: number, date: string) {
	const w = db
		.prepare('SELECT id FROM workouts WHERE user_id = ? AND date = ? ORDER BY id LIMIT 1')
		.get(userId, date) as { id: number } | undefined;
	return (
		w?.id ??
		Number(
			db.prepare('INSERT INTO workouts (user_id, date) VALUES (?, ?)').run(userId, date)
				.lastInsertRowid
		)
	);
}

const insertSet = (
	workoutId: number,
	exerciseId: number,
	reps: number,
	load: number,
	planId: number | null,
	clientId: string | null = null
) =>
	db
		.prepare(
			`INSERT INTO workout_sets (workout_id, exercise_id, set_number, reps, load_kg, plan_item_id, client_id)
			 VALUES (?, ?, COALESCE((SELECT MAX(set_number) FROM workout_sets
			                        WHERE workout_id = ? AND exercise_id = ?), 0) + 1, ?, ?, ?, ?)
			 ON CONFLICT DO NOTHING`
		)
		.run(workoutId, exerciseId, workoutId, exerciseId, reps, load, planId, clientId);

export function addDaySet(
	userId: number,
	date: string,
	exerciseId: number,
	reps: number,
	load: number,
	clientId: string | null = null
) {
	tx(() => insertSet(dayWorkout(userId, date), exerciseId, reps, load, null, clientId));
}

export function checkPlanItem(userId: number, date: string, weekday: number, id: number) {
	db.exec('BEGIN');
	try {
		const p = db
			.prepare('SELECT * FROM workout_plan_items WHERE id = ? AND user_id = ? AND weekday = ?')
			.get(id, userId, weekday) as { exercise_id: number; sets: string } | undefined;
		const done =
			p &&
			db
				.prepare(
					`SELECT 1 FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
					 WHERE s.plan_item_id = ? AND w.user_id = ? AND w.date = ? LIMIT 1`
				)
				.get(id, userId, date);
		if (p && !done) {
			const workoutId = dayWorkout(userId, date);
			for (const set of JSON.parse(p.sets) as PlanSet[])
				insertSet(workoutId, p.exercise_id, set.reps, set.load_kg, id);
		}
		db.exec('COMMIT');
		return !!p;
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

export function updateDaySet(userId: number, setId: number, set: PlanSet) {
	return db
		.prepare(
			`UPDATE workout_sets SET reps = ?, load_kg = ? WHERE id = ?
			 AND workout_id IN (SELECT id FROM workouts WHERE user_id = ?)`
		)
		.run(set.reps, set.load_kg, setId, userId).changes;
}

export function uncheckPlanItem(userId: number, date: string, id: number) {
	return db
		.prepare(
			`DELETE FROM workout_sets WHERE plan_item_id = ?
			 AND workout_id IN (SELECT id FROM workouts WHERE user_id = ? AND date = ?)`
		)
		.run(id, userId, date).changes;
}
