import type { DatabaseSync } from 'node:sqlite';

const files = import.meta.glob<string>('./migrations/*.sql', {
	query: '?raw',
	import: 'default',
	eager: true
});

export function migrate(db: DatabaseSync) {
	db.exec(
		'CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)'
	);
	const done = new Set(
		(db.prepare('SELECT name FROM _migrations').all() as { name: string }[]).map((r) => r.name)
	);
	for (const path of Object.keys(files).sort()) {
		const name = path.split('/').pop()!;
		if (done.has(name)) continue;
		const fkOff = files[path].startsWith('-- foreign_keys: off');
		if (fkOff) db.exec('PRAGMA foreign_keys = OFF');
		db.exec('BEGIN');
		try {
			db.exec(files[path]);
			if (fkOff && db.prepare('PRAGMA foreign_key_check').all().length)
				throw new Error('chave estrangeira quebrada');
			db.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, datetime('now'))").run(
				name
			);
			db.exec('COMMIT');
		} catch (err) {
			db.exec('ROLLBACK');
			throw new Error(`Migration ${name} falhou`, { cause: err });
		} finally {
			if (fkOff) db.exec('PRAGMA foreign_keys = ON');
		}
	}
}
