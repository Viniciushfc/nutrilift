import { db } from '../db.ts';
import { MUSCLE_GROUPS_LABELS } from '#lib/workouts.ts';
import { field } from '#lib/utils/form.ts';

export type Exercise = { id: number; name: string; muscle_group: string };
export type WorkoutSet = {
	id: number;
	exercise_id: number;
	name: string;
	muscle_group: string;
	set_number: number;
	reps: number;
	load_kg: number;
};

export function listExercises(userId: number): Exercise[] {
	return db
		.prepare(
			'SELECT id, name, muscle_group FROM exercises WHERE user_id IS NULL OR user_id = ? ORDER BY name'
		)
		.all(userId) as Exercise[];
}

export function pickExercise(userId: number, form: FormData): { id: number } | { error: string } {
	const value = field(form, 'exercise');
	if (value !== 'new') {
		const id = Number(value);
		return listExercises(userId).some((e) => e.id === id)
			? { id }
			: { error: 'Escolha o exercício.' };
	}
	return exerciseByName(userId, field(form, 'exercise_name'), field(form, 'muscle_group'));
}

export function exerciseByName(
	userId: number,
	rawName: string,
	group: string
): { id: number } | { error: string } {
	const name = rawName.trim().replace(/\s+/g, ' ');
	if (!name || name.length > 60) return { error: 'Digite o nome do exercício (até 60 letras).' };
	const found = db
		.prepare(
			`SELECT id FROM exercises WHERE (user_id IS NULL OR user_id = ?) AND name = ? COLLATE NOCASE
			 ORDER BY user_id IS NOT NULL LIMIT 1`
		)
		.get(userId, name) as { id: number } | undefined;
	if (found) return found;
	if (!Object.hasOwn(MUSCLE_GROUPS_LABELS, group))
		return { error: 'Escolha o grupo muscular do exercício.' };
	const r = db
		.prepare('INSERT INTO exercises (user_id, name, muscle_group) VALUES (?, ?, ?)')
		.run(userId, name, group);
	return { id: Number(r.lastInsertRowid) };
}

export function getWorkout(userId: number, id: number) {
	const w = db
		.prepare('SELECT id, date, notes FROM workouts WHERE id = ? AND user_id = ?')
		.get(id, userId) as { id: number; date: string; notes: string | null } | undefined;
	if (!w) return undefined;
	const sets = db
		.prepare(
			`SELECT s.id, s.exercise_id, e.name, e.muscle_group, s.set_number, s.reps, s.load_kg
			 FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
			 WHERE s.workout_id = ? ORDER BY s.id`
		)
		.all(id) as WorkoutSet[];
	return { ...w, sets };
}

export function deleteWorkout(userId: number, id: number) {
	return db.prepare('DELETE FROM workouts WHERE id = ? AND user_id = ?').run(id, userId).changes;
}

export function addSet(
	userId: number,
	workoutId: number,
	exerciseId: number,
	reps: number,
	loadKg: number
) {
	const r = db
		.prepare(
			`INSERT INTO workout_sets (workout_id, exercise_id, set_number, reps, load_kg)
			 SELECT w.id, ?, COALESCE((SELECT MAX(set_number) FROM workout_sets
			                           WHERE workout_id = w.id AND exercise_id = ?), 0) + 1, ?, ?
			 FROM workouts w WHERE w.id = ? AND w.user_id = ?`
		)
		.run(exerciseId, exerciseId, reps, loadKg, workoutId, userId);
	return r.changes > 0;
}

export function deleteSet(userId: number, setId: number) {
	return db
		.prepare(
			'DELETE FROM workout_sets WHERE id = ? AND workout_id IN (SELECT id FROM workouts WHERE user_id = ?)'
		)
		.run(setId, userId).changes;
}

export function listWorkouts(userId: number, limit = 30) {
	return db
		.prepare(
			`SELECT w.id, w.date, COUNT(s.id) AS sets,
			        COALESCE(SUM(s.reps * s.load_kg), 0) AS volume,
			        COALESCE(GROUP_CONCAT(DISTINCT e.muscle_group), '') AS groups
			 FROM workouts w
			 LEFT JOIN workout_sets s ON s.workout_id = w.id
			 LEFT JOIN exercises e    ON e.id = s.exercise_id
			 WHERE w.user_id = ? GROUP BY w.id HAVING COUNT(s.id) > 0 ORDER BY w.date DESC, w.id DESC LIMIT ?`
		)
		.all(userId, limit) as {
		id: number;
		date: string;
		sets: number;
		volume: number;
		groups: string;
	}[];
}

export function volumeByGroup(userId: number, from: string, to: string) {
	return db
		.prepare(
			`SELECT e.muscle_group, SUM(s.reps * s.load_kg) AS volume, COUNT(*) AS sets
			 FROM workouts w JOIN workout_sets s ON s.workout_id = w.id JOIN exercises e ON e.id = s.exercise_id
			 WHERE w.user_id = ? AND w.date BETWEEN ? AND ?
			 GROUP BY e.muscle_group ORDER BY volume DESC`
		)
		.all(userId, from, to) as { muscle_group: string; volume: number; sets: number }[];
}

export function personalRecords(userId: number) {
	return db
		.prepare(
			`SELECT name, load_kg, reps, date FROM (
			   SELECT e.name, s.load_kg, s.reps, w.date,
			          ROW_NUMBER() OVER (PARTITION BY s.exercise_id
			                             ORDER BY s.load_kg DESC, s.reps DESC, w.date) AS rn
			   FROM workouts w JOIN workout_sets s ON s.workout_id = w.id JOIN exercises e ON e.id = s.exercise_id
			   WHERE w.user_id = ? AND s.load_kg > 0)
			 WHERE rn = 1 ORDER BY name`
		)
		.all(userId) as { name: string; load_kg: number; reps: number; date: string }[];
}
