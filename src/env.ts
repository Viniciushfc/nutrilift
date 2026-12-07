import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Caminho do arquivo SQLite',
		schema: (value) => value || 'data/nutrilift.db'
	},
	GEMINI_API_KEY: {
		description: 'Chave da API do Gemini (Google AI Studio). Vazia: modelos Gemini fora do chat',
		schema: (value) => value ?? ''
	},
	GROQ_API_KEY: {
		description: 'Chave da API do Groq. Vazia: modelos do Groq fora do chat',
		schema: (value) => value ?? ''
	},
	ANTHROPIC_API_KEY: {
		description: 'Chave da API da Anthropic (Claude). Vazia: modelos Claude fora do chat',
		schema: (value) => value ?? ''
	}
});
