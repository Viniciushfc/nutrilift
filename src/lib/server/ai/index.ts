import { AI_API_KEY, AI_MODEL, AI_PROVIDER } from '$app/env/private';
import type { AiProvider } from './provider.ts';
import { anthropicProvider } from './anthropic.ts';
import { geminiProvider } from './gemini.ts';
import { groqProvider } from './groq.ts';

export function getProvider(): AiProvider | null {
	switch (AI_PROVIDER) {
		case 'none':
			return null;
		case 'anthropic':
			return anthropicProvider(AI_API_KEY, AI_MODEL);
		case 'gemini':
			return geminiProvider(needKey(), AI_MODEL);
		case 'groq':
			return groqProvider(needKey(), AI_MODEL);
		default:
			throw new Error(
				`AI_PROVIDER desconhecido: ${AI_PROVIDER} (use none, anthropic, gemini ou groq)`
			);
	}
}

function needKey() {
	if (!AI_API_KEY) throw new Error(`AI_PROVIDER=${AI_PROVIDER} precisa de AI_API_KEY`);
	return AI_API_KEY;
}

export function coachEnabled() {
	try {
		return getProvider() !== null;
	} catch (err) {
		console.error('[coach]', err instanceof Error ? err.message : err);
		return false;
	}
}
