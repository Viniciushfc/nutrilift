<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import { navItems, isActive } from '#lib/utils/nav.ts';
</script>

<nav class="bottom-nav" aria-label="Navegação principal">
	{#each navItems as item (item.route)}
		{@const href = resolve(item.route)}
		{@const active = isActive(item.route, page.route.id)}
		<a {href} class:active aria-current={active ? 'page' : undefined}>
			<Icon path={item.icon} />
			<span>{item.label}</span>
		</a>
	{/each}
</nav>

<style>
	.bottom-nav {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 10;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		height: calc(var(--nav-height) + env(safe-area-inset-bottom));
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--surface);
		border-top: 1px solid var(--surface-2);
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: var(--touch);
		color: var(--text-muted);
		text-decoration: none;
		font-size: 0.75rem;
		font-weight: 600;
	}
	a.active {
		color: var(--text);
		font-weight: 700;
	}
	a.active :global(svg) {
		color: var(--primary);
	}
</style>
