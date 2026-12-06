<script lang="ts">
	import { page } from '$app/state';
	import PortionEquation from '#lib/components/features/PortionEquation.svelte';
	import { MEAL_LABELS, MEAL_TYPES, isMealType } from '#lib/meals.ts';
	import { MICRO_LABELS, SOURCE_TEXT, sourceOf } from '#lib/nutrients.ts';
	import { toGrams } from '#lib/portion.ts';
	import { WEEKDAYS } from '#lib/utils/dates.ts';
	import { fmtDec, fmtMicro } from '#lib/utils/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const f = $derived(data.food);

	const qMeal = $derived(page.url.searchParams.get('refeicao') ?? '');
	const date = $derived(page.url.searchParams.get('data') ?? data.today);
	const diet = $derived(Number(page.url.searchParams.get('dieta')) || 0);
	let unit = $derived(data.units[0]?.unit ?? '');
	let qty = $derived(data.units.length ? '1' : '100');
	let type = $derived(isMealType(qMeal) ? qMeal : 'lunch');
	const SHORT = { breakfast: 'Café', lunch: 'Almoço', snack: 'Lanche', dinner: 'Jantar' } as const;

	const k = $derived((toGrams(qty, unit, data.units)?.grams ?? 0) / 100);
	const scale = (v: number | null) => (v == null ? null : v * k);
	const macros = $derived([
		['Proteína', scale(f.protein_g)],
		['Carboidrato', scale(f.carbs_g)],
		['Gordura', scale(f.fat_g)]
	] as const);
	const details = $derived([
		['Gordura saturada', scale(f.sat_fat_g), 'g'],
		['Fibra', scale(f.fiber_g), 'g'],
		['Sódio', scale(f.sodium_mg), 'mg']
	] as const);
	const micros = $derived(
		Object.entries(f.micros)
			.filter(([key]) => key in MICRO_LABELS)
			.map(([key, v]) => [...MICRO_LABELS[key], v * k] as const)
	);
	const fmt = (v: number | null, unit: string, micro = false) =>
		v == null ? 'não informado' : `${micro ? fmtMicro(v) : fmtDec(v)} ${unit}`;
</script>

<svelte:head><title>{f.name} · Nutrilift</title></svelte:head>

<article class="food">
	<p class="label">{f.food_group}</p>
	<h1>{f.name}</h1>

	<form method="POST" class="add">
		<PortionEquation id="qty" bind:qty bind:unit units={data.units} kcalPer100={f.kcal} />

		<dl class="macros">
			{#each macros as [label, v] (label)}
				<div>
					<dt class="label">{label}</dt>
					<dd class="num">{v == null ? '—' : `${fmtDec(v)} g`}</dd>
				</div>
			{/each}
		</dl>

		<fieldset class="meal">
			<legend class="label">Refeição</legend>
			{#each MEAL_TYPES as t (t)}
				<label>
					<input type="radio" name="type" value={t} bind:group={type} />
					<span>{SHORT[t]}</span>
				</label>
			{/each}
		</fieldset>

		<input type="hidden" name="date" value={date} />
		{#if diet}<input type="hidden" name="dieta" value={diet} />{/if}
		<button class="btn btn-primary">
			{diet
				? `Pôr na dieta de ${WEEKDAYS[diet - 1]?.toLowerCase() ?? ''}`
				: `Adicionar ao ${MEAL_LABELS[type].toLowerCase()}`}
		</button>
		{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	</form>

	<h2>Mais nutrientes</h2>
	<table>
		<caption class="sr-only">Outros nutrientes na porção escolhida</caption>
		<tbody>
			{#each details as [label, v, unit] (label)}
				<tr><th scope="row">{label}</th><td class="num">{fmt(v, unit)}</td></tr>
			{/each}
			{#each micros as [label, unit, v] (label)}
				<tr><th scope="row">{label}</th><td class="num">{fmt(v, unit, true)}</td></tr>
			{/each}
		</tbody>
	</table>

	<p class="label source">
		Valores por porção, calculados a partir de 100 g. Fonte: {SOURCE_TEXT[
			sourceOf(f.code)
		]}{#if data.units.length}
			Medidas caseiras: IBGE, Pesquisa de Orçamentos Familiares 2008-2009, Tabela de Medidas
			Referidas para os Alimentos Consumidos no Brasil (2011).{/if}
	</p>
</article>

<style>
	.food {
		max-width: 560px;
	}
	h1 {
		margin-bottom: calc(var(--space) * 1.5);
	}
	.add {
		display: grid;
		gap: calc(var(--space) * 1.5);
		margin-bottom: calc(var(--space) * 2.5);
	}
	.macros {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space);
		margin: 0;
	}
	.macros dd {
		margin: 2px 0 0;
		font-size: var(--fs-title);
		font-weight: 700;
	}
	.meal {
		border: 0;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	.meal legend {
		margin-bottom: 8px;
		padding: 0;
	}
	.meal label {
		position: relative;
	}
	.meal input {
		position: absolute;
		opacity: 0;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		cursor: pointer;
	}
	.meal span {
		display: grid;
		place-items: center;
		min-height: var(--touch);
		border-radius: 10px;
		background: var(--surface);
		color: var(--text-muted);
		font-weight: 500;
	}
	.meal input:checked + span {
		background: var(--text);
		color: var(--bg);
		font-weight: 700;
	}
	.meal input:focus-visible + span {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	h2 {
		font-size: 1.125rem;
		margin: 0;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin: 8px 0 var(--space);
	}
	th,
	td {
		padding: 10px 0;
		border-top: 1px solid var(--line);
		text-align: left;
		font-weight: 400;
	}
	td {
		text-align: right;
		font-weight: 600;
	}
	.source {
		max-width: 60ch;
	}
</style>
