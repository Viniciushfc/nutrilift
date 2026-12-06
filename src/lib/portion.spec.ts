import { describe, expect, it } from 'vitest';
import { fmtPortion, toGrams } from './portion.ts';

const egg = [{ unit: 'unidade', plural: 'unidades', grams: 45 }];

describe('toGrams', () => {
	it('converte medida caseira em gramas', () => {
		expect(toGrams('5', 'unidade', egg)).toEqual({ grams: 225, unit: 'unidade', qty: 5 });
		expect(toGrams('1,5', 'unidade', egg)?.grams).toBe(67.5);
	});
	it('sem medida, a quantidade já é em gramas', () => {
		expect(toGrams('150', '', egg)).toEqual({ grams: 150, unit: null, qty: null });
	});
	it('recusa medida de outro alimento, zero e acima do limite', () => {
		expect(toGrams('1', 'fatia', egg)).toBeNull();
		expect(toGrams('0', 'unidade', egg)).toBeNull();
		expect(toGrams('abc', '', egg)).toBeNull();
		expect(toGrams('112', 'unidade', egg)).toBeNull();
		expect(toGrams('5001', '', egg)).toBeNull();
	});
});

it('fmtPortion usa singular até 1', () => {
	expect(fmtPortion(5, egg[0])).toBe('5 unidades');
	expect(fmtPortion(1, egg[0])).toBe('1 unidade');
	expect(fmtPortion(0.5, egg[0])).toBe('½ unidade');
});
