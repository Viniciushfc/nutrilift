<script lang="ts">
	import FoodSearch from '#lib/components/features/FoodSearch.svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { MEAL_LABELS, isMealType } from '#lib/meals.ts';
	import { WEEKDAYS } from '#lib/utils/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const meal = $derived(page.url.searchParams.get('refeicao') ?? '');
	const date = $derived(page.url.searchParams.get('data') ?? '');
	const diet = $derived(Number(page.url.searchParams.get('dieta')) || 0);
	const context = $derived(
		isMealType(meal)
			? `?refeicao=${meal}${diet ? `&dieta=${diet}` : date ? `&data=${date}` : ''}`
			: ''
	);
	const linkFor = (code: string) => resolve('/(app)/alimentos/[code]', { code }) + context;
</script>

<svelte:head><title>Alimentos · Nutrilift</title></svelte:head>

<h1>
	{isMealType(meal)
		? `${diet ? 'Dieta' : 'Adicionar'}: ${MEAL_LABELS[meal].toLowerCase()}${diet ? ` de ${WEEKDAYS[diet - 1]?.toLowerCase() ?? ''}` : ''}`
		: 'Alimentos'}
</h1>
<div class="wrap">
	<FoodSearch initialQuery={data.q} initialResults={data.results} {linkFor} />
</div>

<style>
	.wrap {
		max-width: 640px;
	}
</style>
