export const MEAL_TYPES = ['breakfast', 'lunch', 'snack', 'dinner'] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const MEAL_LABELS: Record<MealType, string> = {
	breakfast: 'Café da manhã',
	lunch: 'Almoço',
	snack: 'Lanche',
	dinner: 'Jantar'
};
export const isMealType = (v: string): v is MealType =>
	(MEAL_TYPES as readonly string[]).includes(v);

export const MEAL_SHARE: Record<MealType, number> = {
	breakfast: 0.25,
	lunch: 0.32,
	snack: 0.13,
	dinner: 0.3
};

export function mealAt(time: string): MealType {
	const h = Number(time.slice(0, 2));
	return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner';
}
