<script lang="ts">
	let {
		label,
		tabs
	}: { label: string; tabs: { label: string; href: string; current: boolean }[] } = $props();
</script>

<nav class="tabs" aria-label={label}>
	{#each tabs as t (t.href)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={t.href} aria-current={t.current ? 'page' : undefined}>{t.label}</a>
	{/each}
</nav>

<style>
	.tabs {
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: 4px;
		padding: 4px;
		margin-bottom: var(--space);
		border-radius: 14px;
		background: var(--surface);
	}
	a {
		display: grid;
		place-items: center;
		min-height: 40px;
		padding: 0 8px;
		border-radius: 10px;
		color: var(--text-muted);
		font-weight: 600;
		text-align: center;
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}
	a[aria-current='page'] {
		background: var(--text);
		color: var(--bg);
	}
	@media (hover: hover) {
		a:not([aria-current]):hover {
			color: var(--text);
		}
	}
</style>
