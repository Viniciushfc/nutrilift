import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './db/db.ts';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = 'session';
export const SESSION_DAYS = 30;
export const sessionCookie = (url: URL) =>
	({ path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:' }) as const;

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const hash = await scryptAsync(password, salt, 64);
	return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const [saltHex, hashHex] = stored.split(':');
	if (!saltHex || !hashHex) return false;
	const expected = Buffer.from(hashHex, 'hex');
	const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
	return timingSafeEqual(actual, expected);
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export function createSession(userId: number): { token: string; expires: Date } {
	const token = randomBytes(32).toString('base64url');
	const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
	db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
		sha256(token),
		userId,
		expires.toISOString()
	);
	return { token, expires };
}

export function getSessionUser(token: string): App.Locals['user'] {
	const row = db
		.prepare(
			`SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
			 WHERE s.id = ? AND s.expires_at > ?`
		)
		.get(sha256(token), new Date().toISOString()) as { id: number; email: string } | undefined;
	return row ? { id: row.id, email: row.email } : null;
}

export function deleteSession(token: string) {
	db.prepare('DELETE FROM sessions WHERE id = ?').run(sha256(token));
}

const attempts = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function tooManyAttempts(email: string, now = Date.now()): boolean {
	const recent = (attempts.get(email) ?? []).filter((t) => now - t < WINDOW_MS);
	attempts.set(email, recent);
	return recent.length >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(email: string, now = Date.now()) {
	attempts.set(email, [...(attempts.get(email) ?? []), now]);
}

export function clearAttempts(email: string) {
	attempts.delete(email);
}
