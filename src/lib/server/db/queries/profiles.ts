import type { Profile } from '#lib/types.ts';
import { db } from '../db.ts';
import { todayIn } from '#lib/utils/dates.ts';

type ProfileRow = Omit<Profile, 'activities'> & { activities: string };

export function getProfile(userId: number): Profile | undefined {
	const r = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) as
		ProfileRow | undefined;
	return r && { ...r, activities: JSON.parse(r.activities) as Profile['activities'] };
}

export function saveProfile(p: Profile) {
	db.prepare(
		`INSERT INTO profiles (user_id, name, sex, birth_date, height_cm, daily_activity, activities,
		                       goal, goal_pace, target_weight_kg, timezone, kcal_override)
		 VALUES (:user_id, :name, :sex, :birth_date, :height_cm, :daily_activity, :activities,
		         :goal, :goal_pace, :target_weight_kg, :timezone, :kcal_override)
		 ON CONFLICT (user_id) DO UPDATE SET
		   name = excluded.name, sex = excluded.sex, birth_date = excluded.birth_date,
		   height_cm = excluded.height_cm, daily_activity = excluded.daily_activity,
		   activities = excluded.activities, goal = excluded.goal, goal_pace = excluded.goal_pace,
		   target_weight_kg = excluded.target_weight_kg, timezone = excluded.timezone,
		   kcal_override = excluded.kcal_override`
	).run({ ...p, activities: JSON.stringify(p.activities) });
}

export function latestWeight(userId: number): number | undefined {
	const row = db
		.prepare('SELECT weight_kg FROM weight_logs WHERE user_id = ? ORDER BY date DESC LIMIT 1')
		.get(userId) as { weight_kg: number } | undefined;
	return row?.weight_kg;
}

export function logWeight(userId: number, date: string, weightKg: number) {
	db.prepare(
		`INSERT INTO weight_logs (user_id, date, weight_kg) VALUES (?, ?, ?)
		 ON CONFLICT (user_id, date) DO UPDATE SET weight_kg = excluded.weight_kg`
	).run(userId, date, weightKg);
}

export function weightHistory(userId: number, limit = 90) {
	return db
		.prepare('SELECT date, weight_kg FROM weight_logs WHERE user_id = ? ORDER BY date DESC LIMIT ?')
		.all(userId, limit) as { date: string; weight_kg: number }[];
}

export const userToday = (userId: number) =>
	todayIn(getProfile(userId)?.timezone ?? 'America/Sao_Paulo');
