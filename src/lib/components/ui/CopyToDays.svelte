<script lang="ts">
	import { enhance } from '$app/forms';
	import { WEEKDAYS } from '#lib/utils/dates.ts';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import { closeOnSuccess } from '#lib/utils/sheet.ts';

	let {
		what,
		current,
		action,
		copied,
		error
	}: {
		what: string;
		current: number;
		action: string;
		copied?: number;
		error?: string;
	} = $props();
	const day = $derived(WEEKDAYS[current - 1].toLowerCase());
	const done = $derived(what.split(' ').slice(1).join(' '));
</script>

<div class="copy">
	<button class="btn btn-block" popovertarget="copy-days">Copiar para outros dias</button>
	{#if copied != null}
		<p role="status" class="label">
			{done.charAt(0).toUpperCase() + done.slice(1)}
			{what.startsWith('a ') ? 'copiada' : 'copiado'} para {copied}
			{copied === 1 ? 'dia' : 'dias'}.
		</p>
	{/if}
</div>

<Sheet id="copy-days" title="Copiar {what} de {day}">
	<form method="POST" {action} use:enhance={closeOnSuccess} class="stack">
		<fieldset>
			<legend class="label">Substitui {what} dos dias marcados.</legend>
			<div class="targets">
				{#each WEEKDAYS as label, i (label)}
					{#if i + 1 !== current}
						<label><input type="checkbox" name="to" value={i + 1} /> {label}</label>
					{/if}
				{/each}
			</div>
		</fieldset>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<button class="btn btn-primary">Copiar</button>
	</form>
</Sheet>

<style>
	.copy {
		margin-top: calc(var(--space) * 2);
	}
	.copy p {
		margin: 8px 0 0;
	}
	@media (min-width: 1024px) {
		.copy .btn {
			width: auto;
		}
	}
	fieldset {
		border: 0;
		padding: 0;
		margin: 0;
	}
	legend {
		padding: 0;
		margin-bottom: 8px;
	}
	.targets {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 4px 12px;
	}
	.targets label {
		grid-template-columns: auto 1fr;
		align-items: center;
		min-height: var(--touch);
		font-weight: 400;
	}
</style>
