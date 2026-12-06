<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fmtDec } from '#lib/utils/format.ts';
	import { dayMonth, signedKg, weightStatus, type WeightLog } from '#lib/utils/weight.ts';

	let { weights, today }: { weights: WeightLog[]; today: string } = $props();

	const s = $derived(weightStatus(weights, today));
	let status = $state('');
	let error = $state('');
</script>

<div class="checkin">
	{#if s.current}
		<p class="now">
			<span class="big">{fmtDec(s.current.weight_kg)}</span> kg
			{#if s.delta != null && s.previous}
				<span class="label">{signedKg(s.delta)} kg desde {dayMonth(s.previous.date)}</span>
			{/if}
		</p>
	{:else if s.previous}
		<p class="label">
			Último registro: {fmtDec(s.previous.weight_kg)} kg em {dayMonth(s.previous.date)}.
		</p>
	{:else}
		<p class="label">Registre seu peso para acompanhar a evolução no Progresso.</p>
	{/if}

	<form
		method="POST"
		action="/perfil?/weight"
		use:enhance={() =>
			async ({ result, formElement }) => {
				status = error = '';
				if (result.type === 'success') {
					status = 'Peso registrado.';
					formElement.reset();
					await invalidateAll();
				} else if (result.type === 'failure')
					error =
						typeof result.data?.weightError === 'string'
							? result.data.weightError
							: 'Não deu para registrar.';
				else await applyAction(result);
			}}
	>
		<label for="weight-checkin">Peso (kg)</label>
		<input
			id="weight-checkin"
			name="weight_kg"
			inputmode="decimal"
			required
			placeholder={s.current
				? fmtDec(s.current.weight_kg)
				: s.previous
					? fmtDec(s.previous.weight_kg)
					: ''}
		/>
		<button class="btn btn-primary">{s.current ? 'Atualizar peso' : 'Registrar peso'}</button>
	</form>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	{#if status}<p class="label" role="status">{status}</p>{/if}

	<a class="btn btn-block" href={resolve('/(app)/progresso')}>Ver evolução</a>
</div>

<style>
	.checkin {
		display: grid;
		gap: 12px;
	}
	p {
		margin: 0;
	}
	.now {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 8px;
	}
	.big {
		font-size: 2.75rem;
		line-height: 1;
		font-weight: 800;
		font-stretch: 125%;
		font-variant-numeric: tabular-nums;
	}
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 8px;
		align-items: end;
	}
	label {
		grid-column: 1 / -1;
	}
	input {
		width: 100%;
	}
</style>
