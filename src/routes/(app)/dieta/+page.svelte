<script lang="ts">
	import { resolve } from '$app/paths';
	import MealItemRow from '#lib/components/features/MealItemRow.svelte';
	import CopyToDays from '#lib/components/ui/CopyToDays.svelte';
	import WeekdayTabs from '#lib/components/ui/WeekdayTabs.svelte';
	import SectionTabs from '#lib/components/ui/SectionTabs.svelte';
	import { WEEKDAYS } from '#lib/utils/dates.ts';
	import { fmtInt } from '#lib/utils/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const t = $derived(data.metrics.targets);
	const day = $derived(WEEKDAYS[data.weekday - 1].toLowerCase());
	const q = $derived(`?dia=${data.weekday}&`);
	const dayHref = (n: number) => `${resolve('/(app)/dieta')}?dia=${n}`;
	const addHref = (type: string) =>
		`${resolve('/(app)/alimentos')}?dieta=${data.weekday}&refeicao=${type}`;
	const empty = $derived(data.meals.every((m) => !m.items.length));
</script>

<svelte:head><title>Dieta · Nutrilift</title></svelte:head>

<div class="diet">
	<SectionTabs
		label="Refeições"
		tabs={[
			{ label: 'Refeições do dia', href: resolve('/(app)/refeicoes'), current: false },
			{
				label: 'Minha dieta',
				href: `${resolve('/(app)/dieta')}?dia=${data.weekday}`,
				current: true
			}
		]}
	/>
	<div class="split">
		<div class="split-lead">
			<h1>Dieta</h1>
			<p class="label intro">
				O que você planeja comer em cada dia da semana. Nas refeições do dia, você marca o que
				comeu.
			</p>

			<WeekdayTabs current={data.weekday} href={dayHref} />

			<section class="summary" aria-label="Total planejado">
				<p class="total">
					<span class="num big">{fmtInt(data.totals.kcal)}</span>
					<span class="label">de {fmtInt(t.kcal)} kcal planejadas para {day}</span>
				</p>
				<dl class="macros">
					{#each [['Proteína', data.totals.protein_g, t.proteinG], ['Carboidrato', data.totals.carbs_g, t.carbsG], ['Gordura', data.totals.fat_g, t.fatG]] as const as [label, v, target] (label)}
						<div>
							<dt class="label">{label}</dt>
							<dd class="num">{fmtInt(v)}<span class="label"> / {fmtInt(target)} g</span></dd>
						</div>
					{/each}
				</dl>
			</section>

			{#if form && 'error' in form && form.error && !('where' in form)}
				<p class="error" role="alert">{form.error}</p>
			{/if}
		</div>

		<div class="split-cards">
			{#each data.meals as meal (meal.type)}
				<section class="meal" aria-labelledby="d-{meal.type}">
					<header>
						<h2 id="d-{meal.type}">{meal.label}</h2>
						{#if meal.items.length}<span class="num">{fmtInt(meal.kcal)} kcal</span>{/if}
					</header>
					{#if meal.items.length}
						<ul>
							{#each meal.items as item (item.id)}
								<MealItemRow
									{item}
									units={data.units[item.food_code] ?? []}
									query={q}
									removeLabel="Tirar da dieta"
								/>
							{/each}
						</ul>
					{/if}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a class="add" href={addHref(meal.type)}>
						<span aria-hidden="true">+</span>
						Adicionar ao {meal.label.toLowerCase()}
					</a>
				</section>
			{/each}

			{#if !empty}
				<CopyToDays
					what="a dieta"
					current={data.weekday}
					action="{q}/copy"
					copied={form && 'copied' in form ? form.copied : undefined}
					error={form && 'where' in form ? form.error : undefined}
				/>
			{/if}
		</div>
	</div>
</div>

<style>
	.diet {
		max-width: 640px;
	}
	h1 {
		margin-bottom: 4px;
	}
	.intro {
		max-width: 52ch;
		margin: 0 0 var(--space);
	}
	.summary {
		margin: calc(var(--space) * 1.5) 0 calc(var(--space) * 1.5);
	}
	.total {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 8px;
		margin: 0;
	}
	.big {
		font-size: 2.5rem;
		font-weight: 800;
		font-stretch: 125%;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.macros {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space);
		margin: 14px 0 0;
	}
	.macros dd {
		margin: 2px 0 0;
		font-weight: 700;
	}
	.meal {
		margin-top: calc(var(--space) * 1.75);
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding-bottom: 6px;
		border-bottom: 1px solid var(--line);
	}
	h2 {
		font-size: 1.125rem;
		margin: 0;
	}
	header .num {
		color: var(--text-muted);
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.add {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: var(--touch);
		color: var(--primary);
		font-weight: 600;
		text-decoration: none;
	}
	.add:hover {
		text-decoration: underline;
	}
	@media (min-width: 1024px) {
		.diet {
			max-width: none;
		}
	}
	@media (min-width: 1024px) {
		.split-cards :global(.copy) {
			grid-column: 1 / -1;
			margin-top: 0;
		}
	}
</style>
