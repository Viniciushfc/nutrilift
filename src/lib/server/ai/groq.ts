import { CoachError, NO_ANSWER, providerCall, type AiProvider } from './provider.ts';
import { httpClient } from '../http.ts';

const BASE = 'https://api.groq.com/openai/v1';

type Reply = {
	choices?: { message?: { content?: string | null }; finish_reason?: string }[];
};

export function groqProvider(apiKey: string, model: string): AiProvider {
	const http = httpClient('Groq', {
		baseURL: BASE,
		headers: { authorization: `Bearer ${apiKey}` },
		timeout: 120_000
	});
	return {
		async complete({ instructions, data }, history, { search = false } = {}) {
			const r = await providerCall(
				http.post<Reply>('/chat/completions', {
					model: model || 'openai/gpt-oss-120b',
					messages: [{ role: 'system', content: `${instructions}\n\n${data}` }, ...history],
					...(search
						? { tools: [{ type: 'browser_search' }] }
						: { response_format: { type: 'json_object' }, reasoning_effort: 'low' })
				})
			);
			if (r.choices?.[0]?.finish_reason === 'length')
				throw new CoachError('O coach não terminou a resposta. Tente de novo.');
			const text = r.choices?.[0]?.message?.content?.trim();
			if (!text) throw new CoachError(NO_ANSWER);
			return text;
		}
	};
}
