<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { listenForInstall } from '#lib/state/install.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	onMount(listenForInstall);
</script>

{@render children()}
