import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { foodUnits, getFood } from '#lib/server/db/queries/foods.ts';
import { addMealItem } from '#lib/server/db/queries/meals.ts';
import { addDietItem } from '#lib/server/db/queries/diet.ts';
import { isMealType } from '#lib/meals.ts';
import { MAX_GRAMS, toGrams } from '#lib/portion.ts';
import { field } from '#lib/utils/form.ts';
import { isIsoDate } from '#lib/utils/dates.ts';
import { userToday } from '#lib/server/db/queries/profiles.ts';

export const load: PageServerLoad = ({ params }) => {
	const food = getFood(params.code);
	if (!food) error(404, 'Alimento não encontrado.');
	return { food, units: foodUnits([food.code])[food.code] ?? [] };
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const userId = locals.user!.id;
		if (!getFood(params.code)) error(404, 'Alimento não encontrado.');
		const form = await request.formData();
		const units = foodUnits([params.code])[params.code] ?? [];
		const portion = toGrams(field(form, 'qty'), field(form, 'unit'), units);
		const type = field(form, 'type');
		const today = userToday(userId);
		const date = field(form, 'date') || today;

		if (!portion) return fail(400, { error: `Quantidade entre 1 e ${MAX_GRAMS} g.` });
		if (!isMealType(type)) return fail(400, { error: 'Escolha a refeição.' });
		const diet = Number(field(form, 'dieta'));
		if (diet) {
			if (!(Number.isInteger(diet) && diet >= 1 && diet <= 7))
				return fail(400, { error: 'Dia da semana inválido.' });
			addDietItem(userId, diet, type, params.code, portion);
			redirect(303, `/dieta?dia=${diet}`);
		}
		if (!isIsoDate(date) || date > today) return fail(400, { error: 'Escolha uma data até hoje.' });

		addMealItem(userId, date, type, params.code, portion);
		redirect(303, `/refeicoes/${date}`);
	}
};
