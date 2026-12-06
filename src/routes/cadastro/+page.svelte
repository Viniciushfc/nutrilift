<script lang="ts">
	import AuthShell from '#lib/components/ui/AuthShell.svelte';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const errors = $derived(form?.errors);
</script>

<svelte:head><title>Criar conta · Nutrilift</title></svelte:head>

<AuthShell title="Criar conta">
	<form method="POST" class="stack">
		<label>
			E-mail
			<input name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
			{#if errors?.email}<span class="error">{errors.email}</span>{/if}
		</label>
		<label>
			Senha
			<input name="password" type="password" autocomplete="new-password" minlength="8" required />
			<span class="label">Pelo menos 8 caracteres.</span>
			{#if errors?.password}<span class="error">{errors.password}</span>{/if}
		</label>
		<label class="consent">
			<input name="consent" type="checkbox" required />
			<span>
				Autorizo o Nutrilift a guardar meus dados de saúde (peso, alimentação e treinos) para
				calcular minhas metas. Posso exportar ou apagar tudo no Perfil.
			</span>
		</label>
		{#if errors?.consent}<p class="error">{errors.consent}</p>{/if}
		<button class="btn btn-primary">Criar conta</button>
	</form>
	<p class="label">Já tem conta? <a href={resolve('/login')}>Entrar</a></p>
</AuthShell>

<style>
	.consent {
		grid-template-columns: auto 1fr;
		align-items: start;
		font-weight: 400;
		color: var(--text-muted);
	}
</style>
