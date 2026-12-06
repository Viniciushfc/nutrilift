<script lang="ts">
	import { resolve } from '$app/paths';
	import CheckToggle from '#lib/components/ui/CheckToggle.svelte';
	import MealItemRow from '#lib/components/features/MealItemRow.svelte';
	import SectionTabs from '#lib/components/ui/SectionTabs.svelte';
	import { fmtPortion } from '#lib/portion.ts';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { page } from '$app/state';
	import { applyChecks, dayChecklist, sumItems } from '#lib/services/nutrition.ts';
	import { checksFor } from '#lib/state/offline.svelte.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const t = $derived(data.metrics.targets);
	const items = $derived(applyChecks(data.plan, data.items, checksFor(page.url.pathname, 'diet')));
	const dayMeals = $derived(dayChecklist(data.plan, items));
	const totals = $derived(sumItems(items));

	const long = (d: string) =>
		new Intl.DateTimeFormat('pt-BR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC'
		}).format(new Date(d + 'T00:00:00Z'));
	const title = $derived(data.date === data.today ? 'Hoje' : long(data.date));
	const addHref = (type: string) =>
		`${resolve('/(app)/alimentos')}?refeicao=${type}&data=${data.date}`;
	const dietHref = $derived(`${resolve('/(app)/dieta')}?dia=${data.weekday}`);
	const planned = $derived(dayMeals.flatMap((m) => m.planned));
	const done = $derived(planned.filter((p) => p.eaten).length);
	const planPortion = (p: {
		food_code: string;
		grams: number;
		unit: string | null;
		qty: number | null;
	}) => {
		const u = data.units[p.food_code]?.find((x) => x.unit === p.unit);
		return (u && p.qty ? `${fmtPortion(p.qty, u)} · ` : '') + `${fmtDec(p.grams)} g`;
	};
	const pct = $derived(Math.min(100, (totals.kcal / t.kcal) * 100));
	const macros = $derived([
		['Proteína', totals.protein_g, t.proteinG],
		['Carboidrato', totals.carbs_g, t.carbsG],
		['Gordura', totals.fat_g, t.fatG]
	] as const);
</script>

<svelte:head><title>Refeições · Nutrilift</title></svelte:head>

<div class="day">
	<SectionTabs
		label="Refeições"
		tabs={[
			{ label: 'Refeições do dia', href: resolve('/(app)/refeicoes'), current: true },
			{
				label: 'Minha dieta',
				href: `${resolve('/(app)/dieta')}?dia=${data.weekday}`,
				current: false
			}
		]}
	/>
	<div class="split">
		<div class="split-lead">
			<nav class="day-nav" aria-label="Escolher dia">
				<a
					class="arrow"
					href={resolve('/(app)/refeicoes/[data]', { data: data.prev })}
					aria-label="Dia anterior"
				>
					‹
				</a>
				<h1>{title}</h1>
				{#if data.next}
					<a
						class="arrow"
						href={resolve('/(app)/refeicoes/[data]', { data: data.next })}
						aria-label="Próximo dia"
					>
						›
					</a>
				{:else}
					<span class="arrow" aria-hidden="true"></span>
				{/if}
			</nav>

			<section class="summary" aria-label="Total do dia">
				<p class="total">
					<span class="num big">{fmtInt(totals.kcal)}</span>
					<span class="label">de {fmtInt(t.kcal)} kcal</span>
				</p>
				<div class="track" aria-hidden="true"><span style:width="{pct}%"></span></div>
				<p class="diet label">
					{#if planned.length}
						Dieta de {data.weekdayLabel.toLowerCase()}: {done} de {planned.length}
						{planned.length === 1 ? 'item comido' : 'itens comidos'}.
					{:else}
						Sem dieta para {data.weekdayLabel.toLowerCase()}.
					{/if}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={dietHref}>{planned.length ? 'Editar' : 'Montar dieta'}</a>
				</p>
				<dl class="macros">
					{#each macros as [label, v, target] (label)}
						<div>
							<dt class="label">{label}</dt>
							<dd class="num">{fmtInt(v)}<span class="label"> / {fmtInt(target)} g</span></dd>
						</div>
					{/each}
				</dl>
			</section>

			{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
		</div>

		<div class="split-cards">
			{#each dayMeals as meal (meal.type)}
				{@const any = meal.planned.length + meal.extras.length > 0}
				<section class="meal" aria-labelledby="m-{meal.type}">
					<header>
						<h2 id="m-{meal.type}">{meal.label}</h2>
						{#if any}
							<span class="num">
								{fmtInt(meal.kcal)}{#if meal.planned.length}
									<span class="of">{` de ${fmtInt(meal.plannedKcal)}`}</span>
								{/if} kcal
							</span>
						{/if}
					</header>
					{#if any}
						<ul>
							{#each meal.planned as { plan, eaten } (plan.id)}
								{#if eaten && eaten.id > 0}
									<MealItemRow item={eaten} units={data.units[eaten.food_code] ?? []}>
										{#snippet lead()}<CheckToggle
												field="diet"
												id={plan.id}
												done
												label="Comi: {plan.name}"
											/>{/snippet}
									</MealItemRow>
								{:else}
									<li class="planned">
										<CheckToggle
											field="diet"
											id={plan.id}
											done={!!eaten}
											label="Comi: {plan.name}"
										/>
										<div class="row">
											<span class="name">{plan.name}</span>
											<span class="kcal num">{plan.kcal == null ? '—' : fmtInt(plan.kcal)}</span>
											<span class="meta label num">{planPortion(plan)}</span>
										</div>
									</li>
								{/if}
							{/each}
							{#if meal.extras.length && meal.planned.length}
								<li class="divider label" aria-hidden="true">Fora da dieta</li>
							{/if}
							{#each meal.extras as item (item.id)}
								<MealItemRow {item} units={data.units[item.food_code] ?? []} />
							{/each}
						</ul>
					{/if}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a class="add" href={addHref(meal.type)}>
						<span aria-hidden="true">+</span>
						{meal.planned.length
							? 'Comi outra coisa'
							: any
								? 'Adicionar mais'
								: `Adicionar ao ${meal.label.toLowerCase()}`}
					</a>
				</section>
			{/each}
		</div>
	</div>
</div>

<style>
	.day {
		max-width: 640px;
	}
	.day-nav {
		display: grid;
		grid-template-columns: var(--touch) 1fr var(--touch);
		align-items: center;
		gap: 8px;
	}
	.day-nav h1 {
		margin: 0;
		text-align: center;
	}
	.day-nav h1::first-letter {
		text-transform: uppercase;
	}
	.arrow {
		display: grid;
		place-items: center;
		width: var(--touch);
		height: var(--touch);
		border-radius: 50%;
		font-size: 1.75rem;
		line-height: 1;
		text-decoration: none;
		color: var(--text);
	}
	a.arrow:hover {
		background: var(--surface);
	}
	.summary {
		margin: var(--space) 0 calc(var(--space) * 2);
	}
	.total {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0 0 10px;
	}
	.big {
		font-size: 2.5rem;
		font-weight: 800;
		font-stretch: 125%;
		letter-spacing: -0.02em;
		line-height: 1;
	}
	.track {
		height: 4px;
		border-radius: 2px;
		background: var(--line);
		overflow: hidden;
	}
	.track span {
		display: block;
		height: 100%;
		background: var(--primary);
		border-radius: 2px;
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
	.of {
		color: var(--text-muted);
		font-weight: 400;
	}
	.planned {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		column-gap: 4px;
	}
	.planned .row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: var(--space);
		row-gap: 2px;
		padding: 12px 0;
		color: var(--text-muted);
	}
	.planned .kcal {
		text-align: right;
	}
	.planned .meta {
		grid-column: 1 / -1;
	}
	.divider {
		padding: 14px 0 2px;
	}
	.diet {
		margin: 10px 0 0;
	}
	.diet a {
		display: inline-block;
		padding: 12px 4px;
		margin: -12px 0;
		color: var(--primary);
		font-weight: 600;
	}
	.add:hover {
		text-decoration: underline;
	}
	@media (min-width: 1024px) {
		.day {
			max-width: none;
		}
	}
</style>
