<script lang="ts">
	import { fmtDec } from '#lib/utils/format.ts';

	let { points }: { points: { date: string; weight_kg: number }[] } = $props();

	const W = 600;
	const H = 180;
	const PAD = { l: 8, r: 70, t: 16, b: 28 };
	const t = (d: string) => Date.parse(d + 'T00:00:00Z');
	const geo = $derived.by(() => {
		const xs = points.map((p) => t(p.date));
		const ws = points.map((p) => p.weight_kg);
		const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
		const [y0, y1] = [Math.min(...ws) - 1, Math.max(...ws) + 1];
		const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0 || 1)) * (W - PAD.l - PAD.r);
		const y = (v: number) => PAD.t + (1 - (v - y0) / (y1 - y0)) * (H - PAD.t - PAD.b);
		const pts = points.map((p) => ({ ...p, cx: x(t(p.date)), cy: y(p.weight_kg) }));
		return { pts, line: pts.map((p) => `${p.cx},${p.cy}`).join(' ') };
	});
	const last = $derived(geo.pts.at(-1));
	const br = (d: string) => d.split('-').reverse().slice(0, 2).join('/');
</script>

{#if points.length >= 2 && last}
	<svg viewBox="0 0 {W} {H}" role="img" aria-label="Peso de {br(points[0].date)} a {br(last.date)}">
		<line class="base" x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} />
		<polyline points={geo.line} />
		{#each geo.pts as p (p.date)}
			<circle class="hit" cx={p.cx} cy={p.cy} r="10">
				<title>{br(p.date)}: {fmtDec(p.weight_kg)} kg</title>
			</circle>
		{/each}
		<circle class="end" cx={last.cx} cy={last.cy} r="5" />
		<text class="val" x={last.cx + 12} y={last.cy + 5}>{fmtDec(last.weight_kg)} kg</text>
		<text class="axis" x={PAD.l} y={H - 6}>{br(points[0].date)}</text>
		<text class="axis" x={W - PAD.r} y={H - 6} text-anchor="end">{br(last.date)}</text>
	</svg>
{:else}
	<p class="label">Registre seu peso em dias diferentes para ver a evolução.</p>
	<button type="button" class="btn" popovertarget="weight">Registrar peso de hoje</button>
{/if}

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 640px;
		height: auto;
		overflow: visible;
	}
	.base {
		stroke: var(--line);
		stroke-width: 1;
	}
	polyline {
		fill: none;
		stroke: var(--primary);
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.hit {
		fill: transparent;
	}
	.end {
		fill: var(--primary);
		stroke: var(--bg);
		stroke-width: 2;
	}
	.val {
		fill: var(--text);
		font-weight: 700;
		font-size: 18px;
	}
	.axis {
		fill: var(--text-muted);
		font-size: 15px;
	}
</style>
