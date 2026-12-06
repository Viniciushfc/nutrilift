<script lang="ts">
	import AuthShell from '#lib/components/ui/AuthShell.svelte';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Entrar · Nutrilift</title></svelte:head>

<AuthShell title="Entrar">
	<form method="POST" class="stack">
		<label>
			E-mail
			<input name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
		</label>
		<label>
			Senha
			<input name="password" type="password" autocomplete="current-password" required />
		</label>
		{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
		<button class="btn btn-primary">Entrar</button>
	</form>
	<p class="label">Ainda não tem conta? <a href={resolve('/cadastro')}>Criar conta</a></p>
</AuthShell>
