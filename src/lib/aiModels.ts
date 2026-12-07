export const AI_PROVIDERS = ['gemini', 'groq', 'anthropic'] as const;
export type AiProviderId = (typeof AI_PROVIDERS)[number];
export type AiModel = { id: string; provider: AiProviderId; label: string };

export const AI_MODELS: AiModel[] = [
	{ id: 'gemini-3.8-flash', provider: 'gemini', label: 'Gemini 3.8 Flash' },
	{ id: 'gemini-4-hydrogen', provider: 'gemini', label: 'Gemini 4 Hydrogen' },
	{ id: 'openai/gpt-oss-120b', provider: 'groq', label: 'GPT-OSS 120B (Groq)' },
	{ id: 'openai/gpt-oss-20b', provider: 'groq', label: 'GPT-OSS 20B (Groq)' },
	{ id: 'claude-sonnet-5-5', provider: 'anthropic', label: 'Claude Sonnet 5.5' },
	{ id: 'claude-opus-5-5', provider: 'anthropic', label: 'Claude Opus 5.5' },
	{ id: 'claude-haiku-5-5', provider: 'anthropic', label: 'Claude Haiku 5.5' }
];
