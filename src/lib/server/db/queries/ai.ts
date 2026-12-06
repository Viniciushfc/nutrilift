import { db } from '../db.ts';
import type { ChatMessage } from '#lib/server/ai/provider.ts';

export const DAILY_LIMIT = 30;
export const HISTORY_SENT = 2;

export function chatHistory(userId: number, limit = 100) {
	return (
		db
			.prepare(
				'SELECT id, role, content FROM ai_messages WHERE user_id = ? ORDER BY id DESC LIMIT ?'
			)
			.all(userId, limit) as unknown as (ChatMessage & { id: number })[]
	).reverse();
}

export function sentLast24h(userId: number) {
	return (
		db
			.prepare(
				"SELECT count(*) AS n FROM ai_usage WHERE user_id = ? AND created_at > datetime('now', '-1 day')"
			)
			.get(userId) as { n: number }
	).n;
}

export function saveExchange(
	userId: number,
	question: string,
	answer: string,
	withAnswer?: (answerId: number) => void
) {
	const ins = db.prepare('INSERT INTO ai_messages (user_id, role, content) VALUES (?, ?, ?)');
	db.exec('BEGIN');
	try {
		ins.run(userId, 'user', question);
		const answerId = Number(ins.run(userId, 'assistant', answer).lastInsertRowid);
		withAnswer?.(answerId);
		db.prepare('INSERT INTO ai_usage (user_id) VALUES (?)').run(userId);
		db.prepare(
			"DELETE FROM ai_usage WHERE user_id = ? AND created_at <= datetime('now', '-1 day')"
		).run(userId);
		db.exec('COMMIT');
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

export function clearChat(userId: number) {
	db.prepare('DELETE FROM ai_messages WHERE user_id = ?').run(userId);
}
