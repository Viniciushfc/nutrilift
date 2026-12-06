<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ExerciseSelect from '#lib/components/features/ExerciseSelect.svelte';
	import TrainingTabs from '#lib/components/features/TrainingTabs.svelte';
	import CopyToDays from '#lib/components/ui/CopyToDays.svelte';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import { closeOnSuccess } from '#lib/utils/sheet.ts';
	import WeekdayTabs from '#lib/components/ui/WeekdayTabs.svelte';
	import { WEEKDAYS } from '#lib/utils/dates.ts';
	import { fmtInt } from '#lib/utils/format.ts';
	import { setsSummary } from '#lib/services/training.ts';
	import { groupsTitle } from '#lib/workouts.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const dayName = $derived(WEEKDAYS[data.weekday - 1]);
	const day = $derived(dayName.toLowerCase());
	const q = $derived(`?dia=${data.weekday}&`);
	const dayHref = (n: number) => `${resolve('/(app)/treinos/rotina')}?dia=${n}`;
	const totalSets = $derived(data.plan.reduce((n, p) => n + p.sets.length, 0));
	const where = $derived(form && 'where' in form ? form.where : null);
	const kg = (v: number) => (v ? String(v).replace('.', ',') : '');
</script>

<svelte:head><title>Rotina de treino · Nutrilift</title></svelte:head>

<div class="rotina">
	<TrainingTabs current="rotina" weekday={data.weekday} />
	<p class="label intro">
		O que treinar em cada dia da semana. No treino do dia, você marca o que fez.
	</p>

	<nav class="board desktop-only" aria-label="Semana">
		{#each data.week as items, i (i)}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- link com ?dia=N (dayHref usa resolve) -->
			<a
				href={dayHref(i + 1)}
				class="col"
				class:rest={!items.length}
				aria-current={data.weekday === i + 1 ? 'page' : undefined}
			>
				<span class="wd">{WEEKDAYS[i]}</span>
				<strong class="tt">
					{items.length ? groupsTitle(items.map((p) => p.muscle_group)) : 'Descanso'}
				</strong>
				{#if items.length}
					<ul>
						{#each items as p (p.id)}
							<li>
								<span class="nm">{p.name}</span> <span class="num">{setsSummary(p.sets).main}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/each}
	</nav>

	<div class="cols">
		<div class="main">
			<div class="mobile-only">
				<WeekdayTabs
					current={data.weekday}
					href={dayHref}
					marked={data.week.flatMap((d, i) => (d.length ? [i + 1] : []))}
				/>
			</div>

			<header>
				<p class="dayname">{dayName}</p>
				<h1>{data.plan.length ? groupsTitle(data.plan.map((p) => p.muscle_group)) : 'Descanso'}</h1>
				<p class="label">
					{#if data.plan.length}
						{data.plan.length}
						{data.plan.length === 1 ? 'exercício' : 'exercícios'} · {totalSets}
						{totalSets === 1 ? 'série' : 'séries'}{data.volume
							? ` · ${fmtInt(data.volume)} kg de volume`
							: ''}
					{:else}
						Nada na rotina de {day}. Adicione um exercício para montar o treino deste dia.
					{/if}
				</p>
			</header>

			{#if form && 'error' in form && form.error && !('where' in form)}
				<p class="error" role="alert">{form.error}</p>
			{/if}

			{#if data.plan.length}
				<ol class="list">
					{#each data.plan as p (p.id)}
						<li>
							<details>
								<summary>
									<span class="name">{p.name}</span>
									<span class="num target">
										<strong>{setsSummary(p.sets).main}</strong>
										{#if setsSummary(p.sets).load}<span>{setsSummary(p.sets).load}</span>{/if}
									</span>
								</summary>
								<form
									method="POST"
									action="{q}/update"
									use:enhance={() =>
										({ update }) =>
											update({ reset: false })}
									class="edit"
								>
									<input type="hidden" name="item" value={p.id} />
									<table>
										<thead>
											<tr>
												<th scope="col"><span class="sr-only">Série</span></th><th scope="col">
													Repetições
												</th><th scope="col">Carga (kg)</th>
											</tr>
										</thead>
										<tbody>
											{#each p.sets as set, i (i)}
												<tr>
													<th scope="row" class="label">Série {i + 1}</th>
													<td>
														<input
															name="reps"
															inputmode="numeric"
															required
															value={set.reps}
															aria-label="Repetições da série {i + 1}"
														/>
													</td>
													<td>
														<input
															name="load_kg"
															inputmode="decimal"
															value={kg(set.load_kg)}
															aria-label="Carga da série {i + 1} (kg)"
														/>
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
									<div class="actions">
										<button class="btn btn-primary">Salvar</button>
										<button class="btn" name="op" value="add">+ Série</button>
										<button class="btn" name="op" value="drop" disabled={p.sets.length === 1}>
											− Série
										</button>
										<button class="btn btn-danger" formaction="{q}/remove" formnovalidate>
											Tirar da rotina
										</button>
									</div>
								</form>
							</details>
						</li>
					{/each}
				</ol>
			{/if}

			{#if data.plan.length}
				<CopyToDays
					what="a rotina"
					current={data.weekday}
					action="{q}/copy"
					copied={form && 'copied' in form ? form.copied : undefined}
					error={where === 'copy' ? form?.error : undefined}
				/>
			{/if}
		</div>

		<aside class="side" aria-label="Adicionar à rotina">
			<button class="btn btn-primary btn-block mobile-only" popovertarget="add-exercise">
				<span aria-hidden="true">+</span> Adicionar exercício
			</button>
			<Sheet id="add-exercise" title="Adicionar à rotina de {day}" inline>
				<form method="POST" action="{q}/add" use:enhance={closeOnSuccess} class="fields">
					<ExerciseSelect exercises={data.exercises} />
					<label>Séries <input name="sets" inputmode="numeric" required value="3" /></label>
					<label>Repetições <input name="reps" inputmode="numeric" required value="10" /></label>
					<label>Carga (kg) <input name="load_kg" inputmode="decimal" /></label>
					<p class="label hint">Começa com séries iguais; depois dá para mudar cada uma.</p>
					{#if where === 'add' && form && 'error' in form}
						<p class="error hint" role="alert">{form.error}</p>
					{/if}
					<button class="btn btn-primary">Pôr na rotina de {day}</button>
				</form>
			</Sheet>
		</aside>
	</div>
</div>

<style>
	.rotina {
		max-width: 640px;
	}
	.intro {
		max-width: 52ch;
		margin: var(--space) 0;
	}
	header {
		margin: calc(var(--space) * 1.5) 0 var(--space);
	}
	.dayname {
		margin: 0;
		color: var(--text-muted);
	}
	h1 {
		margin: 2px 0 8px;
		font-size: clamp(2.25rem, 11vw, 3.5rem);
		font-weight: 900;
		font-stretch: 125%;
		letter-spacing: -0.03em;
		line-height: 0.95;
		text-wrap: balance;
	}
	header .label {
		margin: 0;
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--line);
	}
	.list li {
		border-bottom: 1px solid var(--line);
	}
	.list summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: var(--space);
		align-items: center;
		min-height: 56px;
		padding: 8px 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	@media (hover: hover) {
		.list summary:hover .name {
			text-decoration: underline;
		}
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.target {
		display: grid;
		justify-items: end;
		line-height: 1.2;
	}
	.target span {
		color: var(--text-muted);
		font-size: var(--fs-label);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		align-items: end;
	}
	.fields input {
		width: 100%;
	}
	.fields :global(.ex),
	.fields > button,
	.hint {
		grid-column: 1 / -1;
	}
	.hint {
		margin: 0;
	}
	.edit {
		padding-bottom: var(--space);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	thead th {
		padding: 0 0 6px;
		font-size: var(--fs-label);
		font-weight: 400;
		color: var(--text-muted);
		text-align: left;
	}
	thead th:first-child,
	tbody th {
		width: 4.5rem;
	}
	tbody th {
		text-align: left;
		font-weight: 400;
	}
	td {
		padding: 0 0 8px 8px;
	}
	td input {
		width: 100%;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 4px;
	}
	.actions .btn-danger {
		margin-left: auto;
	}
	.side {
		margin-top: calc(var(--space) * 1.5);
	}
	.board {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: calc(var(--space) * 2);
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-height: 168px;
		padding: 12px;
		border: 1px solid transparent;
		border-radius: 12px;
		background: var(--surface);
		color: var(--text);
		text-decoration: none;
	}
	.col.rest {
		background: none;
		border: 1px dashed var(--line);
	}
	.col[aria-current='page'] {
		border: 1px solid var(--primary);
	}
	@media (hover: hover) {
		.col:hover {
			border-color: color-mix(in srgb, var(--primary) 50%, transparent);
		}
	}
	.wd {
		font-size: var(--fs-label);
		color: var(--text-muted);
	}
	.col[aria-current='page'] .wd {
		color: var(--primary);
		font-weight: 700;
	}
	.tt {
		font-stretch: 125%;
		font-weight: 800;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.rest .tt {
		color: var(--text-muted);
		font-weight: 500;
	}
	.col ul {
		display: grid;
		gap: 4px;
		list-style: none;
		padding: 0;
		margin: 4px 0 0;
		font-size: var(--fs-label);
	}
	.col li {
		display: flex;
		justify-content: space-between;
		gap: 6px;
		color: var(--text-muted);
	}
	.nm {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.col li .num {
		flex: none;
		color: var(--text);
	}
	.col {
		container-type: inline-size;
	}
	@container (max-width: 160px) {
		.col li {
			flex-direction: column;
			gap: 0;
		}
	}
	@media (min-width: 1024px) {
		.rotina {
			max-width: none;
		}
		.intro {
			margin-bottom: calc(var(--space) * 1.5);
		}
		.cols {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 360px;
			gap: 40px;
			align-items: start;
		}
		header {
			margin-top: 0;
		}
		.list {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			gap: 12px;
			align-items: start;
			border: 0;
		}
		.list li {
			padding: 4px 16px;
			border: 0;
			border-radius: var(--radius);
			background: var(--surface);
		}
		.side {
			position: sticky;
			top: calc(var(--space) * 2);
			margin-top: 0;
			padding: 20px;
			border-radius: var(--radius);
			background: var(--surface);
		}
	}
</style>
