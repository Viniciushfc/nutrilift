<script lang="ts">
	import { resolve } from '$app/paths';
	import { MUSCLE_GROUPS_LABELS } from '#lib/workouts.ts';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const day = (d: string, o: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
	const maxVolume = $derived(Math.max(1, ...data.week.groups.map((g) => g.volume)));
	const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
	const groupLabel = (g: string) => MUSCLE_GROUPS_LABELS[g] ?? g;
</script>

<svelte:head><title>Histórico de treinos · Nutrilift</title></svelte:head>

<a class="back label" href={resolve('/(app)/treinos')}>‹ Treino do dia</a>
<h1>Histórico de treinos</h1>

<div class="grid">
	<section aria-labelledby="week-title">
		<h2 id="week-title">Volume da semana</h2>
		<p class="label">
			{day(data.week.from, { day: 'numeric', month: 'short' })} – {day(data.week.to, {
				day: 'numeric',
				month: 'short'
			})} · séries × repetições × carga
		</p>
		{#if data.week.groups.length}
			<dl class="volume">
				{#each data.week.groups as g (g.muscle_group)}
					<div class="row">
						<dt>{groupLabel(g.muscle_group)}</dt>
						<dd class="num">
							{fmtInt(g.volume)} kg
							<span class="label">· {g.sets} {g.sets === 1 ? 'série' : 'séries'}</span>
						</dd>
						<dd class="track" aria-hidden="true">
							<span class="bar" style:width="{(g.volume / maxVolume) * 100}%"></span>
						</dd>
					</div>
				{/each}
			</dl>
		{:else}
			<p class="muted">Nenhuma série nesta semana ainda.</p>
		{/if}
	</section>

	<section aria-labelledby="hist-title">
		<h2 id="hist-title">Histórico</h2>
		{#if data.workouts.length}
			<ul class="list">
				{#each data.workouts as w (w.id)}
					<li>
						<a href={resolve('/(app)/treinos/[id]', { id: String(w.id) })}>
							<span class="name">
								{cap(day(w.date, { weekday: 'long', day: 'numeric', month: 'short' }))}
							</span>
							<span class="num strong">{fmtInt(w.volume)} kg</span>
							<span class="label">
								{w.sets
									? `${w.sets} ${w.sets === 1 ? 'série' : 'séries'} · ${w.groups.split(',').map(groupLabel).join(', ')}`
									: 'Sem séries'}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">Os treinos que você marcar ou registrar aparecem aqui.</p>
		{/if}
	</section>

	{#if data.records.length}
		<section aria-labelledby="pr-title">
			<h2 id="pr-title">Recordes de carga</h2>
			<table>
				<thead>
					<tr><th scope="col">Exercício</th><th scope="col">Carga</th><th scope="col">Data</th></tr>
				</thead>
				<tbody>
					{#each data.records as r (r.name)}
						<tr>
							<th scope="row">{r.name}</th>
							<td class="num strong">{fmtDec(r.load_kg)} kg × {r.reps}</td>
							<td class="num muted">{day(r.date, { day: '2-digit', month: '2-digit' })}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}
</div>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		min-height: var(--touch);
		text-decoration: none;
	}
	h1 {
		margin-top: 0;
	}
	.grid {
		display: grid;
		gap: calc(var(--space) * 2.5);
		margin-top: calc(var(--space) * 1.5);
	}
	section {
		max-width: 640px;
	}
	h2 {
		font-size: 1.125rem;
		margin: 0 0 4px;
	}
	.muted {
		color: var(--text-muted);
	}
	.volume {
		display: grid;
		gap: 14px;
		margin: var(--space) 0 0;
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
	.track {
		grid-column: 1 / -1;
		line-height: 0;
	}
	.bar {
		display: block;
		height: 6px;
		border-radius: 3px;
		background: var(--color-offwhite);
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 8px 0 0;
	}
	.list li + li {
		border-top: 1px solid var(--line);
	}
	.list a {
		display: grid;
		grid-template-columns: 1fr auto;
		column-gap: var(--space);
		padding: 12px 4px;
		text-decoration: none;
		min-height: var(--touch);
	}
	.list a:hover .name {
		text-decoration: underline;
	}
	.name {
		font-weight: 500;
	}
	.list .label {
		grid-column: 1 / -1;
	}
	.strong {
		font-weight: 700;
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
		padding-left: var(--space);
	}
	@media (min-width: 1024px) {
		.grid {
			grid-template-columns: repeat(2, minmax(320px, 1fr));
			column-gap: calc(var(--space) * 4);
			align-items: start;
		}
	}
</style>
