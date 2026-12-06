import type { PageServerLoad } from './$types';
import { dayItems } from '#lib/server/db/queries/meals.ts';
import { groupByMeal, sumItems } from '#lib/services/nutrition.ts';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { today } = await parent();
	const items = dayItems(locals.user!.id, today);
	return { meals: groupByMeal(items), totals: sumItems(items) };
};
