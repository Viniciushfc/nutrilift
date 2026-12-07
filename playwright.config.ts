import { defineConfig } from '@playwright/test';

const PORT = 4173;
export default defineConfig({
	testDir: 'e2e',
	fullyParallel: false,
	retries: 0,
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: 'chrome',
		locale: 'pt-BR',
		timezoneId: 'America/Sao_Paulo',
		trace: 'retain-on-failure'
	},
	webServer: {
		command: `rm -f data/e2e.db* && npm run build && node build`,
		url: `http://localhost:${PORT}/login`,
		reuseExistingServer: false,
		timeout: 180_000,
		env: {
			PORT: String(PORT),
			ORIGIN: `http://localhost:${PORT}`,
			DATABASE_PATH: 'data/e2e.db',
			GEMINI_API_KEY: '',
			GROQ_API_KEY: '',
			ANTHROPIC_API_KEY: ''
		}
	}
});
