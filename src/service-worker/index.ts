import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';

const CACHE = `nutrilift-${version}`;
const ASSETS = [...immutable, ...assets].map(
	(f) => new URL(f.path, self.location.origin + '/').pathname
);

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	if (ASSETS.includes(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(request)));
		return;
	}
	url.searchParams.delete('x-sveltekit-invalidated');
	const key = url.href;
	event.respondWith(
		fetch(request)
			.then((response) => {
				if (response.ok) {
					const copy = response.clone();
					void caches.open(CACHE).then((cache) => cache.put(key, copy));
				}
				return response;
			})
			.catch(async () => (await caches.match(key)) ?? offlineFallback(request))
	);
});

function offlineFallback(request: Request) {
	if (request.mode !== 'navigate') return Response.error();
	return new Response(
		`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sem internet · Nutrilift</title>
<body style="margin:0;min-height:100dvh;display:grid;place-items:center;background:#222326;color:#F2F2F0;font:16px system-ui,sans-serif;text-align:center;padding:24px">
<main><h1 style="font-size:22px">Sem internet</h1>
<p>Esta página ainda não foi aberta neste aparelho, então não há cópia salva.</p>
<p><a href="/" style="color:#FFFF00">Voltar para Hoje</a></p></main>`,
		{ status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } }
	);
}
