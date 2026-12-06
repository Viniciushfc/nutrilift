<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import type { Snippet } from 'svelte';
	import { navItems, coachItem, dietItem, isActive } from '#lib/utils/nav.ts';

	let { children }: { children?: Snippet } = $props();

	const items = [navItems[0], navItems[1], dietItem, ...navItems.slice(2), coachItem];
</script>

<aside class="sidebar">
	<a href={resolve('/(app)')} class="brand">
		<img src="/logo-horizontal.webp" alt="Nutrilift" width="176" height="51" />
	</a>
	<nav aria-label="Navegação principal">
		{#each items as item (item.route)}
			{@const href = resolve(item.route)}
			{@const active = isActive(item.route, page.route.id, true)}
			<a {href} class:active aria-current={active ? 'page' : undefined}>
				<Icon path={item.icon} />
				<span>{item.label}</span>
			</a>
		{/each}
	</nav>
	{#if children}<div class="foot">{@render children()}</div>{/if}
</aside>

<style>
	.sidebar {
		position: sticky;
		top: 0;
		height: 100dvh;
		width: var(--sidebar-width);
		padding: var(--space);
		background: var(--surface);
		border-right: 1px solid var(--surface-2);
		display: flex;
		flex-direction: column;
	}
	.foot {
		margin-top: auto;
	}
	.brand {
		display: block;
		margin: 8px 0 calc(var(--space) * 2);
	}
	.brand img {
		display: block;
		width: 100%;
		max-width: 176px;
		height: auto;
	}
	nav {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-top: calc(var(--space) / 2);
	}
	nav a {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: var(--touch);
		padding: 0 12px;
		border-radius: 12px;
		color: var(--text-muted);
		text-decoration: none;
		font-weight: 500;
	}
	nav a:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	nav a.active {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 700;
	}
	nav a.active :global(svg) {
		color: var(--primary);
	}
	nav a.active::before {
		content: '';
		position: absolute;
		left: 0;
		top: 10px;
		bottom: 10px;
		width: 3px;
		border-radius: 2px;
		background: var(--primary);
	}
</style>
