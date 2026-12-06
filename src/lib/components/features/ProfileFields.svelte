<script lang="ts">
	import {
		GOAL_LABELS,
		GOAL_PLAN,
		PACE_LABELS,
		WANTS,
		goalFromWants,
		wantsFromGoal
	} from '#lib/types.ts';
	import { DAILY_LABELS, INTENSITY_LABELS, MODALITIES, type ActivityEntry } from '#lib/activity.ts';
	import type { FieldErrors, ProfileInput } from '#lib/services/profileForm.ts';
	import { onMount, untrack } from 'svelte';

	let {
		values = {},
		errors = {},
		showOverride = false
	}: {
		values?: Partial<ProfileInput>;
		errors?: FieldErrors;
		showOverride?: boolean;
	} = $props();

	type Row = Partial<ActivityEntry> & { key: number };
	let nextKey = 0;
	const row = (e: Partial<ActivityEntry> = {}): Row => ({ ...e, key: nextKey++ });
	let rows = $state<Row[]>(untrack(() => [...(values.activities ?? []).map(row), row()]));
	const PACE_HINT = {
		lose: {
			slow: '−0,5 % do peso por semana. Mais fácil de manter.',
			moderate: '−0,75 % do peso por semana.',
			fast: '−1 % do peso por semana. Mais fome; exige mais disciplina.'
		},
		gain: {
			slow: '+150 kcal por dia. Menos gordura junto.',
			moderate: '+300 kcal por dia.',
			fast: '+500 kcal por dia. Ganha mais rápido, com mais gordura.'
		}
	} as const;
	let wants = $state<string[]>(untrack(() => wantsFromGoal(values.goal || undefined)));
	const goal = $derived(goalFromWants(wants));

	let timezone = $state('America/Sao_Paulo');
	onMount(() => {
		timezone = values.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
	});
</script>

<input type="hidden" name="timezone" value={timezone} />

<fieldset class="stack" data-step="1">
	<legend>Sobre você</legend>
	<label>
		Nome
		<input
			name="name"
			autocomplete="given-name"
			required
			maxlength="80"
			value={values.name ?? ''}
		/>
		{#if errors.name}<span class="error">{errors.name}</span>{/if}
	</label>
	<div class="choices" role="radiogroup" aria-label="Sexo biológico">
		<span>Sexo biológico <span class="label">(usado na fórmula da taxa basal)</span></span>
		<div class="pair">
			<label class="choice">
				<input type="radio" name="sex" value="F" checked={values.sex === 'F'} required /> Feminino
			</label>
			<label class="choice">
				<input type="radio" name="sex" value="M" checked={values.sex === 'M'} /> Masculino
			</label>
		</div>
		{#if errors.sex}<span class="error">{errors.sex}</span>{/if}
	</div>
	<label>
		Data de nascimento
		<input name="birth_date" type="date" required value={values.birth_date ?? ''} />
		{#if errors.birth_date}<span class="error">{errors.birth_date}</span>{/if}
	</label>
</fieldset>

<fieldset class="stack" data-step="2">
	<legend>Seu corpo</legend>
	<div class="pair">
		<label>
			Altura (cm)
			<input
				name="height_cm"
				inputmode="decimal"
				required
				pattern="[0-9]+([.,][0-9]+)?"
				value={values.height_cm ?? ''}
			/>
			{#if errors.height_cm}<span class="error">{errors.height_cm}</span>{/if}
		</label>
		<label>
			Peso (kg)
			<input
				name="weight_kg"
				inputmode="decimal"
				required
				pattern="[0-9]+([.,][0-9]+)?"
				value={values.weight_kg ?? ''}
			/>
			{#if errors.weight_kg}<span class="error">{errors.weight_kg}</span>{/if}
		</label>
	</div>
</fieldset>

<fieldset class="stack" data-step="3">
	<legend>Sua rotina</legend>
	<div class="choices" role="radiogroup" aria-label="Seu dia a dia">
		<span>Seu dia a dia <span class="label">(fora do exercício)</span></span>
		{#each Object.entries(DAILY_LABELS) as [value, label] (value)}
			<label class="choice">
				<input
					type="radio"
					name="daily_activity"
					{value}
					checked={values.daily_activity === value}
					required
				/>
				{label}
			</label>
		{/each}
		{#if errors.daily_activity}<span class="error">{errors.daily_activity}</span>{/if}
	</div>

	<div class="exercises">
		<span>Seus exercícios <span class="label">(deixe em branco se não pratica)</span></span>
		{#each rows as r, i (r.key)}
			<div class="ex-row">
				<label class="mod">
					<span class="sr-only">Exercício {i + 1}</span>
					<select name="ex_modality" bind:value={r.modality}>
						<option value={undefined}>Escolha a atividade</option>
						{#each Object.entries(MODALITIES) as [value, m] (value)}
							<option {value}>{m.label}</option>
						{/each}
					</select>
				</label>
				<label class="wk">
					<span class="small">Vezes/sem.</span>
					<input
						name="ex_per_week"
						inputmode="numeric"
						value={r.per_week ?? 3}
						aria-label="Vezes por semana do exercício {i + 1}"
					/>
				</label>
				<label class="min">
					<span class="small">Minutos</span>
					<input
						name="ex_minutes"
						inputmode="numeric"
						value={r.minutes ?? 60}
						aria-label="Minutos por sessão do exercício {i + 1}"
					/>
				</label>
				<label class="int">
					<span class="small">Intensidade</span>
					<select name="ex_intensity" aria-label="Intensidade do exercício {i + 1}">
						{#each Object.entries(INTENSITY_LABELS) as [value, label] (value)}
							<option {value} selected={(r.intensity ?? 'moderate') === value}>{label}</option>
						{/each}
					</select>
				</label>
				<button
					type="button"
					class="btn remove"
					aria-label="Tirar exercício {i + 1}"
					onclick={() => (rows = rows.filter((x) => x.key !== r.key))}
				>
					×
				</button>
			</div>
		{/each}
		<button type="button" class="btn" onclick={() => rows.push(row())}>
			+ Adicionar exercício
		</button>
		{#if errors.activities}<span class="error">{errors.activities}</span>{/if}
	</div>
</fieldset>

<fieldset class="stack" data-step="4">
	<legend>Seu objetivo</legend>
	<div class="choices" role="group" aria-label="O que você quer">
		<span>O que você quer? <span class="label">(pode marcar mais de um)</span></span>
		{#each Object.entries(WANTS) as [value, label] (value)}
			<label class="choice">
				<input type="checkbox" name="want" {value} bind:group={wants} />
				{label}
			</label>
		{/each}
		{#if errors.goal}<span class="error">{errors.goal}</span>{/if}
	</div>

	{#if goal}
		<div class="plan" aria-live="polite">
			<span class="label">Seu plano</span>
			<b>{GOAL_LABELS[goal]}</b>
			<span>{GOAL_PLAN[goal]}</span>
		</div>
	{/if}

	{#if goal === 'lose' || goal === 'gain'}
		<div class="choices" role="radiogroup" aria-label="Ritmo">
			<span>Ritmo</span>
			{#each Object.entries(PACE_LABELS) as [value, label] (value)}
				<label class="choice">
					<input
						type="radio"
						name="goal_pace"
						{value}
						checked={(values.goal_pace ?? 'moderate') === value}
					/>
					<span class="text">
						{label}<span class="label">{PACE_HINT[goal][value as keyof typeof PACE_LABELS]}</span>
					</span>
				</label>
			{/each}
		</div>
	{/if}
	{#if goal && goal !== 'maintain' && goal !== 'performance'}
		<label>
			Peso-alvo (kg) <span class="label">(opcional)</span>
			<input
				name="target_weight_kg"
				inputmode="decimal"
				pattern="[0-9]+([.,][0-9]+)?"
				value={values.target_weight_kg ?? ''}
			/>
			{#if errors.target_weight_kg}<span class="error">{errors.target_weight_kg}</span>{/if}
		</label>
	{/if}
	{#if showOverride}
		<label>
			Meta de calorias manual <span class="label">(opcional, substitui o cálculo)</span>
			<input name="kcal_override" inputmode="numeric" value={values.kcal_override ?? ''} />
			{#if errors.kcal_override}<span class="error">{errors.kcal_override}</span>{/if}
		</label>
	{/if}
</fieldset>

<style>
	fieldset {
		border: 0;
		padding: 0;
		margin: 0 0 var(--space);
	}
	legend {
		font-size: var(--fs-title);
		font-weight: 700;
		margin-bottom: var(--space);
	}
	.choices {
		display: grid;
		gap: 8px;
	}
	.choice {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 12px;
		min-height: var(--touch);
		padding: 12px 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		font-weight: 500;
		cursor: pointer;
	}
	.choice:has(input:checked) {
		border-color: var(--primary);
	}
	.choice:has(input:focus-visible) {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	.choice .text {
		display: grid;
		gap: 2px;
	}
	.plan {
		display: grid;
		gap: 4px;
		padding: 14px 16px;
		border-left: 3px solid var(--primary);
		border-radius: 0 var(--radius) var(--radius) 0;
		background: var(--surface);
	}
	.exercises {
		display: grid;
		gap: 10px;
	}
	.exercises {
		container-type: inline-size;
	}
	.ex-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr) auto;
		grid-template-areas: 'mod mod mod rm' 'wk min int int';
		gap: 8px;
		align-items: end;
		padding: 12px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.ex-row .mod {
		grid-area: mod;
	}
	.ex-row .wk {
		grid-area: wk;
	}
	.ex-row .min {
		grid-area: min;
	}
	.ex-row .int {
		grid-area: int;
	}
	.ex-row .remove {
		grid-area: rm;
	}
	@container (min-width: 560px) {
		.ex-row {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.3fr) auto;
			grid-template-areas: 'mod wk min int rm';
		}
	}
	.ex-row input,
	.ex-row select {
		width: 100%;
	}
	.small {
		font-size: var(--fs-label);
		font-weight: 400;
		color: var(--text-muted);
	}
	.remove {
		min-width: var(--touch);
		padding: 0;
		font-size: 1.25rem;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--space);
	}
</style>
