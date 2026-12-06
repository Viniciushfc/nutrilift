import { describe, expect, it } from 'vitest';
import { applyChecks, dayChecklist, groupByMeal, periodSummary, sumItems } from './nutrition.ts';

const item = (type: 'lunch' | 'dinner', kcal: number | null) => ({
	type,
	name: 'x',
	kcal,
	protein_g: 1,
	carbs_g: null,
	fat_g: 2
});

describe('nutrition', () => {
	it('soma tratando nulos como zero', () => {
		expect(sumItems([item('lunch', 100), item('lunch', null)])).toEqual({
			kcal: 100,
			protein_g: 2,
			carbs_g: 0,
			fat_g: 4
		});
	});
	it('agrupa nas 4 refeições na ordem do dia', () => {
		const g = groupByMeal([item('dinner', 300), item('lunch', 200)]);
		expect(g.map((m) => [m.type, m.kcal])).toEqual([
			['breakfast', 0],
			['lunch', 200],
			['snack', 0],
			['dinner', 300]
		]);
	});
	it('média só dos dias registrados', () => {
		const s = periodSummary(
			[
				{ date: 'a', kcal: 1000 },
				{ date: 'b', kcal: 2000 }
			],
			['kcal']
		);
		expect(s).toEqual({ daysLogged: 2, total: { kcal: 3000 }, avg: { kcal: 1500 } });
		expect(periodSummary([], ['kcal']).avg.kcal).toBe(0);
	});
});

describe('dayChecklist', () => {
	const food = { name: 'x', protein_g: 0, carbs_g: 0, fat_g: 0 };
	const plan = [
		{ id: 1, type: 'breakfast' as const, kcal: 300, ...food },
		{ id: 2, type: 'breakfast' as const, kcal: 100, ...food }
	];
	it('só o que foi marcado entra no total; o resto fica como planejado', () => {
		const eaten = [
			{ type: 'breakfast' as const, kcal: 320, diet_item_id: 1, ...food },
			{ type: 'breakfast' as const, kcal: 50, diet_item_id: null, ...food },
			{ type: 'breakfast' as const, kcal: 80, diet_item_id: 99, ...food }
		];
		const [cafe, almoco] = dayChecklist(plan, eaten);
		expect(cafe.planned.map((p) => p.eaten?.kcal ?? null)).toEqual([320, null]);
		expect(cafe.extras.map((e) => e.kcal)).toEqual([50, 80]);
		expect(cafe.kcal).toBe(450);
		expect(cafe.plannedKcal).toBe(400);
		expect(almoco).toMatchObject({ type: 'lunch', planned: [], extras: [], kcal: 0 });
	});
	it('aplica marcações offline: marca o planejado e desmarca o comido', () => {
		const plan = [
			{ ...item('lunch', 300), id: 1 },
			{ ...item('dinner', 500), id: 2 }
		];
		const eaten = [
			{ ...item('dinner', 450), id: 10, diet_item_id: 2 },
			{ ...item('snack' as 'lunch', 80), id: 11, diet_item_id: null }
		];
		const out = applyChecks(
			plan,
			eaten,
			new Map([
				[1, true],
				[2, false]
			])
		);
		expect(out.map((e) => [e.id, e.diet_item_id, e.kcal])).toEqual([
			[11, null, 80],
			[-1, 1, 300]
		]);
		expect(sumItems(out).kcal).toBe(380);
		expect(applyChecks(plan, eaten, new Map([[2, true]]))).toEqual(eaten);
	});
});
