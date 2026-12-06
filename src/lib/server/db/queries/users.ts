import { db } from '../db.ts';

export function findUserByEmail(email: string) {
	return db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email) as
		{ id: number; email: string; password_hash: string } | undefined;
}

export function createUser(email: string, passwordHash: string): number | null {
	try {
		const r = db
			.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
			.run(email, passwordHash);
		return Number(r.lastInsertRowid);
	} catch (err) {
		if (String(err).includes('UNIQUE')) return null;
		throw err;
	}
}

export function deleteUser(id: number) {
	db.prepare('DELETE FROM users WHERE id = ?').run(id);
}
