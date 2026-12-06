import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError, httpClient, retryAfterMs, waitInText } from './http.ts';

afterEach(() => vi.unstubAllGlobals());

function fakeFetch(res: () => Response | Promise<Response>) {
	const urls: string[] = [];
	vi.stubGlobal(
		'fetch',
		vi.fn((input: string | URL | Request, init?: RequestInit) => {
			const req = new Request(input, init);
			urls.push(req.url);
			return new Promise<Response>((resolve, reject) => {
				req.signal.addEventListener('abort', () => reject(req.signal.reason as Error));
				void Promise.resolve(res()).then(resolve, reject);
			});
		})
	);
	return urls;
}

async function failure(p: Promise<unknown>) {
	try {
		await p;
	} catch (err) {
		return err as HttpError;
	}
	throw new Error('devia falhar');
}

describe('waitInText', () => {
	it('lê a espera escrita no erro', () => {
		expect(waitInText('Please try again in 15m35.712s.')).toBe(935_712);
		expect(waitInText('try again in 1h2m3s')).toBe(3_723_000);
		expect(waitInText('try again in 40s')).toBe(40_000);
		expect(waitInText('sem tempo nenhum')).toBeNull();
	});
});

describe('httpClient', () => {
	it('junta os params fixos (chave) aos do pedido', async () => {
		const urls = fakeFetch(() => Response.json({ ok: 1 }));
		const http = httpClient('X', { baseURL: 'https://api.x.test/v1', params: { api_key: 'k' } });
		const { data } = await http.get<{ ok: number }>('/foods/search', {
			params: { query: 'arroz' }
		});
		expect(data).toEqual({ ok: 1 });
		expect(urls[0]).toBe('https://api.x.test/v1/foods/search?api_key=k&query=arroz');
	});

	it('429 com Retry-After curto: espera e tenta de novo; longo ou sem cabeçalho: erro', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const replies = [
			new Response('{}', { status: 429, headers: { 'retry-after': '0' } }),
			Response.json({ ok: 1 })
		];
		const urls = fakeFetch(() => replies.shift()!);
		const http = httpClient('X', { baseURL: 'https://api.x.test' });
		expect((await http.post('/a', { q: 1 })).data).toEqual({ ok: 1 });
		expect(urls).toHaveLength(2);
		fakeFetch(() => new Response('{}', { status: 429, headers: { 'retry-after': '60' } }));
		expect((await failure(http.post('/a', {}))).kind).toBe('rate_limit');
		expect(retryAfterMs('12')).toBe(12000);
		expect(retryAfterMs(undefined)).toBeNull();
		expect(retryAfterMs('Thu, 01 Jan 2026 00:00:10 GMT', Date.parse('2026-01-01T00:00:00Z'))).toBe(
			10000
		);
	});

	it.each([
		[429, 'rate_limit'],
		[401, 'auth'],
		[403, 'auth'],
		[404, 'not_found'],
		[422, 'bad_request'],
		[503, 'server']
	])('HTTP %i vira %s, sem a chave na mensagem', async (status, kind) => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		fakeFetch(() => Response.json({ error: { message: 'falhou' } }, { status }));
		const http = httpClient('X', { baseURL: 'https://api.x.test', params: { api_key: 'segredo' } });
		const e = await failure(http.get('/a'));
		expect(e).toBeInstanceOf(HttpError);
		expect(e).toMatchObject({ service: 'X', kind, status });
		expect(e.detail).toContain('falhou');
		expect(e.message).toBe(`X: ${kind} (HTTP ${status}) em /a`);
		expect(JSON.stringify(e)).not.toContain('segredo');
	});

	it('sem rede vira network; demora vira timeout; JSON inválido vira bad_response', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const http = httpClient('X', { baseURL: 'https://api.x.test', timeout: 20 });
		fakeFetch(() => Promise.reject(new TypeError('fetch failed')));
		expect((await failure(http.get('/a'))).kind).toBe('network');
		fakeFetch(() => new Promise((resolve) => setTimeout(() => resolve(Response.json({})), 200)));
		expect((await failure(http.get('/a'))).kind).toBe('timeout');
		fakeFetch(() => new Response('<html>', { headers: { 'content-type': 'application/json' } }));
		expect((await failure(http.get('/a'))).kind).toBe('bad_response');
	});
});
