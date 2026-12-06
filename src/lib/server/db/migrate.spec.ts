import { readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';

describe('migrate', () => {
	it('cria o schema e é idempotente', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db);
		migrate(db);
		const tables = (
			db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]
		).map((t) => t.name);
		expect(tables).toEqual(
			expect.arrayContaining(['users', 'profiles', 'foods', 'meals', 'meal_items', 'workouts'])
		);
		const files = readdirSync(new URL('./migrations', import.meta.url)).filter((f) =>
			f.endsWith('.sql')
		);
		expect(db.prepare('SELECT count(*) AS n FROM _migrations').get()).toEqual({ n: files.length });
	});

	it('aplica as constraints do schema', () => {
		const db = new DatabaseSync(':memory:');
		db.exec('PRAGMA foreign_keys = ON');
		migrate(db);
		db.prepare("INSERT INTO users (email, password_hash) VALUES ('a@b.c', 'x')").run();
		expect(() =>
			db
				.prepare(
					"INSERT INTO profiles (user_id, name, sex, birth_date, height_cm, daily_activity, goal) VALUES (1, 'A', 'M', '1990-01-01', 170, 'sitting', 'bulk')"
				)
				.run()
		).toThrow(/CHECK/);
		expect(() =>
			db
				.prepare(
					"INSERT INTO profiles (user_id, name, sex, birth_date, height_cm, daily_activity, goal, activities) VALUES (1, 'A', 'M', '1990-01-01', 170, 'sitting', 'lose', 'não é json')"
				)
				.run()
		).toThrow(/CHECK/);
	});
});
