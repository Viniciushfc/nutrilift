import axios, {
	type AxiosInstance,
	type CreateAxiosDefaults,
	type InternalAxiosRequestConfig
} from 'axios';

export type HttpErrorKind =
	| 'timeout'
	| 'network'
	| 'rate_limit'
	| 'auth'
	| 'not_found'
	| 'bad_request'
	| 'server'
	| 'bad_response';

export class HttpError extends Error {
	readonly service: string;
	readonly kind: HttpErrorKind;
	readonly status: number | undefined;
	readonly detail: string;
	readonly retryAfterMs: number | null;
	constructor(
		service: string,
		kind: HttpErrorKind,
		status: number | undefined,
		detail: string,
		message: string,
		retryAfterMs: number | null = null
	) {
		super(message);
		this.name = 'HttpError';
		this.service = service;
		this.kind = kind;
		this.status = status;
		this.detail = detail;
		this.retryAfterMs = retryAfterMs;
	}
}

function kindOf(status: number): HttpErrorKind {
	if (status === 429) return 'rate_limit';
	if (status === 401 || status === 403) return 'auth';
	if (status === 404) return 'not_found';
	if (status >= 500) return 'server';
	if (status >= 400) return 'bad_request';
	return 'bad_response';
}

export function toHttpError(service: string, err: unknown): HttpError {
	if (!axios.isAxiosError(err))
		return new HttpError(service, 'network', undefined, '', `${service}: ${String(err)}`);
	const status = err.response?.status;
	const kind: HttpErrorKind = status
		? kindOf(status)
		: err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT'
			? 'timeout'
			: 'network';
	const data: unknown = err.response?.data;
	const detail = (typeof data === 'string' ? data : (JSON.stringify(data) ?? '')).slice(0, 500);
	const path = (err.config?.url ?? '').split('?')[0];
	const msg = `${service}: ${kind}${status ? ` (HTTP ${status})` : ''} em ${path}`;
	const wait =
		kind === 'rate_limit'
			? (retryAfterMs(err.response?.headers['retry-after']) ?? waitInText(detail))
			: null;
	return new HttpError(service, kind, status, detail, msg, wait);
}

const MAX_RETRIES = 2;
const MAX_WAIT_MS = 30_000;
export function retryAfterMs(header: unknown, now = Date.now()): number | null {
	if (typeof header !== 'string' || !header.trim()) return null;
	const secs = Number(header);
	const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(header) - now;
	return Number.isFinite(ms) ? Math.max(0, ms) : null;
}

export function waitInText(text: string): number | null {
	const m = /try again in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i.exec(text);
	if (!m || !(m[1] || m[2] || m[3])) return null;
	return ((Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0)) * 60 + Number(m[3] ?? 0)) * 1000;
}

export function httpClient(service: string, config: CreateAxiosDefaults = {}): AxiosInstance {
	const client = axios.create({
		timeout: 30_000,
		responseType: 'json',
		transitional: { silentJSONParsing: false },
		adapter: 'fetch',
		env: { fetch: (input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init) },
		...config
	});
	client.interceptors.response.use(undefined, async (err: unknown) => {
		if (axios.isAxiosError(err) && err.response?.status === 429 && err.config) {
			const cfg = err.config as InternalAxiosRequestConfig & { _tries?: number };
			const wait = retryAfterMs(err.response.headers['retry-after']);
			if (wait !== null && wait <= MAX_WAIT_MS && (cfg._tries ?? 0) < MAX_RETRIES) {
				cfg._tries = (cfg._tries ?? 0) + 1;
				console.warn(
					`[http] ${service}: limite de uso (429), nova tentativa em ${Math.ceil(wait / 1000)} s`
				);
				await new Promise((r) => setTimeout(r, wait));
				return client.request(cfg);
			}
		}
		const e = toHttpError(service, err);
		console.error(`[http] ${e.message}`, e.detail);
		return Promise.reject(e);
	});
	return client;
}
