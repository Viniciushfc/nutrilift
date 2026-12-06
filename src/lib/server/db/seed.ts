import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import foodsSql from './foods.sql?raw';

export function seedFoods(db: DatabaseSync, sql: string = foodsSql) {
	const hash = createHash('sha256').update(sql).digest('hex');
	const row = db.prepare("SELECT value FROM _meta WHERE key = 'foods_hash'").get() as
		{ value: string } | undefined;
	if (row?.value === hash) return false;
	db.exec('BEGIN');
	try {
		db.exec(sql);
		db.prepare(
			"INSERT INTO _meta (key, value) VALUES ('foods_hash', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value"
		).run(hash);
		db.exec('COMMIT');
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
	return true;
}
