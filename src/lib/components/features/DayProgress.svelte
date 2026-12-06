<script lang="ts">
	import { fmtInt } from '#lib/utils/format.ts';

	let { consumed, target }: { consumed: number; target: number } = $props();

	const ratio = $derived(target > 0 ? Math.min(consumed / target, 1) : 0);
	const over = $derived(Math.max(consumed - target, 0));
	const left = $derived(Math.max(target - consumed, 0));
</script>

<section class="day" aria-label="Calorias de hoje">
	<p class="display num">{fmtInt(consumed)}</p>
	<p class="label">de {fmtInt(target)} kcal</p>

	<svg
		viewBox="0 0 132 64"
		role="img"
		aria-label="{fmtInt(consumed)} de {fmtInt(target)} kcal consumidas"
	>
		<path class="track" d="M6 58 L42 10 L82 54 L112 14" pathLength="100" />
		<path class="fill" d="M6 58 L42 10 L82 54 L112 14" pathLength="100" style:--p={ratio * 100} />
		<circle class="goal" class:reached={ratio >= 1} cx="122" cy="8" r="6" />
	</svg>

	<p class="status">
		{#if over > 0}
			{fmtInt(over)} kcal acima da meta
		{:else}
			Faltam {fmtInt(left)} kcal
		{/if}
	</p>
</section>

<style>
	.day p {
		margin: 0;
	}
	svg {
		display: block;
		width: min(100%, 260px);
		margin: var(--space) 0 calc(var(--space) / 2);
		overflow: visible;
	}
	path {
		fill: none;
		stroke-width: 7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.track {
		stroke: var(--line);
	}
	.fill {
		stroke: var(--primary);
		stroke-dasharray: calc(var(--p) * 1) 100;
		animation: draw 900ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	@keyframes draw {
		from {
			stroke-dasharray: 0 100;
		}
	}
	.goal {
		fill: none;
		stroke: var(--text-muted);
		stroke-width: 2.5;
	}
	.goal.reached {
		fill: var(--primary);
		stroke: var(--primary);
	}
	.status {
		color: var(--text-muted);
	}
</style>
