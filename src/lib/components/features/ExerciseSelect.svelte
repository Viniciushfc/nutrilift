<script lang="ts">
	import { MUSCLE_GROUPS_LABELS } from '#lib/workouts.ts';

	let {
		exercises,
		value = '',
		name = ''
	}: {
		exercises: { id: number; name: string; muscle_group: string }[];
		value?: number | '' | 'new';
		name?: string;
	} = $props();
	const groups = Object.entries(MUSCLE_GROUPS_LABELS);
	const byGroup = $derived(
		groups.map(([g, label]) => ({ label, list: exercises.filter((e) => e.muscle_group === g) }))
	);
</script>

<div class="ex">
	<label>
		Exercício
		<select name="exercise" required {value}>
			<option value="" disabled>Escolha…</option>
			{#each byGroup as g (g.label)}
				<optgroup label={g.label}>
					{#each g.list as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
				</optgroup>
			{/each}
			<option value="new">Outro (digitar o nome)</option>
		</select>
	</label>
	<div class="custom">
		<label>
			Nome do exercício
			<input name="exercise_name" maxlength="60" autocomplete="off" value={name} />
		</label>
		<label>
			Grupo muscular
			<select name="muscle_group">
				{#each groups as [g, label] (g)}<option value={g}>{label}</option>{/each}
			</select>
		</label>
	</div>
</div>

<style>
	.ex {
		display: grid;
		gap: var(--space);
	}
	.custom {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 10px;
		padding: 12px;
		border-radius: 12px;
		background: var(--surface);
	}
	.ex:not(:has(option[value='new']:checked)) .custom {
		display: none;
	}
	select,
	input {
		width: 100%;
	}
</style>
