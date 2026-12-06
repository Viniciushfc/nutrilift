import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DATABASE_PATH } from '$app/env/private';
import { migrate } from './migrate.ts';
import { seedFoods } from './seed.ts';

mkdirSync(dirname(DATABASE_PATH), { recursive: true });

export const db = new DatabaseSync(DATABASE_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
migrate(db);
seedFoods(db);

export function tx<T>(fn: () => T): T {
	db.exec('SAVEPOINT tx');
	try {
		const r = fn();
		db.exec('RELEASE tx');
		return r;
	} catch (err) {
		db.exec('ROLLBACK TO tx');
		db.exec('RELEASE tx');
		throw err;
	}
}
