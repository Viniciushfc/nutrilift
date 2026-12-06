import { describe, expect, it } from 'vitest';
import { db } from '../db.ts';
import { createUser } from './users.ts';
import { searchFoods, getFood } from './foods.ts';
import { addMealItem, dayItems, deleteItem, itemFood, updateItemPortion } from './meals.ts';
import { foodUnits } from './foods.ts';
import {
	addDietItem,
	checkDietItem,
	copyDiet,
	deleteDietItem,
	dietFor,
	uncheckDietItem
} from './diet.ts';
import { dailyTotals, microTotals } from './stats.ts';

const g = (grams: number) => ({ grams, unit: null, qty: null });

describe('alimentos, refeições e estatísticas (banco em memória)', () => {
	it('roda num banco em memória, nunca no banco de desenvolvimento', () => {
		expect(db.location()).toBeNull();
	});

	it('carga da TACO está aplicada e a busca ignora acento', () => {
		expect(db.prepare("SELECT count(*) AS n FROM foods WHERE code LIKE 'TACO-%'").get()).toEqual({
			n: 597
		});
		expect(searchFoods('feijao carioca').some((f) => f.name.startsWith('Feijão, carioca'))).toBe(
			true
		);
		expect(searchFoods('a')).toEqual([]);
		expect(searchFoods('100%')).toEqual([]);
		expect(getFood('TACO-1')?.kcal).toBe(124);
	});

	it('150 g de arroz integral cozido = 1,5 × valor da tabela (critério da F2)', () => {
		const a = createUser('stats@teste.com', 'x')!;
		const b = createUser('outro@teste.com', 'x')!;
		addMealItem(a, '2026-12-04', 'lunch', 'TACO-1', g(150));
		addMealItem(a, '2026-12-04', 'lunch', 'TACO-7', g(40));
		addMealItem(a, '2026-12-05', 'dinner', 'TACO-1', g(100));

		const day = dailyTotals(a, '2026-12-04', '2026-12-04')[0];
		expect(day.kcal).toBeCloseTo(1.5 * 124 + 0.4 * 394, 5);
		expect(day.protein_g).toBeCloseTo(1.5 * 2.6 + 0.4 * 13.9, 5);
		expect(dailyTotals(a, '2026-12-01', '2026-12-31').map((d) => d.date)).toEqual([
			'2026-12-04',
			'2026-12-05'
		]);
		expect(microTotals(a, '2026-12-04', '2026-12-04').calcio_mg).toBeCloseTo(1.5 * 5 + 0.4 * 48, 5);

		const item = dayItems(a, '2026-12-04')[0];
		expect(itemFood(b, item.id)).toBeUndefined();
		expect(updateItemPortion(b, item.id, g(999))).toBe(0);
		expect(deleteItem(b, item.id)).toBe(0);
		expect(itemFood(a, item.id)).toBe('TACO-1');
		expect(updateItemPortion(a, item.id, g(200))).toBe(1);
		expect(dayItems(a, '2026-12-04')[0].kcal).toBeCloseTo(2 * 124, 5);
		expect(deleteItem(a, item.id)).toBe(1);
	});

	it('5 ovos: medida caseira do IBGE vira gramas e fica lembrada no item', () => {
		const a = createUser('ovos@teste.com', 'x')!;
		const [egg] = foodUnits(['TACO-489'])['TACO-489'];
		expect(egg).toEqual({ unit: 'unidade', plural: 'unidades', grams: 45 });
		expect(foodUnits(['TACO-1'])['TACO-1'].map((u) => u.unit)).toEqual([
			'colher de sopa',
			'colher de servir'
		]);
		addMealItem(a, '2026-12-04', 'breakfast', 'TACO-489', { grams: 225, unit: 'unidade', qty: 5 });
		const item = dayItems(a, '2026-12-04')[0];
		expect(item).toMatchObject({ grams: 225, unit: 'unidade', qty: 5 });
		expect(item.kcal).toBeCloseTo(2.25 * 143, 0);
	});

	it('dieta: marcar copia para o dia uma vez só; desmarcar tira; apagar da dieta mantém o histórico', () => {
		const a = createUser('dieta@teste.com', 'x')!;
		const b = createUser('dieta2@teste.com', 'x')!;
		const FRIDAY = 5;
		addDietItem(a, FRIDAY, 'breakfast', 'TACO-489', { grams: 90, unit: 'unidade', qty: 2 });
		const [egg] = dietFor(a, FRIDAY);
		expect(egg.kcal).toBeCloseTo(0.9 * 143, 5);
		expect(dietFor(a, 4)).toEqual([]);

		expect(checkDietItem(a, '2026-12-03', 4, egg.id)).toBe(false);
		expect(checkDietItem(b, '2026-12-04', FRIDAY, egg.id)).toBe(false);
		expect(checkDietItem(a, '2026-12-04', FRIDAY, egg.id)).toBe(true);
		expect(checkDietItem(a, '2026-12-04', FRIDAY, egg.id)).toBe(true);
		expect(dayItems(a, '2026-12-04')).toMatchObject([{ diet_item_id: egg.id, qty: 2, grams: 90 }]);

		expect(uncheckDietItem(b, '2026-12-04', egg.id)).toBe(0);
		expect(uncheckDietItem(a, '2026-12-04', egg.id)).toBe(1);
		expect(dayItems(a, '2026-12-04')).toEqual([]);

		copyDiet(a, FRIDAY, [1, 2, FRIDAY]);
		expect(dietFor(a, 1).map((d) => d.food_code)).toEqual(['TACO-489']);
		expect(dietFor(a, FRIDAY)).toHaveLength(1);

		const [monEgg] = dietFor(a, 1);
		checkDietItem(a, '2026-11-30', 1, monEgg.id);
		copyDiet(a, FRIDAY, [1]);
		const [newMonEgg] = dietFor(a, 1);
		expect(newMonEgg.id).not.toBe(monEgg.id);
		expect(dayItems(a, '2026-11-30')).toMatchObject([{ diet_item_id: newMonEgg.id }]);
		expect(checkDietItem(a, '2026-11-30', 1, newMonEgg.id)).toBe(true);
		expect(dayItems(a, '2026-11-30')).toHaveLength(1);

		checkDietItem(a, '2026-12-04', FRIDAY, egg.id);
		expect(deleteDietItem(b, egg.id)).toBe(0);
		expect(deleteDietItem(a, egg.id)).toBe(1);
		expect(dayItems(a, '2026-12-04')).toMatchObject([{ diet_item_id: null, grams: 90 }]);
	});
});
