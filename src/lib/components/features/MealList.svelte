<script lang="ts">
	import { fmtInt } from '#lib/utils/format.ts';

	type Meal = { type: string; label: string; kcal: number; items: string[]; href: string };
	let { meals }: { meals: Meal[] } = $props();
</script>

<ul class="meals">
	{#each meals as meal (meal.type)}
		<li>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={meal.href}>
				<span class="name">{meal.label}</span>
				{#if meal.items.length}
					<span class="kcal num">{fmtInt(meal.kcal)} kcal</span>
					<span class="items label">{meal.items.join(', ')}</span>
				{:else}
					<span class="add">Adicionar</span>
				{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	.meals {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	a {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		column-gap: var(--space);
		min-height: var(--touch);
		padding: 14px 4px;
		text-decoration: none;
	}
	a:hover .name {
		text-decoration: underline;
	}
	.name {
		font-weight: 600;
	}
	.kcal {
		font-weight: 700;
	}
	.items {
		grid-column: 1 / -1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.add {
		color: var(--primary);
		font-weight: 600;
	}
</style>
