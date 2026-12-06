<script lang="ts">
	import type { Snippet } from 'svelte';
	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<main class="auth">
	<img src="/logo-vertical.webp" alt="Nutrilift" width="140" height="113" />
	<h1>{title}</h1>
	{@render children()}
</main>

<style>
	.auth {
		display: grid;
		gap: var(--space);
		width: min(100% - 2rem, 420px);
		margin: 0 auto;
		padding: calc(var(--space) * 2) 0 calc(var(--space) * 3);
	}
	img {
		justify-self: center;
		height: auto;
		margin: var(--space) 0 calc(var(--space) * 1.5);
	}
</style>
