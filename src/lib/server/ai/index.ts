import { ANTHROPIC_API_KEY, GEMINI_API_KEY, GROQ_API_KEY } from '$app/env/private';
import { AI_MODELS, AI_PROVIDERS } from '#lib/aiModels.ts';
import { withFallback, type AiProvider } from './provider.ts';
import { anthropicProvider } from './anthropic.ts';
import { geminiProvider } from './gemini.ts';
import { groqProvider } from './groq.ts';

const KEYS = { gemini: GEMINI_API_KEY, groq: GROQ_API_KEY, anthropic: ANTHROPIC_API_KEY };
const MAKE = { gemini: geminiProvider, groq: groqProvider, anthropic: anthropicProvider };

export const availableModels = () => AI_MODELS.filter((m) => KEYS[m.provider]);

export function getProvider(model = ''): AiProvider | null {
	const models = availableModels();
	const first = models.find((m) => m.id === model) ?? models[0];
	if (!first) return null;
	const backups = AI_PROVIDERS.filter((p) => p !== first.provider).flatMap(
		(p) => models.find((m) => m.provider === p) ?? []
	);
	return withFallback([first, ...backups].map((m) => MAKE[m.provider](KEYS[m.provider], m.id)));
}
