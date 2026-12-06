import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { foodUnits } from '#lib/server/db/queries/foods.ts';
import { dayItems, deleteItem, itemFood, updateItemPortion } from '#lib/server/db/queries/meals.ts';
import { MAX_GRAMS, toGrams } from '#lib/portion.ts';
import { dayChecklist, sumItems } from '#lib/services/nutrition.ts';
import { checkDietItem, dietFor, uncheckDietItem } from '#lib/server/db/queries/diet.ts';
import { addDays, isIsoDate, isoWeekday, WEEKDAYS } from '#lib/utils/dates.ts';
import { userToday } from '#lib/server/db/queries/profiles.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = async ({ params, locals, parent }) => {
	if (!isIsoDate(params.data)) error(404, 'Data inválida.');
	const { today } = await parent();
	const items = dayItems(locals.user!.id, params.data);
	const weekday = isoWeekday(params.data);
	const plan = dietFor(locals.user!.id, weekday);
	return {
		date: params.data,
		prev: addDays(params.data, -1),
		next: params.data < today ? addDays(params.data, 1) : null,
		weekday,
		weekdayLabel: WEEKDAYS[weekday - 1],
		meals: dayChecklist(plan, items),
		units: foodUnits([...new Set([...items, ...plan].map((i) => i.food_code))]),
		totals: sumItems(items)
	};
};

const itemId = (form: FormData) => Number(field(form, 'item'));

export const actions: Actions = {
	check: async ({ request, params, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const id = Number(field(form, 'diet'));
		if (!isIsoDate(params.data) || params.data > userToday(userId))
			return fail(400, { error: 'Só dá para marcar até hoje.' });
		if (field(form, 'done') === '1') {
			if (!checkDietItem(userId, params.data, isoWeekday(params.data), id))
				return fail(404, { error: 'Item da dieta não encontrado.' });
		} else uncheckDietItem(userId, params.data, id);
	},
	portion: async ({ request, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const code = itemFood(userId, itemId(form));
		if (!code) return fail(404, { error: 'Item não encontrado.' });
		const portion = toGrams(field(form, 'qty'), field(form, 'unit'), foodUnits([code])[code] ?? []);
		if (!portion) return fail(400, { error: `Quantidade entre 1 e ${MAX_GRAMS} g.` });
		updateItemPortion(userId, itemId(form), portion);
	},
	remove: async ({ request, locals }) => {
		const form = await request.formData();
		if (!deleteItem(locals.user!.id, itemId(form)))
			return fail(404, { error: 'Item não encontrado.' });
	}
};
