<script lang="ts">
	import CoachChat from '#lib/components/features/CoachChat.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Coach IA · Nutrilift</title></svelte:head>

<div class="coach">
	<h1>Coach IA</h1>
	<p class="disclaimer">Sugestões geradas por IA. Não substituem nutricionista ou médico.</p>
	<CoachChat coach={data.coach} screen="coach" {form} />
</div>

<style>
	.coach {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.disclaimer {
		color: var(--text-muted);
		font-size: var(--fs-label);
		margin-top: 0;
	}
</style>
