import { fmtDec } from './format.ts';

export type WeightLog = { date: string; weight_kg: number };

export function weightStatus(weights: WeightLog[], today: string) {
	const current = weights[0]?.date === today ? weights[0] : undefined;
	const previous = current ? weights[1] : weights[0];
	const delta =
		current && previous ? Math.round((current.weight_kg - previous.weight_kg) * 10) / 10 : null;
	return { current, previous, delta };
}

export const signedKg = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmtDec(Math.abs(n));

export const dayMonth = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
