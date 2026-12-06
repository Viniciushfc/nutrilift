import { invalidateAll } from '$app/navigation';

export type Queued = { path: string; action: string; fields: Record<string, string>; key?: string };

const KEY = 'nutrilift:queue';
export const offline = new (class {
	queue = $state.raw<Queued[]>([]);
	stuck = $state(false);
})();
let sending = false;
let retry: ReturnType<typeof setTimeout> | undefined;
const RETRY_MS = 15_000;

const save = () => localStorage.setItem(KEY, JSON.stringify(offline.queue));

export function loadQueue() {
	try {
		offline.queue = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Queued[];
	} catch {
		offline.queue = [];
	}
}

export function queueAction(q: Queued) {
	offline.queue = [...offline.queue.filter((x) => !q.key || x.key !== q.key), q];
	save();
	void sendQueue();
}

export const pendingFor = (path: string, action: string) =>
	offline.queue.filter((q) => q.path === path && q.action === action).map((q) => q.fields);

export const checksFor = (path: string, field: string) =>
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt on every read, never mutated
	new Map(
		pendingFor(path, 'check')
			.filter((f) => field in f)
			.map((f) => [Number(f[field]), f.done === '1'])
	);

export async function sendQueue() {
	const list = offline.queue;
	if (sending || !list.length || !navigator.onLine) return;
	sending = true;
	clearTimeout(retry);
	const sent: Queued[] = [];
	try {
		for (const q of list) {
			const body = new FormData();
			for (const [k, v] of Object.entries(q.fields)) body.set(k, v);
			const res = await fetch(`${q.path}?/${q.action}`, {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = (await res.json().catch(() => null)) as { type?: string } | null;
			if (result?.type !== 'success' && result?.type !== 'failure') break;
			sent.push(q);
		}
	} catch {
		retry = setTimeout(() => void sendQueue(), RETRY_MS);
	}
	if (sent.length) {
		await invalidateAll().catch(() => {});
		offline.queue = offline.queue.filter((q) => !sent.includes(q));
		save();
	}
	sending = false;
	offline.stuck = sent.length < list.length;
	if (!offline.stuck) void sendQueue();
}
