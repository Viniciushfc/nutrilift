<script lang="ts">
	import { WEEKDAYS } from '#lib/utils/dates.ts';

	let {
		current,
		href,
		marked = []
	}: { current: number; href: (weekday: number) => string; marked?: number[] } = $props();
</script>

<nav class="days" aria-label="Dia da semana">
	{#each WEEKDAYS as label, i (label)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={href(i + 1)} aria-current={current === i + 1 ? 'page' : undefined}>
			<span aria-hidden="true">{label.slice(0, 3)}</span><span class="sr-only">
				{label}{marked.includes(i + 1) ? ', com treino' : ''}
			</span>
			{#if marked.includes(i + 1)}<i class="dot" aria-hidden="true"></i>{/if}
		</a>
	{/each}
</nav>

<style>
	.days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	a {
		display: grid;
		place-items: center;
		min-height: var(--touch);
		border-radius: 10px;
		background: var(--surface);
		color: var(--text-muted);
		text-decoration: none;
		font-weight: 500;
		font-size: 0.9375rem;
		-webkit-tap-highlight-color: transparent;
	}
	a {
		position: relative;
	}
	.dot {
		position: absolute;
		bottom: 6px;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--primary);
	}
	a[aria-current='page'] .dot {
		background: var(--bg);
	}
	a[aria-current='page'] {
		background: var(--text);
		color: var(--bg);
		font-weight: 700;
	}
</style>
