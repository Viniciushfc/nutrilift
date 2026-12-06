<script lang="ts">
	import { fmtInt } from '#lib/utils/format.ts';

	type Result = { code: string; name: string; food_group: string; kcal: number | null };
	let {
		initialQuery = '',
		initialResults = [],
		linkFor
	}: {
		initialQuery?: string;
		initialResults?: Result[];
		linkFor: (code: string) => string;
	} = $props();

	let query = $derived(initialQuery);
	let results = $derived(initialResults);
	let timer: ReturnType<typeof setTimeout>;
	let controller: AbortController | undefined;

	async function search(q: string) {
		controller?.abort();
		controller = new AbortController();
		try {
			const res = await fetch(`/api/foods?q=${encodeURIComponent(q)}`, {
				signal: controller.signal
			});
			if (res.ok) results = (await res.json()) as Result[];
		} catch {
			return;
		}
	}

	function onInput() {
		clearTimeout(timer);
		if (query.trim().length < 2) {
			results = [];
			return;
		}
		timer = setTimeout(() => void search(query), 250);
	}
</script>

<form method="GET" role="search" class="search">
	<label class="sr-only" for="food-q">Buscar alimento</label>
	<input
		id="food-q"
		name="q"
		type="search"
		placeholder="Buscar alimento: arroz, frango, banana…"
		autocomplete="off"
		bind:value={query}
		oninput={onInput}
	/>
</form>

{#if results.length}
	<p class="label note">Calorias por 100 g</p>
	<ul class="results">
		{#each results as f (f.code)}
			<li>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={linkFor(f.code)}>
					<span class="name">{f.name}</span>
					<span class="num kcal">{f.kcal == null ? '—' : `${fmtInt(f.kcal)} kcal`}</span>
					<span class="label">{f.food_group}</span>
				</a>
			</li>
		{/each}
	</ul>
{:else if query.trim().length >= 2}
	<p class="label">
		Nenhum alimento encontrado para “{query}”. Tente outra palavra, como “frango”.
	</p>
{/if}

<style>
	.search input {
		width: 100%;
	}
	.note {
		margin: var(--space) 0 0;
		text-align: right;
	}
	.results {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	a {
		display: grid;
		grid-template-columns: 1fr auto;
		column-gap: var(--space);
		padding: 12px 4px;
		text-decoration: none;
		min-height: var(--touch);
	}
	a:hover .name {
		text-decoration: underline;
	}
	.name {
		font-weight: 500;
	}
	.kcal {
		font-weight: 700;
	}
	.label {
		grid-column: 1 / -1;
	}
</style>
