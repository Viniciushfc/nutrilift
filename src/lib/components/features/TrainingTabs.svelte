<script lang="ts">
	import { resolve } from '$app/paths';
	import SectionTabs from '#lib/components/ui/SectionTabs.svelte';

	let { current, weekday }: { current: 'dia' | 'rotina'; weekday: number } = $props();
</script>

<SectionTabs
	label="Treino"
	tabs={[
		{ label: 'Treino do dia', href: resolve('/(app)/treinos'), current: current === 'dia' },
		{
			label: 'Rotina',
			href: `${resolve('/(app)/treinos/rotina')}?dia=${weekday}`,
			current: current === 'rotina'
		}
	]}
/>
