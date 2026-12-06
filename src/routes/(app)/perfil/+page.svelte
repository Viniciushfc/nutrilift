<script lang="ts">
	import ProfileFields from '#lib/components/features/ProfileFields.svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { GOAL_LABELS, PACE_LABELS } from '#lib/types.ts';
	import { activityText } from '#lib/activity.ts';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { onMount } from 'svelte';
	import { install, installHint, isInstalled, promptInstall } from '#lib/state/install.svelte.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const m = $derived(data.metrics);
	const values = $derived({ ...data.profile, weight_kg: m.weightKg });
	const activitiesText = $derived(
		data.profile.activities.length
			? ` (${data.profile.activities.map(activityText).join('; ')})`
			: ''
	);
	const goalText = $derived.by(() => {
		const p = data.profile;
		let t = `Objetivo: ${GOAL_LABELS[p.goal]}`;
		if (p.goal === 'lose' || p.goal === 'gain')
			t += `, ritmo ${PACE_LABELS[p.goal_pace].toLowerCase()}`;
		if (p.target_weight_kg) t += `, alvo ${fmtDec(p.target_weight_kg)} kg`;
		if (m.weeksToTarget) t += ` (≈ ${m.weeksToTarget} semanas)`;
		return t;
	});

	let installed = $state(true);
	let hint = $state('');
	onMount(() => (installed = isInstalled()));
	const onInstall = () => (install.event ? promptInstall() : (hint = installHint()));

	const clearCaches = () => async () => {
		if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
		location.assign(resolve('/login'));
	};
</script>

<svelte:head><title>Perfil · Nutrilift</title></svelte:head>

<h1>Olá, {data.profile.name}</h1>
<p class="label">{goalText}</p>

<div class="cols">
	<div class="col">
		<section class="metrics" aria-labelledby="metas">
			<h2 id="metas" class="sr-only">Suas métricas</h2>
			<div class="kcal">
				<p class="display num">{fmtInt(m.targets.kcal)}</p>
				<p class="label">kcal por dia{data.profile.kcal_override ? ' (meta manual)' : ''}</p>
			</div>
			<dl class="grid">
				<div>
					<dt class="label">Proteína</dt>
					<dd class="num">{fmtInt(m.targets.proteinG)} g</dd>
				</div>
				<div>
					<dt class="label">Carboidrato</dt>
					<dd class="num">{fmtInt(m.targets.carbsG)} g</dd>
				</div>
				<div>
					<dt class="label">Gordura</dt>
					<dd class="num">{fmtInt(m.targets.fatG)} g</dd>
				</div>
				<div>
					<dt class="label">IMC</dt>
					<dd class="num">{fmtDec(m.bmi)} <span class="label">{m.bmiCategory}</span></dd>
				</div>
				<div>
					<dt class="label">Taxa basal</dt>
					<dd class="num">{fmtInt(m.bmr)} kcal</dd>
				</div>
				<div>
					<dt class="label">Gasto diário</dt>
					<dd class="num">{fmtInt(m.tdee)} kcal</dd>
				</div>
			</dl>
			<p class="label explain">
				Gasto diário = taxa basal {fmtInt(m.bmr)} + dia a dia {fmtInt(m.dailyKcal)} + exercícios
				{fmtInt(m.exerciseKcal)} kcal{activitiesText}. A taxa basal é o que seu corpo gasta em
				repouso. A meta parte do gasto diário e se ajusta ao seu objetivo, sem ficar abaixo da taxa
				basal.
			</p>
		</section>

		<section aria-labelledby="peso">
			<h2 id="peso">Peso</h2>
			<form method="POST" action="?/weight" use:enhance class="weight">
				<label for="weight-today">Peso de hoje (kg)</label>
				<input id="weight-today" name="weight_kg" inputmode="decimal" required />
				<button class="btn btn-primary">Registrar peso</button>
			</form>
			{#if form?.weightError}<p class="error">{form.weightError}</p>{/if}
			{#if form?.weightSaved}<p role="status" class="saved">{form.weightSaved}</p>{/if}
			<ul class="history">
				{#each data.weights as w (w.date)}
					<li>
						<span class="label">{w.date.split('-').reverse().join('/')}</span>
						<span class="num">{fmtDec(w.weight_kg)} kg</span>
					</li>
				{/each}
			</ul>
		</section>
	</div>
	<div class="col">
		<section aria-labelledby="dados">
			<h2 id="dados">Seus dados</h2>
			<form method="POST" action="?/profile" use:enhance class="stack">
				<ProfileFields {values} errors={form?.profileErrors} showOverride />
				<button class="btn btn-primary">Salvar perfil</button>
				{#if form?.profileSaved}<p role="status" class="saved">{form.profileSaved}</p>{/if}
				{#if form?.profileErrors}
					<p class="error" role="alert">Confira os campos marcados acima.</p>
				{/if}
			</form>
		</section>

		<section aria-labelledby="conta" class="stack">
			<h2 id="conta">Conta</h2>
			<p class="label">{data.email}</p>
			<div class="actions">
				{#if !installed}
					<button class="btn btn-primary" type="button" onclick={onInstall}>Instalar app</button>
				{/if}
				<a class="btn" href={resolve('/(app)/perfil/exportar')} download>Exportar meus dados</a>
				<form method="POST" action="?/logout" use:enhance={clearCaches}>
					<button class="btn">Sair</button>
				</form>
			</div>
			{#if hint}<p class="label" role="status">{hint}</p>{/if}
			<details>
				<summary>Apagar conta</summary>
				<form method="POST" action="?/delete" class="stack danger">
					<p>Apaga seu perfil, refeições, treinos e conversas com o coach. Não dá para desfazer.</p>
					<label>
						Digite APAGAR para confirmar
						<input name="confirm" autocomplete="off" required />
					</label>
					{#if form?.deleteError}<p class="error">{form.deleteError}</p>{/if}
					<button class="btn btn-danger">Apagar minha conta</button>
				</form>
			</details>
		</section>
	</div>
</div>

<style>
	section {
		max-width: 640px;
		margin-top: calc(var(--space) * 2.5);
	}
	h1 {
		margin-bottom: 4px;
	}
	.kcal p {
		margin: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space);
		margin: calc(var(--space) * 1.5) 0 var(--space);
	}
	@media (max-width: 349px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	dd {
		margin: 2px 0 0;
		font-weight: 700;
		font-size: 1.125rem;
	}
	dd .label {
		display: block;
		font-size: var(--fs-label);
	}
	.explain {
		max-width: 60ch;
	}
	.saved {
		margin: 0;
		font-weight: 600;
	}
	.weight {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 6px 10px;
	}
	.weight label {
		grid-column: 1 / -1;
	}
	.history {
		list-style: none;
		padding: 0;
		margin: var(--space) 0 0;
	}
	.history li {
		display: flex;
		justify-content: space-between;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.actions {
		display: grid;
		gap: 10px;
	}
	.actions .btn {
		width: 100%;
	}
	@media (min-width: 600px) {
		.actions {
			display: flex;
			flex-wrap: wrap;
		}
		.actions .btn {
			width: auto;
		}
	}
	summary {
		cursor: pointer;
		min-height: var(--touch);
		display: flex;
		align-items: center;
		color: var(--text-muted);
	}
	.danger p {
		margin: 0;
	}
	@media (min-width: 1024px) {
		.cols {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 48px;
			align-items: start;
		}
		.cols section {
			max-width: none;
		}
		.col > section:first-child {
			margin-top: 0;
		}
	}
</style>
