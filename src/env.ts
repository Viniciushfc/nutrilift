import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Caminho do arquivo SQLite',
		schema: (value) => value || 'data/nutrilift.db'
	},
	AI_PROVIDER: {
		description: 'Provedor do coach IA: none (padrão, coach desligado), anthropic, gemini ou groq',
		schema: (value) => value || 'none'
	},
	AI_API_KEY: {
		description:
			'Chave do provedor de IA (obrigatória para gemini e groq). Vazia com anthropic: o SDK usa ANTHROPIC_API_KEY ou o login do `ant auth login`',
		schema: (value) => value ?? ''
	},
	AI_MODEL: {
		description: 'Modelo do coach. Vazio: claude-opus-5-5, gemini-3.8-flash ou openai/gpt-oss-120b',
		schema: (value) => value ?? ''
	}
});
