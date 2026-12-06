<script lang="ts">
	import { fmtInt } from '#lib/utils/format.ts';

	type Macro = { label: string; value: number; target: number };
	let { macros }: { macros: Macro[] } = $props();
</script>

<dl class="macros">
	{#each macros as m (m.label)}
		<div class="row">
			<dt>{m.label}</dt>
			<dd class="num">{fmtInt(m.value)} <span class="label">/ {fmtInt(m.target)} g</span></dd>
			<dd class="bar">
				<meter min="0" max={m.target} value={Math.min(m.value, m.target)} aria-label={m.label}
				></meter>
			</dd>
		</div>
	{/each}
</dl>

<style>
	.macros {
		display: grid;
		gap: 14px;
		margin: 0;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr auto;
		row-gap: 6px;
	}
	dt {
		font-weight: 500;
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	.bar {
		grid-column: 1 / -1;
		line-height: 0;
	}
	meter {
		width: 100%;
		height: 6px;
		appearance: none;
		border: 0;
		border-radius: 3px;
		background: var(--line);
	}
	meter::-webkit-meter-bar {
		background: var(--line);
		border: 0;
		border-radius: 3px;
		height: 6px;
	}
	meter::-webkit-meter-optimum-value {
		background: var(--color-offwhite);
		border-radius: 3px;
	}
	meter::-moz-meter-bar {
		background: var(--color-offwhite);
		border-radius: 3px;
	}
</style>
