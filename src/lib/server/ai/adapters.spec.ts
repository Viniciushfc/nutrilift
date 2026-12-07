import { afterEach, describe, expect, it, vi } from 'vitest';
import { anthropicProvider } from './anthropic.ts';
import { geminiProvider } from './gemini.ts';
import { groqProvider } from './groq.ts';
import { CoachError, REFUSED, withFallback, type AiProvider } from './provider.ts';

const prompt = { instructions: 'INSTRUÇÕES', data: 'DADOS' };
const JSON_ANSWER = '{"reply":"Oi"}';

function fakeApi(...replies: unknown[]) {
	const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
	vi.stubGlobal(
		'fetch',
		vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
			const req = new Request(input, init);
			sent.push({
				url: req.url,
				headers: req.headers,
				body: (await req.json()) as Record<string, unknown>
			});
			const r = replies.shift();
			if (typeof r === 'number') return new Response('{"error":{}}', { status: r });
			if (r instanceof HttpReply) return Response.json(r.body, { status: r.status });
			return Response.json(r, { headers: { 'request-id': 'req_1' } });
		})
	);
	return sent;
}

class HttpReply {
	constructor(
		readonly status: number,
		readonly body: unknown
	) {}
}

const ask = (p: AiProvider, search?: boolean) =>
	p.complete(prompt, [{ role: 'user', content: 'quero aveia' }], { search });
const groqText = (t: string) => ({ choices: [{ message: { content: t } }] });

afterEach(() => vi.unstubAllGlobals());

describe('adaptadores de IA (uma chamada por etapa)', () => {
	it('Groq: com busca liga browser_search; sem busca pede JSON', async () => {
		const sent = fakeApi(groqText(JSON_ANSWER), groqText(JSON_ANSWER));
		expect(await ask(groqProvider('k', ''), true)).toBe(JSON_ANSWER);
		expect(await ask(groqProvider('k', ''))).toBe(JSON_ANSWER);
		expect(sent[0].headers.get('authorization')).toBe('Bearer k');
		const messages = [
			{ role: 'system', content: 'INSTRUÇÕES\n\nDADOS' },
			{ role: 'user', content: 'quero aveia' }
		];
		expect(sent[0].body).toEqual({
			model: 'openai/gpt-oss-120b',
			messages,
			tools: [{ type: 'browser_search' }]
		});
		expect(sent[1].body).toEqual({
			model: 'openai/gpt-oss-120b',
			messages,
			response_format: { type: 'json_object' },
			reasoning_effort: 'low'
		});
	});

	it('Claude: instruções cacheáveis primeiro, dados depois; recusa vira mensagem', async () => {
		const msg = (content: unknown[], stop_reason: string) => ({
			id: 'm',
			type: 'message',
			role: 'assistant',
			model: 'x',
			content,
			stop_reason,
			usage: { input_tokens: 1, output_tokens: 1 }
		});
		const sent = fakeApi(
			msg(
				[
					{ type: 'thinking', thinking: '', signature: 's' },
					{ type: 'text', text: JSON_ANSWER }
				],
				'end_turn'
			),
			msg([], 'refusal')
		);
		expect(await ask(anthropicProvider('k', ''))).toBe(JSON_ANSWER);
		expect(sent[0].body.system).toEqual([
			{ type: 'text', text: 'INSTRUÇÕES', cache_control: { type: 'ephemeral' } },
			{ type: 'text', text: 'DADOS' }
		]);
		await expect(ask(anthropicProvider('k', ''))).rejects.toThrow(/não pode ajudar/);
	});

	it('Gemini: pede JSON, ignora o raciocínio e trata bloqueio como recusa', async () => {
		const sent = fakeApi({
			candidates: [
				{
					content: { parts: [{ text: 'pensando', thought: true }, { text: JSON_ANSWER }] },
					finishReason: 'STOP'
				}
			]
		});
		expect(await ask(geminiProvider('k', ''))).toBe(JSON_ANSWER);
		expect(sent[0].url).toMatch(/gemini-3\.8-flash:generateContent$/);
		expect(sent[0].body).toMatchObject({
			systemInstruction: { parts: [{ text: 'INSTRUÇÕES' }, { text: 'DADOS' }] },
			contents: [{ role: 'user', parts: [{ text: 'quero aveia' }] }],
			generationConfig: { responseMimeType: 'application/json' }
		});
		fakeApi({ candidates: [{ finishReason: 'SAFETY' }] });
		await expect(ask(geminiProvider('k', ''))).rejects.toThrow(/não pode ajudar/);
	});

	it('resposta cortada ou vazia, 429 (com o tempo de espera), 503 e 401 viram mensagens para o usuário', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		fakeApi({ choices: [{ message: { content: '{"reply":"Seg' }, finish_reason: 'length' }] });
		await expect(ask(groqProvider('k', ''))).rejects.toThrow(/não terminou/);
		fakeApi(groqText(''));
		await expect(ask(groqProvider('k', ''))).rejects.toBeInstanceOf(CoachError);
		fakeApi(429);
		await expect(ask(groqProvider('k', ''))).rejects.toThrow(
			'O coach não está disponível agora: o serviço de IA atingiu o limite de uso. Tente de novo em alguns minutos.'
		);
		fakeApi(
			new HttpReply(429, {
				error: { message: 'Rate limit reached … Please try again in 15m35.712s.' }
			})
		);
		await expect(ask(groqProvider('k', ''))).rejects.toThrow(/Tente de novo em 16 minutos\.$/);
		fakeApi(503);
		await expect(ask(groqProvider('k', ''))).rejects.toThrow(/não respondeu a tempo/);
		fakeApi(401);
		await expect(ask(geminiProvider('k', ''))).rejects.toThrow(/mal configurado/);
	});

	it('fallback: provedor fora do ar passa para o próximo; recusa e erro final não', async () => {
		const fails = vi.fn(() => Promise.reject(new CoachError('fora')));
		const down: AiProvider = { complete: fails };
		const ok: AiProvider = { complete: () => Promise.resolve(JSON_ANSWER) };
		const refuses: AiProvider = { complete: () => Promise.reject(new CoachError(REFUSED)) };
		const chain = withFallback([down, ok]);
		expect(await ask(chain)).toBe(JSON_ANSWER);
		expect(await ask(chain)).toBe(JSON_ANSWER);
		expect(fails).toHaveBeenCalledTimes(1);
		await expect(ask(withFallback([refuses, ok]))).rejects.toThrow(REFUSED);
		await expect(ask(withFallback([down]))).rejects.toThrow('fora');
	});

	it('Gemini e Claude ligam a busca na web quando pedida', async () => {
		const sent = fakeApi({ candidates: [{ content: { parts: [{ text: JSON_ANSWER }] } }] });
		await ask(geminiProvider('k', ''), true);
		expect(sent[0].body.tools).toEqual([{ google_search: {} }]);
		expect(sent[0].body.generationConfig).toBeUndefined();
		const claude = fakeApi({
			id: 'm',
			type: 'message',
			role: 'assistant',
			model: 'x',
			content: [{ type: 'text', text: JSON_ANSWER }],
			stop_reason: 'end_turn',
			usage: { input_tokens: 1, output_tokens: 1 }
		});
		await ask(anthropicProvider('k', ''), true);
		expect(claude[0].body.tools).toEqual([
			{ type: 'web_search_20260318', name: 'web_search', max_uses: 3 }
		]);
	});
});
