import { CoachError, NO_ANSWER, REFUSED, providerCall, type AiProvider } from './provider.ts';
import { httpClient } from '../http.ts';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

type Part = { text?: string; thought?: boolean };
type Reply = {
	candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
	promptFeedback?: { blockReason?: string };
};
const BLOCKED = ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'];

export function geminiProvider(apiKey: string, model: string): AiProvider {
	const http = httpClient('Gemini', {
		baseURL: BASE,
		headers: { 'x-goog-api-key': apiKey },
		timeout: 120_000
	});
	const path = `/${model || 'gemini-3.8-flash'}:generateContent`;
	return {
		async complete({ instructions, data }, history, { search = false } = {}) {
			const r = await providerCall(
				http.post<Reply>(path, {
					systemInstruction: { parts: [{ text: instructions }, { text: data }] },
					contents: history.map((m) => ({
						role: m.role === 'assistant' ? 'model' : 'user',
						parts: [{ text: m.content }]
					})),
					...(search
						? { tools: [{ google_search: {} }] }
						: { generationConfig: { responseMimeType: 'application/json' } })
				})
			);
			const c = r.candidates?.[0];
			if (r.promptFeedback?.blockReason || BLOCKED.includes(c?.finishReason ?? ''))
				throw new CoachError(REFUSED);
			const text = (c?.content?.parts ?? [])
				.flatMap((p) => (p.text && !p.thought ? [p.text] : []))
				.join('')
				.trim();
			if (!text) throw new CoachError(NO_ANSWER);
			return text;
		}
	};
}
