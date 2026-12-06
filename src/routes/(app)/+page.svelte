<script lang="ts">
	import DayProgress from '#lib/components/features/DayProgress.svelte';
	import MacroBars from '#lib/components/features/MacroBars.svelte';
	import MealList from '#lib/components/features/MealList.svelte';
	import { resolve } from '$app/paths';
	import { applyChecks, groupByMeal, sumItems } from '#lib/services/nutrition.ts';
	import { checksFor } from '#lib/state/offline.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.metrics.targets);
	const dayHref = $derived(resolve('/(app)/refeicoes/[data]', { data: data.today }));
	const items = $derived(applyChecks(data.plan, data.items, checksFor(dayHref, 'diet')));
	const totals = $derived(sumItems(items));

	const todayLabel = $derived(
		new Intl.DateTimeFormat('pt-BR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC'
		}).format(new Date(data.today + 'T00:00:00Z'))
	);
	const macros = $derived([
		{ label: 'Proteína', value: totals.protein_g, target: t.proteinG },
		{ label: 'Carboidrato', value: totals.carbs_g, target: t.carbsG },
		{ label: 'Gordura', value: totals.fat_g, target: t.fatG }
	]);
	const meals = $derived(
		groupByMeal(items).map((m) => ({
			type: m.type,
			label: m.label,
			kcal: m.kcal,
			items: m.items.map((i) => i.name.split(',')[0]),
			href: m.items.length
				? dayHref
				: `${resolve('/(app)/alimentos')}?refeicao=${m.type}&data=${data.today}`
		}))
	);
</script>

<svelte:head><title>Hoje · Nutrilift</title></svelte:head>

<h1 class="sr-only">Hoje</h1>
<p class="label date">{todayLabel}</p>

<div class="today">
	<section class="summary">
		<DayProgress consumed={totals.kcal} target={t.kcal} />
		<MacroBars {macros} />
	</section>

	<section class="meals" aria-labelledby="meals-title">
		<h2 id="meals-title">Refeições</h2>
		<MealList {meals} />
	</section>
</div>

<style>
	.date {
		margin: 0 0 var(--space);
	}
	.date::first-letter {
		text-transform: uppercase;
	}
	.today {
		display: grid;
		gap: calc(var(--space) * 2.5);
	}
	.summary {
		display: grid;
		gap: calc(var(--space) * 2);
		max-width: 420px;
	}
	@media (min-width: 1024px) {
		.today {
			grid-template-columns: minmax(320px, 420px) minmax(320px, 1fr);
			column-gap: calc(var(--space) * 4);
			align-items: start;
		}
		.meals {
			max-width: 560px;
		}
	}
</style>
