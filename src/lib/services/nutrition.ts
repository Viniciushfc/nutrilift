import { MEAL_LABELS, MEAL_TYPES, type MealType } from '#lib/meals.ts';

type Item = {
	type: MealType;
	name: string;
	kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
};

export function sumItems(items: Item[]) {
	const t = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
	for (const i of items) {
		t.kcal += i.kcal ?? 0;
		t.protein_g += i.protein_g ?? 0;
		t.carbs_g += i.carbs_g ?? 0;
		t.fat_g += i.fat_g ?? 0;
	}
	return t;
}

export function groupByMeal<T extends Item>(items: T[]) {
	return MEAL_TYPES.map((type) => {
		const list = items.filter((i) => i.type === type);
		return { type, label: MEAL_LABELS[type], items: list, kcal: sumItems(list).kcal };
	});
}

export function dayChecklist<
	P extends Item & { id: number },
	E extends Item & { diet_item_id: number | null }
>(plan: P[], eaten: E[]) {
	const planIds = new Set(plan.map((p) => p.id));
	return MEAL_TYPES.map((type) => {
		const mine = eaten.filter((e) => e.type === type);
		const planned = plan
			.filter((p) => p.type === type)
			.map((p) => ({ plan: p, eaten: mine.find((e) => e.diet_item_id === p.id) ?? null }));
		return {
			type,
			label: MEAL_LABELS[type],
			planned,
			extras: mine.filter((e) => e.diet_item_id == null || !planIds.has(e.diet_item_id)),
			kcal: sumItems(mine).kcal,
			plannedKcal: sumItems(planned.map((x) => x.plan)).kcal
		};
	});
}

export function periodSummary<T extends Record<string, number | string>>(
	days: T[],
	keys: (keyof T)[]
) {
	const total = Object.fromEntries(
		keys.map((k) => [k, days.reduce((s, d) => s + Number(d[k]), 0)])
	) as Record<keyof T, number>;
	const avg = Object.fromEntries(
		keys.map((k) => [k, days.length ? total[k] / days.length : 0])
	) as Record<keyof T, number>;
	return { daysLogged: days.length, total, avg };
}

export function applyChecks<E extends Item & { id: number; diet_item_id: number | null }>(
	plan: (Omit<E, 'id' | 'diet_item_id'> & { id: number })[],
	eaten: E[],
	checks: Map<number, boolean>
): E[] {
	const has = new Set(eaten.map((e) => e.diet_item_id));
	return [
		...eaten.filter((e) => e.diet_item_id == null || checks.get(e.diet_item_id) !== false),
		...plan
			.filter((p) => checks.get(p.id) && !has.has(p.id))
			.map((p) => ({ ...p, id: -p.id, diet_item_id: p.id }) as unknown as E)
	];
}
