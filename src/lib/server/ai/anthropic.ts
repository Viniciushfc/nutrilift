import Anthropic from '@anthropic-ai/sdk';
import {
	BAD_KEY,
	CoachError,
	DOWN,
	NO_ANSWER,
	REFUSED,
	busyMessage,
	type AiProvider
} from './provider.ts';
import { retryAfterMs } from '../http.ts';

export function anthropicProvider(apiKey: string, model: string): AiProvider {
	const client = new Anthropic({ apiKey });
	return {
		async complete({ instructions, data }, history, { search = false } = {}) {
			const messages: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({
				role: m.role,
				content: m.content
			}));
			const ask = () =>
				call(() =>
					client.beta.messages.create({
						model: model || 'claude-sonnet-5-5',
						max_tokens: 16000,
						output_config: { effort: 'medium' },
						betas: ['server-side-fallback-2026-07-01'],
						fallbacks: 'default',
						system: [
							{ type: 'text', text: instructions, cache_control: { type: 'ephemeral' } },
							{ type: 'text', text: data }
						],
						...(search && {
							tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3 }]
						}),
						messages
					})
				);
			let res = await ask();
			for (let i = 0; i < 3 && res.stop_reason === 'pause_turn'; i++) {
				messages.push({ role: 'assistant', content: res.content });
				res = await ask();
			}
			if (res.stop_reason === 'refusal') throw new CoachError(REFUSED);
			const text = res.content
				.flatMap((b) => (b.type === 'text' ? [b.text] : []))
				.join('')
				.trim();
			if (!text) throw new CoachError(NO_ANSWER);
			return text;
		}
	};
}

async function call<T>(request: () => Promise<T>) {
	try {
		return await request();
	} catch (err) {
		if (err instanceof Anthropic.RateLimitError)
			throw new CoachError(busyMessage(retryAfterMs(err.headers?.get('retry-after'))));
		if (err instanceof Anthropic.APIConnectionError || err instanceof Anthropic.InternalServerError)
			throw new CoachError(DOWN, { cause: err });
		if (err instanceof Anthropic.AuthenticationError) throw new CoachError(BAD_KEY);
		if (err instanceof Anthropic.AnthropicError) {
			console.error('[coach] erro do provedor Anthropic:', err);
			throw new CoachError(NO_ANSWER, { cause: err });
		}
		throw err;
	}
}
