import { describe, expect, it } from 'vitest';
import { mapNutrients } from './usda-import.ts';

const n = (number: string, amount: number) => ({ nutrient: { number }, amount });

describe('mapNutrients (USDA → foods)', () => {
	it('mapeia números do USDA para colunas e micros', () => {
		const r = mapNutrients([n('208', 100), n('203', 10), n('606', 2), n('307', 50), n('301', 120)]);
		expect(r).toMatchObject({
			kcal: 100,
			protein_g: 10,
			sat_fat_g: 2,
			sodium_mg: 50,
			carbs_g: null
		});
		expect(r.micros).toEqual({ calcio_mg: 120 });
	});
	it('kcal cai para Atwater (958, depois 957) quando falta o 208', () => {
		expect(mapNutrients([n('957', 90), n('958', 95)]).kcal).toBe(95);
		expect(mapNutrients([n('957', 90)]).kcal).toBe(90);
		expect(mapNutrients([]).kcal).toBeNull();
	});
});
