import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { foodUnits } from '#lib/server/db/queries/foods.ts';
import {
	copyDiet,
	deleteDietItem,
	dietFor,
	dietItemFood,
	updateDietItem
} from '#lib/server/db/queries/diet.ts';
import { MAX_GRAMS, toGrams } from '#lib/portion.ts';
import { groupByMeal, sumItems } from '#lib/services/nutrition.ts';
import { isoWeekday } from '#lib/utils/dates.ts';
import { field } from '#lib/utils/form.ts';

const isWeekday = (n: number) => Number.isInteger(n) && n >= 1 && n <= 7;

export const load: PageServerLoad = async ({ url, locals, parent }) => {
	const { today } = await parent();
	const asked = Number(url.searchParams.get('dia'));
	const weekday = isWeekday(asked) ? asked : isoWeekday(today);
	const plan = dietFor(locals.user!.id, weekday);
	return {
		weekday,
		meals: groupByMeal(plan),
		totals: sumItems(plan),
		units: foodUnits([...new Set(plan.map((i) => i.food_code))])
	};
};

const itemId = (form: FormData) => Number(field(form, 'item'));

export const actions: Actions = {
	portion: async ({ request, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const code = dietItemFood(userId, itemId(form));
		if (!code) return fail(404, { error: 'Item da dieta não encontrado.' });
		const portion = toGrams(field(form, 'qty'), field(form, 'unit'), foodUnits([code])[code] ?? []);
		if (!portion) return fail(400, { error: `Quantidade entre 1 e ${MAX_GRAMS} g.` });
		updateDietItem(userId, itemId(form), portion);
	},
	remove: async ({ request, locals }) => {
		const form = await request.formData();
		if (!deleteDietItem(locals.user!.id, itemId(form)))
			return fail(404, { error: 'Item da dieta não encontrado.' });
	},
	copy: async ({ request, locals, url }) => {
		const form = await request.formData();
		const from = Number(url.searchParams.get('dia'));
		const to = form.getAll('to').map(Number).filter(isWeekday);
		if (!isWeekday(from)) return fail(400, { error: 'Dia de origem inválido.', where: 'copy' });
		if (!to.length) return fail(400, { error: 'Escolha pelo menos um dia.', where: 'copy' });
		copyDiet(locals.user!.id, from, to);
		return { copied: to.length };
	}
};
