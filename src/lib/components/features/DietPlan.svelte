<script lang="ts">
	import type { MealView } from '#lib/server/coachTools.ts';
	import { MEAL_LABELS } from '#lib/meals.ts';
	import { fmtInt } from '#lib/utils/format.ts';

	let { view }: { view: MealView[] } = $props();

	const groups = $derived(
		[...new Set(view.map((m) => m.days))].map((days) => {
			const meals = view.filter((m) => m.days === days);
			const t = (k: 'kcal' | 'p' | 'c' | 'f') => meals.reduce((s, m) => s + m[k], 0);
			return { days, meals, kcal: t('kcal'), p: t('p'), c: t('c'), f: t('f') };
		})
	);
	const split = (name: string) => {
		const i = name.indexOf(',');
		return i < 0 ? [name, ''] : [name.slice(0, i), name.slice(i + 1).trim()];
	};
</script>

{#each groups as g (g.days)}
	<section class="group">
		<p class="day">
			<strong>{g.days}</strong>
			<span class="num">
				{fmtInt(g.kcal)} kcal
				<span class="muted">
					· P {fmtInt(g.p)} g · C {fmtInt(g.c)} g · G
					{fmtInt(g.f)} g
				</span>
			</span>
		</p>
		{#each g.meals as m (m.meal)}
			<div class="meal">
				<div class="head">
					<h4>{MEAL_LABELS[m.meal]}</h4>
					<span class="num">
						{fmtInt(m.kcal)} <span class="muted">/ {fmtInt(m.slice)} kcal</span>
					</span>
				</div>
				<meter
					min="0"
					max={m.slice}
					value={Math.min(m.kcal, m.slice)}
					aria-label="{MEAL_LABELS[m.meal]}: {fmtInt(m.kcal)} de {fmtInt(m.slice)} kcal da fatia"
				></meter>
				<table>
					<caption class="sr-only">Alimentos do {MEAL_LABELS[m.meal].toLowerCase()}</caption>
					<thead class="sr-only">
						<tr><th>Alimento</th><th>Quantidade</th><th>Calorias</th></tr>
					</thead>
					<colgroup><col /><col class="w-g" /><col class="w-kcal" /></colgroup>
					<tbody>
						{#each m.items as it, i (i)}
							{@const [main, detail] = split(it.name)}
							<tr>
								<td>
									{main}{#if detail}<span class="muted">, {detail}</span>{/if}
								</td>
								<td class="num">{fmtInt(it.grams)} g</td>
								<td class="num">{fmtInt(it.kcal)} kcal</td>
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="macros">P {fmtInt(m.p)} g · C {fmtInt(m.c)} g · G {fmtInt(m.f)} g</p>
				{#each m.notes as n, i (i)}<p class="note">{n}</p>{/each}
			</div>
		{/each}
	</section>
{/each}

<style>
	.group {
		display: grid;
		gap: 10px;
	}
	.group + .group {
		margin-top: 8px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.day {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 12px;
		font-size: var(--fs-label);
	}
	.day strong {
		font-size: 0.9375rem;
	}
	.meal {
		display: grid;
		gap: 6px;
		padding: 12px 14px;
		border-radius: 12px;
		background: var(--surface-2);
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
	}
	h4 {
		margin: 0;
		font-size: 1rem;
	}
	.num {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		font-weight: 700;
	}
	.muted {
		color: var(--text-muted);
		font-weight: 400;
	}
	meter {
		width: 100%;
		height: 4px;
		appearance: none;
		border: 0;
		border-radius: 2px;
		background: var(--line);
	}
	meter::-webkit-meter-bar {
		background: var(--line);
		border: 0;
		border-radius: 2px;
		height: 4px;
	}
	meter::-webkit-meter-optimum-value {
		background: var(--primary);
		border-radius: 2px;
	}
	meter::-moz-meter-bar {
		background: var(--primary);
		border-radius: 2px;
	}
	table {
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
		font-size: 0.9375rem;
	}
	td {
		padding: 5px 0;
		vertical-align: top;
		border-top: 1px solid var(--line);
	}
	tr:first-child td {
		border-top: 0;
	}
	.w-g {
		width: 4.5rem;
	}
	.w-kcal {
		width: 5.5rem;
	}
	td.num {
		padding-left: 12px;
		text-align: right;
		font-weight: 500;
	}
	.macros,
	.note {
		margin: 0;
		font-size: var(--fs-label);
		color: var(--text-muted);
	}
</style>
