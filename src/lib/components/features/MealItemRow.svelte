<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import PortionEquation from './PortionEquation.svelte';
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { fmtPortion, type FoodUnit } from '#lib/portion.ts';

	type Item = {
		id: number;
		name: string;
		grams: number;
		unit: string | null;
		qty: number | null;
		kcal: number | null;
		protein_g: number | null;
		carbs_g: number | null;
		fat_g: number | null;
	};
	let {
		item,
		units,
		lead,
		removeLabel = 'Remover',
		query = '?'
	}: {
		item: Item;
		units: FoodUnit[];
		lead?: Snippet;
		removeLabel?: string;
		query?: string;
	} = $props();

	let open = $state(false);
	const saved = $derived(units.find((u) => u.unit === item.unit));
	let unit = $derived(saved && item.qty ? saved.unit : '');
	let qty = $derived(String(saved && item.qty ? item.qty : item.grams).replace('.', ','));
	const kcalPer100 = $derived(item.kcal == null ? null : (item.kcal / item.grams) * 100);
	const macro = (v: number | null) => (v == null ? '—' : fmtDec(v));
</script>

<li class:has-lead={lead}>
	{@render lead?.()}
	<details bind:open>
		<summary>
			<span class="name">{item.name}</span>
			<span class="kcal num">{item.kcal == null ? '—' : fmtInt(item.kcal)}</span>
			<span class="meta label num">
				{saved && item.qty ? `${fmtPortion(item.qty, saved)} · ` : ''}{fmtDec(item.grams)} g · P {macro(
					item.protein_g
				)} · C {macro(item.carbs_g)} · G {macro(item.fat_g)}
			</span>
		</summary>

		<form
			method="POST"
			action="{query}/portion"
			class="editor"
			use:enhance={() =>
				async ({ result, update }) => {
					await update();
					if (result.type === 'success') open = false;
				}}
		>
			<input type="hidden" name="item" value={item.id} />
			<PortionEquation id="qty-{item.id}" bind:qty bind:unit {units} {kcalPer100} />
			<div class="actions">
				<button class="btn btn-primary">Salvar porção</button>
				<button class="btn btn-danger" formaction="{query}/remove" formnovalidate>
					{removeLabel}
				</button>
			</div>
		</form>
	</details>
</li>

<style>
	li + :global(li) {
		border-top: 1px solid var(--line);
	}
	.has-lead {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		column-gap: 4px;
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: var(--space);
		row-gap: 2px;
		padding: 12px 0;
		cursor: pointer;
		list-style: none;
		min-height: var(--touch);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
		border-radius: 6px;
	}
	.name {
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	summary:hover .name {
		text-decoration: underline;
	}
	.kcal {
		font-weight: 700;
		text-align: right;
	}
	.meta {
		grid-column: 1 / -1;
	}
	details[open] summary .meta {
		display: none;
	}
	.editor {
		display: grid;
		gap: var(--space);
		padding: 4px 0 var(--space);
	}
	.actions {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
</style>
