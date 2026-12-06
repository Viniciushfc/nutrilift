<script lang="ts">
	import { resolve } from '$app/paths';
	import KcalChart from '#lib/components/features/KcalChart.svelte';
	import WeightChart from '#lib/components/features/WeightChart.svelte';
	import { MICRO_LABELS } from '#lib/nutrients.ts';
	import { fmtDec, fmtInt, fmtMicro } from '#lib/utils/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.metrics.targets);
	const avg = $derived(data.summary.avg);

	const base = resolve('/(app)/progresso');
	const link = (periodo: string, ref?: string) =>
		`${base}?periodo=${periodo}${ref ? `&ref=${ref}` : ''}`;

	const fmt = (o: Intl.DateTimeFormatOptions) => (d: string) =>
		new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
	const dayMonth = fmt({ day: 'numeric', month: 'short' });
	const short = $derived(
		data.period === 'mes' ? fmt({ day: 'numeric' }) : fmt({ weekday: 'short' })
	);
	const title = $derived(
		data.period === 'mes'
			? fmt({ month: 'long', year: 'numeric' })(data.from)
			: `${dayMonth(data.from)} – ${dayMonth(data.to)}`
	);

	const rows = $derived([
		['Calorias', avg.kcal, t.kcal, 'kcal', 'meta'],
		['Proteína', avg.protein_g, t.proteinG, 'g', 'meta'],
		['Carboidrato', avg.carbs_g, t.carbsG, 'g', 'meta'],
		['Gordura total', avg.fat_g, t.fatG, 'g', 'meta'],
		['Gordura saturada', avg.sat_fat_g, t.satFatMaxG, 'g', 'máx.'],
		['Fibra', avg.fiber_g, t.fiberMinG, 'g', 'mín.'],
		['Sódio', avg.sodium_mg, t.sodiumMaxMg, 'mg', 'máx.']
	] as const);
	const num = (v: number, unit: string) => (unit === 'g' ? fmtDec(v) : fmtInt(v));
	const micros = $derived(
		Object.entries(MICRO_LABELS)
			.filter(([k]) => k in data.micros)
			.map(([k, [label, unit]]) => [label, data.micros[k], unit] as const)
	);
</script>

<svelte:head><title>Progresso · Nutrilift</title></svelte:head>

<h1>Progresso</h1>

<nav class="tabs" aria-label="Período">
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a href={link('semana')} aria-current={data.period === 'semana' ? 'page' : undefined}>Semana</a>
	<a href={link('mes')} aria-current={data.period === 'mes' ? 'page' : undefined}>Mês</a>
</nav>

<nav class="range" aria-label="Escolher período">
	<a class="btn" href={link(data.period, data.prev)} aria-label="Período anterior">‹</a>
	<h2>{title}</h2>
	{#if data.next}
		<a class="btn" href={link(data.period, data.next)} aria-label="Próximo período">›</a>
	{:else}
		<span class="btn" aria-hidden="true"></span>
	{/if}
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
</nav>

{#if data.summary.daysLogged === 0}
	<p class="empty">
		Nada registrado neste período.
		<a href={resolve('/(app)/refeicoes')}>Registre uma refeição</a> para ver suas médias contra a meta.
	</p>
{:else}
	<div class="grid">
		<section aria-labelledby="kcal-title">
			<h3 id="kcal-title">Calorias por dia</h3>
			<KcalChart days={data.days} target={t.kcal} {short} />
			<details>
				<summary class="label">Ver como tabela</summary>
				<table>
					<thead><tr><th scope="col">Dia</th><th scope="col">kcal</th></tr></thead>
					<tbody>
						{#each data.days.filter((d) => d.kcal != null) as d (d.date)}
							<tr>
								<th scope="row">{dayMonth(d.date)}</th><td class="num">{fmtInt(d.kcal ?? 0)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</details>
		</section>

		<section aria-labelledby="avg-title">
			<h3 id="avg-title">Média diária</h3>
			<p class="label">
				{data.summary.daysLogged}
				{data.summary.daysLogged === 1 ? 'dia registrado' : 'dias registrados'}
			</p>
			<table>
				<thead>
					<tr><th scope="col">Nutriente</th><th scope="col">Média</th><th scope="col">Alvo</th></tr>
				</thead>
				<tbody>
					{#each rows as [label, v, target, unit, kind] (label)}
						<tr>
							<th scope="row">{label}</th>
							<td class="num strong">{num(v, unit)} {unit}</td>
							<td class="num muted">{kind} {num(target, unit)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</section>

		{#if micros.length}
			<section aria-labelledby="micro-title">
				<h3 id="micro-title">Vitaminas e minerais</h3>
				<p class="label">Média diária nos dias registrados</p>
				<table>
					<tbody>
						{#each micros as [label, v, unit] (label)}
							<tr><th scope="row">{label}</th><td class="num">{fmtMicro(v)} {unit}</td></tr>
						{/each}
					</tbody>
				</table>
			</section>
		{/if}
	</div>
{/if}

<section class="weight" aria-labelledby="weight-title">
	<h3 id="weight-title">Peso</h3>
	<WeightChart points={data.weights} />
</section>

<style>
	.tabs {
		display: flex;
		gap: 4px;
		margin-bottom: var(--space);
	}
	.tabs a {
		min-height: var(--touch);
		display: inline-flex;
		align-items: center;
		padding: 0 16px;
		border-radius: 999px;
		text-decoration: none;
		color: var(--text-muted);
	}
	.tabs a[aria-current='page'] {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
	}
	.range {
		display: grid;
		grid-template-columns: var(--touch) 1fr var(--touch);
		align-items: center;
		gap: 8px;
		max-width: 640px;
	}
	.range h2 {
		margin: 0;
		text-align: center;
		font-size: 1.125rem;
	}
	.range h2::first-letter {
		text-transform: uppercase;
	}
	.range .btn {
		padding: 0;
		font-size: 1.5rem;
	}
	span.btn {
		border: 0;
	}
	.grid {
		display: grid;
		gap: calc(var(--space) * 2.5);
		margin-top: calc(var(--space) * 2);
	}
	section {
		max-width: 640px;
	}
	h3 {
		font-size: 1.125rem;
		margin: 0 0 var(--space);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 8px;
	}
	th,
	td {
		padding: 10px 0;
		border-top: 1px solid var(--line);
		text-align: left;
		font-weight: 400;
	}
	thead th {
		border-top: 0;
		color: var(--text-muted);
		font-size: var(--fs-label);
	}
	td {
		text-align: right;
	}
	.strong {
		font-weight: 700;
	}
	.muted {
		color: var(--text-muted);
		padding-left: var(--space);
	}
	details {
		margin-top: 8px;
	}
	summary {
		cursor: pointer;
		min-height: var(--touch);
		display: flex;
		align-items: center;
	}
	.empty {
		color: var(--text-muted);
		margin-top: calc(var(--space) * 2);
	}
	.empty a {
		color: var(--text);
	}
	.weight {
		margin-top: calc(var(--space) * 2.5);
	}
	@media (min-width: 1024px) {
		.grid {
			grid-template-columns: repeat(2, minmax(320px, 1fr));
			column-gap: calc(var(--space) * 4);
			align-items: start;
		}
		.range {
			max-width: 900px;
		}
		.grid section:first-child {
			grid-column: 1 / -1;
			max-width: 900px;
		}
	}
</style>
