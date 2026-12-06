<script lang="ts">
	import AuthShell from '#lib/components/ui/AuthShell.svelte';
	import ProfileFields from '#lib/components/features/ProfileFields.svelte';
	import { parseProfileForm, type FieldErrors } from '#lib/services/profileForm.ts';
	import { profileMetrics } from '#lib/services/metrics.ts';
	import { GOAL_LABELS, GOAL_PLAN, PACE_LABELS } from '#lib/types.ts';
	import { isValidTimeZone, todayIn } from '#lib/utils/dates.ts';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { field } from '#lib/utils/form.ts';
	import { onMount, tick } from 'svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const STEPS = ['Sobre você', 'Seu corpo', 'Sua rotina', 'Seu objetivo', 'Suas metas'];
	const LAST = STEPS.length;
	const FIELD_STEP: Partial<Record<keyof FieldErrors, number>> = {
		name: 1,
		sex: 1,
		birth_date: 1,
		height_cm: 2,
		weight_kg: 2,
		daily_activity: 3,
		activities: 3,
		goal: 4,
		goal_pace: 4,
		target_weight_kg: 4
	};
	const stepOf = (errors: FieldErrors) =>
		Math.min(...Object.keys(errors).map((k) => FIELD_STEP[k as keyof FieldErrors] ?? 1));

	let wizard = $state(false);
	let step = $state(1);
	let formEl = $state<HTMLFormElement>();
	let heading = $state<HTMLElement>();
	let summary = $state<ReturnType<typeof readSummary>>();

	onMount(() => {
		wizard = true;
		if (form?.errors) step = stepOf(form.errors);
	});

	function readSummary(f: HTMLFormElement) {
		const fd = new FormData(f);
		const tz = field(fd, 'timezone');
		const today = todayIn(isValidTimeZone(tz) ? tz : 'America/Sao_Paulo');
		const r = parseProfileForm(fd, today);
		if (r.errors) return { errors: r.errors };
		const p = { ...r.data, user_id: 0 };
		return { profile: p, m: profileMetrics(p, r.data.weight_kg, today) };
	}

	async function go(to: number) {
		step = to;
		await tick();
		heading?.focus();
		window.scrollTo({ top: 0 });
	}

	function stepValid() {
		const want = formEl!.querySelector<HTMLInputElement>('input[name=want]')!;
		const anyWant = !!formEl!.querySelector('input[name=want]:checked');
		want.setCustomValidity(anyWant ? '' : 'Marque pelo menos uma opção.');
		const fs = formEl!.querySelector(`fieldset[data-step="${step}"]`);
		for (const el of fs?.querySelectorAll<HTMLInputElement>('input, select') ?? [])
			if (!el.checkValidity()) return el.reportValidity();
		return true;
	}

	function next() {
		if (!stepValid()) return;
		if (step === LAST - 1) {
			summary = readSummary(formEl!);
			if (summary.errors) {
				void go(stepOf(summary.errors));
				return;
			}
		}
		void go(step + 1);
	}

	function onsubmit(e: SubmitEvent) {
		if (wizard && step < LAST) {
			e.preventDefault();
			next();
		}
	}
</script>

<svelte:head><title>Seu perfil · Nutrilift</title></svelte:head>

<AuthShell title="Vamos calcular suas metas">
	{#if wizard}
		<div class="progress">
			<p class="label" bind:this={heading} tabindex="-1">
				Etapa {step} de {LAST} · <b>{STEPS[step - 1]}</b>
			</p>
			<ol aria-hidden="true">
				{#each STEPS, i}<li class:done={i < step}></li>{/each}
			</ol>
		</div>
	{:else}
		<p class="label">Com esses dados calculamos seu IMC, sua taxa basal e quanto comer por dia.</p>
	{/if}

	<form method="POST" class="stack" bind:this={formEl} {onsubmit} novalidate={wizard}>
		<div class="steps" data-at={wizard ? step : undefined}>
			<ProfileFields values={form?.values} errors={form?.errors} />
		</div>

		{#if wizard && step === LAST && summary?.m}
			{@const m = summary.m}
			{@const p = summary.profile}
			<section class="summary" aria-labelledby="metas">
				<h2 id="metas" class="sr-only">Suas metas</h2>
				<p class="kcal"><b class="display">{fmtInt(m.targets.kcal)}</b> kcal por dia</p>
				<dl class="macros">
					<div>
						<dt>Proteína</dt>
						<dd>{fmtInt(m.targets.proteinG)} g</dd>
					</div>
					<div>
						<dt>Carboidrato</dt>
						<dd>{fmtInt(m.targets.carbsG)} g</dd>
					</div>
					<div>
						<dt>Gordura</dt>
						<dd>{fmtInt(m.targets.fatG)} g</dd>
					</div>
				</dl>
				<div class="plan">
					<b>
						{GOAL_LABELS[p.goal]}{p.goal === 'lose' || p.goal === 'gain'
							? `, ritmo ${PACE_LABELS[p.goal_pace].toLowerCase()}`
							: ''}
					</b>
					<span>{GOAL_PLAN[p.goal]}</span>
					{#if p.target_weight_kg && m.weeksToTarget}
						<span>
							Chegar a {fmtDec(p.target_weight_kg)} kg leva cerca de {m.weeksToTarget} semanas nesse ritmo.
						</span>
					{/if}
				</div>
				<p class="label">
					Você gasta cerca de {fmtInt(m.tdee)} kcal por dia: {fmtInt(m.bmr)} em repouso e {fmtInt(
						m.dailyKcal
					)} no dia a dia{m.exerciseKcal ? `, mais ${fmtInt(m.exerciseKcal)} nos exercícios` : ''}.
					IMC
					{fmtDec(m.bmi)}. Tudo isso dá para mudar depois no Perfil.
				</p>
			</section>
		{/if}

		{#if wizard}
			<div class="nav">
				{#if step > 1}
					<button type="button" class="btn" onclick={() => go(step - 1)}>Voltar</button>
				{/if}
				{#if step < LAST}
					<button type="button" class="btn btn-primary" onclick={next}>Continuar</button>
				{:else}
					<button class="btn btn-primary">Salvar e começar</button>
				{/if}
			</div>
		{:else}
			<button class="btn btn-primary">Calcular minhas metas</button>
		{/if}
	</form>
</AuthShell>

<style>
	.progress {
		display: grid;
		gap: 8px;
	}
	.progress p {
		margin: 0;
	}
	.progress p:focus {
		outline: none;
	}
	.progress ol {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.progress li {
		height: 4px;
		border-radius: 2px;
		background: var(--line);
	}
	.progress li.done {
		background: var(--primary);
	}
	.steps[data-at] :global(fieldset[data-step]) {
		display: none;
	}
	.steps[data-at='1'] :global(fieldset[data-step='1']),
	.steps[data-at='2'] :global(fieldset[data-step='2']),
	.steps[data-at='3'] :global(fieldset[data-step='3']),
	.steps[data-at='4'] :global(fieldset[data-step='4']) {
		display: grid;
	}
	.nav {
		display: flex;
		gap: 8px;
	}
	.nav .btn {
		flex: 1;
	}
	.summary {
		display: grid;
		gap: var(--space);
	}
	.kcal {
		margin: 0;
		color: var(--text-muted);
	}
	.kcal b {
		display: block;
		color: var(--text);
	}
	.macros {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin: 0;
	}
	.macros div {
		padding: 10px 12px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.macros dt {
		font-size: var(--fs-label);
		color: var(--text-muted);
	}
	.macros dd {
		margin: 0;
		font-weight: 700;
	}
	.plan {
		display: grid;
		gap: 4px;
		padding: 14px 16px;
		border-left: 3px solid var(--primary);
		border-radius: 0 var(--radius) var(--radius) 0;
		background: var(--surface);
	}
</style>
