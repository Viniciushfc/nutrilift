<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { queueAction } from '#lib/state/offline.svelte.ts';

	let {
		field,
		id,
		done,
		label
	}: {
		field: string;
		id: number;
		done: boolean;
		label: string;
	} = $props();
</script>

<form
	method="POST"
	action="?/check"
	use:enhance={({ cancel }) => {
		cancel();
		const path = page.url.pathname;
		queueAction({
			path,
			action: 'check',
			fields: { [field]: String(id), done: done ? '0' : '1' },
			key: `${path} ${field} ${id}`
		});
	}}
>
	<input type="hidden" name={field} value={id} />
	<input type="hidden" name="done" value={done ? '0' : '1'} />
	<button class="check" aria-pressed={done} aria-label={label}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
	</button>
</form>

<style>
	form {
		display: contents;
	}
	.check {
		display: grid;
		place-items: center;
		width: var(--touch);
		height: var(--touch);
		margin: 2px 0 0 -9px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
	}
	svg {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		border: 2px solid var(--text-muted);
		fill: none;
		stroke: transparent;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition:
			background-color 0.15s,
			transform 0.15s;
	}
	.check[aria-pressed='true'] svg {
		background: var(--primary);
		border-color: var(--primary);
		stroke: var(--on-primary);
	}
	.check:active svg {
		transform: scale(0.88);
	}
	.check:focus-visible {
		outline: none;
	}
	.check:focus-visible svg {
		outline: 2px solid var(--primary);
		outline-offset: 3px;
	}
</style>
