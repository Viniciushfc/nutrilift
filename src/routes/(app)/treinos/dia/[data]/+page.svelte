<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import CheckToggle from '#lib/components/ui/CheckToggle.svelte';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import { closeOnSuccess } from '#lib/utils/sheet.ts';
	import ExerciseSelect from '#lib/components/features/ExerciseSelect.svelte';
	import TrainingTabs from '#lib/components/features/TrainingTabs.svelte';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { groupsTitle, type DaySet } from '#lib/workouts.ts';
	import {
		applyAdds,
		applyPlanChecks,
		dayTraining,
		readSet,
		setsText
	} from '#lib/services/training.ts';
	import { page } from '$app/state';
	import { checksFor, pendingFor, queueAction } from '#lib/state/offline.svelte.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const adds = $derived(pendingFor(page.url.pathname, 'add'));
	const sets = $derived(
		applyAdds(
			applyPlanChecks(data.plan, data.sets, checksFor(page.url.pathname, 'plan')),
			adds,
			data.exercises
		)
	);
	const tr = $derived(dayTraining(data.plan, sets));
	let addError = $state('');

	const addSet: SubmitFunction = ({ formData, formElement, cancel }) => {
		cancel();
		const f = Object.fromEntries(
			[...formData].map(([k, v]) => [k, typeof v === 'string' ? v : ''])
		);
		const t = readSet(f.reps ?? '', f.load_kg ?? '');
		const name = (f.exercise_name ?? '').trim();
		addError =
			'error' in t
				? t.error
				: !f.exercise
					? 'Escolha o exercício.'
					: f.exercise === 'new' && (!name || name.length > 60)
						? 'Digite o nome do exercício (até 60 letras).'
						: '';
		if (addError) return;
		queueAction({
			path: page.url.pathname,
			action: 'add',
			fields: { ...f, client_id: crypto.randomUUID() }
		});
		formElement.closest<HTMLElement>('[popover]')?.hidePopover();
	};
	const day = $derived(data.weekdayLabel.toLowerCase());
	const rotinaHref = $derived(`${resolve('/(app)/treinos/rotina')}?dia=${data.weekday}`);
	const setCount = $derived(
		tr.planned.reduce((n, p) => n + p.sets.length, 0) +
			tr.extras.reduce((n, e) => n + e.sets.length, 0)
	);
	const name = $derived(
		tr.planned.length
			? groupsTitle(tr.planned.map((p) => p.plan.muscle_group))
			: setCount
				? 'Treino livre'
				: 'Descanso'
	);
	const date = $derived(
		new Intl.DateTimeFormat('pt-BR', {
			weekday: 'long',
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC'
		}).format(new Date(data.date + 'T00:00:00Z'))
	);
	const where = $derived(form && 'where' in form ? form.where : null);
	const last = $derived(
		adds.length
			? sets.at(-1)
			: [...tr.extras.flatMap((e) => e.sets), ...tr.planned.flatMap((p) => p.sets)].sort(
					(a, b) => b.id - a.id
				)[0]
	);
</script>

{#snippet chips(sets: DaySet[], exercise: string)}
	<ul class="chips" aria-label="Séries de {exercise}">
		{#each sets as s (s.id)}
			<li>
				{#if s.id < 0}
					<span class="chip num pending" title="Ainda não enviada">
						{s.reps} × {fmtDec(s.load_kg)}
					</span>
				{:else}
					<button
						class="chip num"
						popovertarget="set-{s.id}"
						aria-label="{s.reps} × {fmtDec(
							s.load_kg
						)} kg, série {s.set_number} de {exercise}: ajustar"
					>
						{s.reps} × {fmtDec(s.load_kg)}
					</button>
					<Sheet id="set-{s.id}" title="{exercise} · série {s.set_number}">
						<form method="POST" action="?/editSet" use:enhance={closeOnSuccess} class="grid2">
							<input type="hidden" name="set" value={s.id} />
							<label>
								Repetições
								<input name="reps" inputmode="numeric" required value={s.reps} />
							</label>
							<label>
								Carga (kg)
								<input
									name="load_kg"
									inputmode="decimal"
									value={String(s.load_kg).replace('.', ',')}
								/>
							</label>
							{#if where === 'set' && form?.error}<p class="error span" role="alert">
									{form.error}
								</p>{/if}
							<button class="btn btn-primary span">Salvar série</button>
							<button class="btn btn-danger span" formaction="?/removeSet" formnovalidate>
								Remover série
							</button>
						</form>
					</Sheet>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<svelte:head><title>Treino do dia · Nutrilift</title></svelte:head>

<div class="day">
	<TrainingTabs current="dia" weekday={data.weekday} />

	<div class="cols">
		<div class="main">
			<header>
				<nav class="day-nav" aria-label="Escolher dia">
					<a
						class="arrow"
						href={resolve('/(app)/treinos/dia/[data]', { data: data.prev })}
						aria-label="Dia anterior"
					>
						‹
					</a>
					<span class="date">{data.date === data.today ? `Hoje, ${date}` : date}</span>
					{#if data.next}
						<a
							class="arrow"
							href={resolve('/(app)/treinos/dia/[data]', { data: data.next })}
							aria-label="Próximo dia"
						>
							›
						</a>
					{:else}
						<span class="arrow" aria-hidden="true"></span>
					{/if}
				</nav>
				<h1>{name}</h1>

				{#if tr.planned.length}
					<div class="segs" aria-hidden="true">
						{#each tr.planned as p (p.plan.id)}<i class:on={p.sets.length > 0}></i>{/each}
					</div>
					<p class="status">
						<strong>{tr.done} de {tr.planned.length}</strong>
						{tr.planned.length === 1 ? 'exercício feito' : 'exercícios feitos'}
						{#if setCount}<span class="muted">
								· {fmtInt(tr.volume)} kg em {setCount}
								{setCount === 1 ? 'série' : 'séries'}
							</span>{/if}
					</p>
				{:else}
					<p class="status muted">
						{#if setCount}
							{fmtInt(tr.volume)} kg em {setCount} {setCount === 1 ? 'série' : 'séries'}.
						{/if}
						Nada na rotina de {day}.
					</p>
				{/if}
			</header>

			{#if form?.error && !where}<p class="error" role="alert">{form.error}</p>{/if}

			{#if tr.planned.length}
				<ol class="sheet-list" aria-label="Rotina de {day}">
					{#each tr.planned as { plan, sets } (plan.id)}
						<li class:done={sets.length > 0}>
							<CheckToggle
								field="plan"
								id={plan.id}
								done={sets.length > 0}
								label="Fiz: {plan.name}"
							/>
							<div class="body">
								<span class="name">{plan.name}</span>
								<span class="num target">{setsText(plan.sets)}</span>
								{#if sets.length}{@render chips(sets, plan.name)}{/if}
							</div>
						</li>
					{/each}
				</ol>
			{:else if !setCount}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a class="btn btn-primary empty-cta" href={rotinaHref}>Montar a rotina de {day}</a>
			{/if}

			{#if tr.extras.length}
				<h2 class="divider">{tr.planned.length ? 'Fora da rotina' : 'Feito hoje'}</h2>
				<ul class="sheet-list">
					{#each tr.extras as e (e.exercise_id)}
						<li class="extra">
							<div class="body">
								<span class="name">{e.sets[0].name}</span>
								{@render chips(e.sets, e.sets[0].name)}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<aside class="side" aria-label="Ações do treino">
			<button class="btn btn-block mobile-only" popovertarget="extra">
				<span aria-hidden="true">+</span>
				{tr.planned.length ? 'Fiz outro exercício' : 'Registrar exercício'}
			</button>
			<Sheet
				id="extra"
				title={tr.planned.length ? 'Fiz outro exercício' : 'Registrar exercício'}
				inline
			>
				<p class="label hint">Entra só neste dia; a rotina não muda.</p>
				<form method="POST" action="?/add" use:enhance={addSet} class="grid2">
					<ExerciseSelect
						exercises={data.exercises}
						value={last ? (last.exercise_id < 0 ? 'new' : last.exercise_id) : ''}
						name={last && last.exercise_id < 0 ? last.name : ''}
					/>
					<label>
						Repetições
						<input name="reps" inputmode="numeric" required value={last?.reps ?? 10} />
					</label>
					<label>
						Carga (kg)
						<input
							name="load_kg"
							inputmode="decimal"
							value={last ? String(last.load_kg).replace('.', ',') : ''}
						/>
					</label>
					{#if addError || (where === 'add' && form?.error)}<p class="error span" role="alert">
							{addError || form?.error}
						</p>{/if}
					<button class="btn btn-primary span">Adicionar série</button>
				</form>
			</Sheet>

			<nav class="go" aria-label="Mais de treino">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a class="btn" href={rotinaHref}>{tr.planned.length ? 'Editar rotina' : 'Rotina'}</a>
				<a class="btn" href={resolve('/(app)/treinos/historico')}>Histórico e recordes</a>
			</nav>
		</aside>
	</div>
</div>

<style>
	.day {
		max-width: 640px;
	}
	header {
		margin: var(--space) 0 calc(var(--space) * 1.25);
	}
	.day-nav {
		display: grid;
		grid-template-columns: var(--touch) 1fr var(--touch);
		align-items: center;
		margin: 0 -10px;
	}
	.date {
		text-align: center;
		color: var(--text-muted);
	}
	.date::first-letter {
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
	@media (hover: hover) {
		a.arrow:hover {
			background: var(--surface);
		}
	}
	h1 {
		margin: 4px 0 14px;
		font-size: clamp(2.25rem, 11vw, 3.5rem);
		font-weight: 900;
		font-stretch: 125%;
		letter-spacing: -0.03em;
		line-height: 0.95;
		text-wrap: balance;
	}
	.segs {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 4px;
	}
	.segs i {
		height: 6px;
		border-radius: 3px;
		background: var(--surface-2);
		transition: background-color 0.2s;
	}
	.segs i.on {
		background: var(--primary);
	}
	.status {
		margin: 10px 0 0;
	}
	.muted {
		color: var(--text-muted);
	}
	.sheet-list {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--line);
	}
	.sheet-list > li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 6px;
		align-items: start;
		padding: 6px 0 10px;
		border-bottom: 1px solid var(--line);
	}
	.sheet-list > li.extra {
		grid-template-columns: minmax(0, 1fr);
		padding-top: 12px;
	}
	.body {
		display: grid;
		gap: 2px;
		padding-top: 10px;
	}
	.extra .body {
		padding-top: 0;
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.target {
		color: var(--text-muted);
		font-size: 0.9375rem;
	}
	li:not(.done):not(.extra) .name {
		color: var(--text-muted);
		font-weight: 500;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		list-style: none;
		padding: 0;
		margin: 8px 0 0;
	}
	.chip {
		min-height: 40px;
		padding: 0 14px;
		border: 0;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		font-size: 0.9375rem;
		cursor: pointer;
		touch-action: manipulation;
	}
	.pending {
		display: inline-flex;
		align-items: center;
		cursor: default;
		outline: 1px dashed var(--text-muted);
		outline-offset: -1px;
	}
	@media (hover: hover) {
		.chip:not(.pending):hover {
			outline: 1px solid var(--primary);
		}
	}
	.divider {
		margin: calc(var(--space) * 1.5) 0 6px;
		font-size: var(--fs-label);
		font-weight: 400;
		color: var(--text-muted);
	}
	.grid2 {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 12px;
		align-items: end;
	}
	.grid2 input {
		width: 100%;
	}
	.grid2 :global(.ex),
	.span {
		grid-column: 1 / -1;
	}
	.hint {
		margin: 0 0 12px;
	}
	.empty-cta {
		width: 100%;
	}
	@media (min-width: 1024px) {
		.empty-cta {
			width: auto;
		}
	}
	.side {
		display: grid;
		gap: 10px;
		margin-top: calc(var(--space) * 1.5);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.go .btn {
		flex: 1 1 140px;
	}
	@media (min-width: 1024px) {
		.day {
			max-width: none;
		}
		.cols {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 360px;
			gap: 40px;
			align-items: start;
		}
		header {
			margin: calc(var(--space) * 1.5) 0 calc(var(--space) * 2);
		}
		.day-nav {
			grid-template-columns: var(--touch) auto var(--touch);
			justify-content: start;
		}
		h1 {
			font-size: clamp(3rem, 4.6vw, 5rem);
		}
		.segs i {
			height: 8px;
			border-radius: 4px;
		}
		.status {
			font-size: 1.125rem;
		}
		.sheet-list {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
			gap: 12px;
			border: 0;
		}
		.sheet-list > li,
		.sheet-list > li.extra {
			padding: 10px 16px 16px 14px;
			border: 1px solid transparent;
			border-radius: var(--radius);
			background: var(--surface);
		}
		.sheet-list > li.extra {
			padding-top: 18px;
		}
		.sheet-list > li.done {
			border-color: color-mix(in srgb, var(--primary) 45%, transparent);
		}
		.divider {
			margin-top: calc(var(--space) * 2);
		}
		.side {
			position: sticky;
			top: calc(var(--space) * 2);
			gap: var(--space);
			margin-top: 0;
			padding: 20px;
			border-radius: var(--radius);
			background: var(--surface);
		}
		.go {
			flex-direction: column;
			padding-top: var(--space);
			border-top: 1px solid var(--line);
		}
		.go .btn {
			flex: none;
		}
	}
</style>
