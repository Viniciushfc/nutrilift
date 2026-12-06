<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ExerciseSelect from '#lib/components/features/ExerciseSelect.svelte';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const w = $derived(data.workout);

	const blocks = $derived(
		[...new Set(w.sets.map((s) => s.exercise_id))].map((id) => {
			const sets = w.sets.filter((s) => s.exercise_id === id);
			return { name: sets[0].name, sets };
		})
	);
	const volume = $derived(w.sets.reduce((t, s) => t + s.reps * s.load_kg, 0));
	const last = $derived(w.sets.at(-1));

	const title = $derived(
		new Intl.DateTimeFormat('pt-BR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC'
		}).format(new Date(w.date + 'T00:00:00Z'))
	);
</script>

<svelte:head><title>Treino · Nutrilift</title></svelte:head>

<a class="back label" href={resolve('/(app)/treinos/historico')}>‹ Histórico</a>
<h1>{title}</h1>
<p class="total">
	<span class="num">{fmtInt(volume)}</span> kg de volume · {w.sets.length}
	{w.sets.length === 1 ? 'série' : 'séries'}
</p>

<form
	method="POST"
	action="?/add"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
	class="add"
>
	<ExerciseSelect exercises={data.exercises} value={last?.exercise_id ?? ''} />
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
	<button class="btn btn-primary">Adicionar série</button>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
</form>

{#each blocks as b (b.name)}
	<section aria-label={b.name}>
		<h2>{b.name}</h2>
		<ol>
			{#each b.sets as s (s.id)}
				<li>
					<span class="label">Série {s.set_number}</span>
					<span class="num strong">{s.reps} × {fmtDec(s.load_kg)} kg</span>
					<form method="POST" action="?/removeSet" use:enhance>
						<input type="hidden" name="set" value={s.id} />
						<button class="remove" aria-label="Remover série {s.set_number} de {b.name}">×</button>
					</form>
				</li>
			{/each}
		</ol>
	</section>
{:else}
	<p class="muted">Escolha um exercício e adicione a primeira série.</p>
{/each}

<details class="danger">
	<summary class="label">Apagar este treino</summary>
	<form method="POST" action="?/delete">
		<p class="muted">As séries deste treino também serão apagadas.</p>
		<button class="btn btn-danger">Apagar treino</button>
	</form>
</details>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		min-height: var(--touch);
		text-decoration: none;
	}
	h1::first-letter {
		text-transform: uppercase;
	}
	h1 {
		margin-top: 0;
	}
	.total {
		color: var(--text-muted);
	}
	.total .num {
		color: var(--text);
		font-weight: 800;
		font-size: var(--fs-title);
	}
	.add {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--space);
		align-items: end;
		max-width: 560px;
		margin: var(--space) 0 calc(var(--space) * 2);
	}
	.add input {
		width: 100%;
	}
	.add :global(.ex),
	.add button,
	.add .error {
		grid-column: 1 / -1;
	}
	section {
		max-width: 560px;
		margin-top: calc(var(--space) * 1.5);
	}
	h2 {
		font-size: 1.125rem;
		margin: 0;
	}
	ol {
		list-style: none;
		padding: 0;
		margin: 8px 0 0;
	}
	li {
		display: grid;
		grid-template-columns: 5rem 1fr auto;
		align-items: center;
		border-top: 1px solid var(--line);
	}
	.strong {
		font-weight: 700;
	}
	.remove {
		width: var(--touch);
		height: var(--touch);
		border: 0;
		background: none;
		color: var(--text-muted);
		font-size: 1.25rem;
		cursor: pointer;
	}
	.muted {
		color: var(--text-muted);
	}
	.danger {
		margin-top: calc(var(--space) * 3);
		max-width: 560px;
	}
	summary {
		cursor: pointer;
		min-height: var(--touch);
		display: flex;
		align-items: center;
	}
</style>
