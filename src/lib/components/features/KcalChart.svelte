<script lang="ts">
	import { fmtInt } from '#lib/utils/format.ts';

	let {
		days,
		target,
		short
	}: {
		days: { date: string; kcal: number | null }[];
		target: number;
		short: (date: string) => string;
	} = $props();

	const max = $derived(Math.max(target * 1.2, ...days.map((d) => d.kcal ?? 0)) || 1);
	const pct = (v: number) => `${(v / max) * 100}%`;
	const every = $derived(days.length > 10 ? 5 : 1);
</script>

<figure class="chart">
	<div class="plot" style:--cols={days.length}>
		<div class="goal" style:bottom={pct(target)}>
			<span class="label">meta {fmtInt(target)}</span>
		</div>
		<ol>
			{#each days as d, i (d.date)}
				<li>
					<span class="sr-only">
						{short(d.date)}: {d.kcal == null ? 'sem registro' : `${fmtInt(d.kcal)} kcal`}
					</span>
					{#if d.kcal != null}
						<span class="bar" style:height={pct(d.kcal)} aria-hidden="true"></span>
						<span class="tip num" aria-hidden="true">{fmtInt(d.kcal)} kcal</span>
					{/if}
					<span class="x label" aria-hidden="true">{i % every === 0 ? short(d.date) : ''}</span>
				</li>
			{/each}
		</ol>
	</div>
</figure>

<style>
	.chart {
		margin: 0;
	}
	.plot {
		position: relative;
		height: 200px;
		margin-bottom: 28px;
		border-bottom: 1px solid var(--line);
	}
	.goal {
		position: absolute;
		left: 0;
		right: 0;
		border-top: 1px solid var(--text-muted);
		z-index: 1;
		pointer-events: none;
	}
	.goal span {
		position: absolute;
		right: 0;
		bottom: 2px;
		background: var(--bg);
		padding-left: 6px;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		height: 100%;
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 2px;
	}
	li {
		position: relative;
		display: flex;
		justify-content: center;
		align-items: flex-end;
		height: 100%;
	}
	.bar {
		width: min(100%, 24px);
		background: var(--primary);
		border-radius: 4px 4px 0 0;
	}
	.tip {
		display: none;
		position: absolute;
		bottom: calc(100% + 4px);
		white-space: nowrap;
		background: var(--surface-2);
		color: var(--text);
		font-size: var(--fs-label);
		font-weight: 600;
		padding: 4px 8px;
		border-radius: 6px;
		z-index: 2;
	}
	li:hover .tip {
		display: block;
	}
	li:hover .bar {
		outline: 2px solid var(--text);
		outline-offset: 1px;
	}
	.x {
		position: absolute;
		top: calc(100% + 6px);
		white-space: nowrap;
	}
</style>
