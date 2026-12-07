import type { Goal } from '#lib/types.ts';
import { HttpError } from '../http.ts';

export interface CoachContext {
	goal: Goal;
	sex: 'M' | 'F';
	age: number;
	heightCm: number;
	weightKg: number;
	targets: { kcal: number; proteinG: number; carbsG: number; fatG: number };
	today: { kcal: number; proteinG: number; carbsG: number; fatG: number };
	last7Days: { date: string; kcal: number; proteinG: number; carbsG: number; fatG: number }[];
	details: string;
	screen?: string;
}
export interface ChatMessage {
	role: 'user' | 'assistant';
	content: string;
}
export interface CoachPrompt {
	instructions: string;
	data: string;
}

export interface AiProvider {
	complete(
		prompt: CoachPrompt,
		messages: ChatMessage[],
		opts?: { search?: boolean }
	): Promise<string>;
}

export class CoachError extends Error {}

export const REFUSED = 'O coach não pode ajudar com esse pedido. Tente perguntar de outro jeito.';
const UNAVAILABLE = 'O coach não está disponível agora';
export const BUSY = `${UNAVAILABLE}: o serviço de IA atingiu o limite de uso. Tente de novo em alguns minutos.`;
export const DOWN = `${UNAVAILABLE}: o serviço de IA não respondeu a tempo. Tente de novo em alguns minutos.`;
export function busyMessage(waitMs: number | null | undefined) {
	if (waitMs == null) return BUSY;
	const min = Math.max(1, Math.ceil(waitMs / 60_000));
	return `${UNAVAILABLE}: o serviço de IA atingiu o limite de uso. Tente de novo em ${min === 1 ? '1 minuto' : `${min} minutos`}.`;
}
export const BAD_KEY = 'O coach IA está mal configurado (chave inválida).';
export const NO_ANSWER = 'O coach IA não respondeu. Tente de novo.';

export async function providerCall<T>(request: Promise<{ data: T }>): Promise<T> {
	try {
		return (await request).data;
	} catch (err) {
		if (!(err instanceof HttpError)) throw err;
		if (err.kind === 'rate_limit') throw new CoachError(busyMessage(err.retryAfterMs));
		if (err.kind === 'auth') throw new CoachError(BAD_KEY);
		if (err.kind === 'timeout' || err.kind === 'network' || err.kind === 'server')
			throw new CoachError(DOWN, { cause: err });
		throw new CoachError(NO_ANSWER, { cause: err });
	}
}

export function withFallback(chain: AiProvider[]): AiProvider {
	const failed = new Set<AiProvider>();
	return {
		async complete(...args) {
			let last: CoachError | undefined;
			for (const p of chain.filter((p) => !failed.has(p))) {
				try {
					return await p.complete(...args);
				} catch (err) {
					if (!(err instanceof CoachError) || err.message === REFUSED) throw err;
					failed.add(p);
					last = err;
				}
			}
			throw last ?? new CoachError(DOWN);
		}
	};
}
