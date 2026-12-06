<script lang="ts">
	import { fmtDec, fmtInt } from '#lib/utils/format.ts';
	import { MAX_GRAMS, toGrams, type FoodUnit } from '#lib/portion.ts';

	let {
		qty = $bindable(),
		unit = $bindable(),
		units,
		kcalPer100,
		id
	}: {
		qty: string;
		unit: string;
		units: FoodUnit[];
		kcalPer100: number | null;
		id: string;
	} = $props();

	const current = $derived(units.find((u) => u.unit === unit));
	const portion = $derived(toGrams(qty, unit, units));
	const n = $derived(Number(qty.replace(',', '.')));
	const kcal = $derived(kcalPer100 == null || !portion ? null : (kcalPer100 * portion.grams) / 100);
	const word = $derived(current ? (n > 0 && n <= 1 ? current.unit : current.plural) : 'g');
	const presets = $derived(current ? [0.5, 1, 2, 3, 4, 5] : [50, 100, 150, 200, 250]);

	function step(dir: 1 | -1) {
		const base = n > 0 ? n : current ? 1 : 100;
		let next: number;
		if (current) next = dir > 0 ? Math.floor(base) + 1 : base > 1 ? Math.ceil(base) - 1 : 0.5;
		else next = dir > 0 ? Math.floor(base / 10) * 10 + 10 : Math.ceil(base / 10) * 10 - 10;
		qty = String(Math.max(current ? 0.5 : 1, next)).replace('.', ',');
	}

	function pick(next: string) {
		const grams = portion?.grams;
		unit = next;
		qty = next ? '1' : String(Math.round(grams ?? 100));
	}

	const atMin = $derived(current ? n <= 0.5 : n <= 1);
	const atMax = $derived(!!portion && portion.grams + (current?.grams ?? 10) > MAX_GRAMS);
</script>

<div class="portion">
	{#if units.length}
		<fieldset class="units">
			<legend class="sr-only">Medida</legend>
			{#each units as u (u.unit)}
				<label>
					<input
						type="radio"
						name="unit"
						value={u.unit}
						checked={unit === u.unit}
						onchange={() => pick(u.unit)}
					/>
					<span>{u.unit} <small class="num">{fmtDec(u.grams)} g</small></span>
				</label>
			{/each}
			<label>
				<input type="radio" name="unit" value="" checked={unit === ''} onchange={() => pick('')} />
				<span>gramas</span>
			</label>
		</fieldset>
	{/if}

	<div class="eq">
		<button
			type="button"
			class="stepper"
			aria-label="Diminuir"
			disabled={atMin}
			onclick={() => step(-1)}
		>
			−
		</button>
		<label class="amount" for={id}>
			<span class="sr-only">Quantidade</span>
			<input
				{id}
				name="qty"
				inputmode="decimal"
				autocomplete="off"
				required
				aria-invalid={!portion}
				aria-describedby="{id}-unit"
				bind:value={qty}
			/>
		</label>
		<button
			type="button"
			class="stepper"
			aria-label="Aumentar"
			disabled={atMax}
			onclick={() => step(1)}
		>
			+
		</button>
		<span class="word" id="{id}-unit">{word}</span>
		<span class="result">
			<span class="equals" aria-hidden="true">=</span>
			<output for={id} aria-live="polite">
				<span class="kcal num">{kcal == null ? '—' : fmtInt(kcal)}</span>
				<span class="unit">kcal</span>
				{#if current && portion}<span class="grams num">({fmtDec(portion.grams)} g)</span>{/if}
			</output>
		</span>
	</div>

	{#if !portion}
		<p class="error">Quantidade entre 1 e {fmtInt(MAX_GRAMS)} g no total.</p>
	{/if}

	<div class="presets" role="group" aria-label="Quantidades rápidas">
		{#each presets as p (p)}
			<button
				type="button"
				aria-pressed={n === p}
				aria-label={current
					? `${p === 0.5 ? 'meia' : p} ${p <= 1 ? current.unit : current.plural}`
					: undefined}
				onclick={() => (qty = String(p).replace('.', ','))}
			>
				{p === 0.5 ? '½' : p}{current ? '' : ' g'}
			</button>
		{/each}
	</div>
</div>

<style>
	.portion {
		display: grid;
		gap: 12px;
	}
	.units {
		border: 0;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.units label {
		position: relative;
	}
	.units input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.units span {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
		min-height: 40px;
		padding: 9px 14px;
		border-radius: 10px;
		background: var(--surface);
		color: var(--text-muted);
		font-weight: 500;
	}
	.units small {
		font-size: var(--fs-label);
	}
	.units input:checked + span {
		background: var(--text);
		color: var(--bg);
		font-weight: 700;
	}
	.units input:focus-visible + span {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	.eq {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 8px;
		row-gap: 4px;
	}
	.stepper {
		width: var(--touch);
		height: var(--touch);
		flex: none;
		border-radius: 50%;
		border: 1px solid var(--line);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-size: 1.5rem;
		line-height: 1;
		cursor: pointer;
	}
	.stepper:hover:not(:disabled) {
		background: var(--surface-2);
	}
	.stepper:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.stepper:focus-visible,
	.presets button:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	.amount input {
		width: 4ch;
		min-height: 0;
		padding: 0 0 2px;
		border: 0;
		border-bottom: 2px solid var(--line);
		border-radius: 0;
		background: none;
		text-align: center;
		font-size: 2.5rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.amount input:focus-visible {
		outline: none;
		border-bottom-color: var(--primary);
	}
	.amount input[aria-invalid='true'] {
		border-bottom-color: #ff8a80;
	}
	.word,
	.unit {
		font-size: var(--fs-title);
		color: var(--text-muted);
	}
	.word {
		margin-left: 2px;
	}
	.result {
		display: inline-flex;
		align-items: baseline;
		gap: 10px;
		margin-left: 6px;
	}
	.equals {
		font-size: 2rem;
		font-weight: 300;
		color: var(--text-muted);
	}
	output {
		display: inline-flex;
		align-items: baseline;
		flex-wrap: wrap;
		column-gap: 4px;
	}
	.kcal {
		font-size: 2.5rem;
		font-weight: 800;
		font-stretch: 125%;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.grams {
		margin-left: 4px;
		color: var(--text-muted);
	}
	.error {
		margin: 0;
	}
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.presets button {
		flex: 1 1 0;
		min-width: 40px;
		max-width: 72px;
		min-height: 40px;
		padding: 0 6px;
		border-radius: 999px;
		border: 1px solid var(--line);
		background: none;
		color: var(--text-muted);
		font: inherit;
		font-size: var(--fs-label);
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.presets button:hover {
		color: var(--text);
	}
	.presets button[aria-pressed='true'] {
		color: var(--text);
		border-color: var(--text);
	}
</style>
