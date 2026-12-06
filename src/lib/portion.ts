import { fmtDec } from '#lib/utils/format.ts';

export type FoodUnit = { unit: string; plural: string; grams: number };

export const MAX_GRAMS = 5000;

export function toGrams(qty: string, unit: string, units: FoodUnit[]) {
	const n = Number(qty.replace(',', '.'));
	const u = unit ? units.find((x) => x.unit === unit) : undefined;
	if (unit && !u) return null;
	const grams = u ? n * u.grams : n;
	if (!(n > 0 && grams >= 1 && grams <= MAX_GRAMS)) return null;
	return { grams, unit: u ? u.unit : null, qty: u ? n : null };
}

export function fmtPortion(qty: number, unit: FoodUnit) {
	const n = qty === 0.5 ? '½' : fmtDec(qty);
	return `${n} ${qty <= 1 ? unit.unit : unit.plural}`;
}
