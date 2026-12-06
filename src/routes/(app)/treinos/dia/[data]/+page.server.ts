import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteSet, listExercises, pickExercise } from '#lib/server/db/queries/workouts.ts';
import {
	addDaySet,
	checkPlanItem,
	daySets,
	planFor,
	uncheckPlanItem,
	updateDaySet
} from '#lib/server/db/queries/workoutPlan.ts';
import { userToday } from '#lib/server/db/queries/profiles.ts';
import { readSet } from '#lib/services/training.ts';
import { addDays, isIsoDate, isoWeekday, WEEKDAYS } from '#lib/utils/dates.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = async ({ params, locals, parent }) => {
	if (!isIsoDate(params.data)) error(404, 'Data inválida.');
	const { today } = await parent();
	const userId = locals.user!.id;
	const weekday = isoWeekday(params.data);
	return {
		date: params.data,
		prev: addDays(params.data, -1),
		next: params.data < today ? addDays(params.data, 1) : null,
		weekday,
		weekdayLabel: WEEKDAYS[weekday - 1],
		plan: planFor(userId, weekday),
		sets: daySets(userId, params.data),
		exercises: listExercises(userId)
	};
};

const validDay = (userId: number, date: string) => isIsoDate(date) && date <= userToday(userId);

export const actions: Actions = {
	check: async ({ request, params, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const id = Number(field(form, 'plan'));
		if (!validDay(userId, params.data)) return fail(400, { error: 'Só dá para marcar até hoje.' });
		if (field(form, 'done') === '1') {
			if (!checkPlanItem(userId, params.data, isoWeekday(params.data), id))
				return fail(404, { error: 'Exercício do plano não encontrado.' });
		} else uncheckPlanItem(userId, params.data, id);
	},
	add: async ({ request, params, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const t = readSet(field(form, 'reps'), field(form, 'load_kg'));
		if ('error' in t) return fail(400, { error: t.error, where: 'add' });
		if (!validDay(userId, params.data))
			return fail(400, { error: 'Só dá para registrar até hoje.', where: 'add' });
		const ex = pickExercise(userId, form);
		if ('error' in ex) return fail(400, { error: ex.error, where: 'add' });
		addDaySet(
			userId,
			params.data,
			ex.id,
			t.reps,
			t.load_kg,
			field(form, 'client_id').slice(0, 64) || null
		);
	},
	editSet: async ({ request, locals }) => {
		const form = await request.formData();
		const t = readSet(field(form, 'reps'), field(form, 'load_kg'));
		if ('error' in t) return fail(400, { error: t.error, where: 'set' });
		if (!updateDaySet(locals.user!.id, Number(field(form, 'set')), t))
			return fail(404, { error: 'Série não encontrada.' });
	},
	removeSet: async ({ request, locals }) => {
		const form = await request.formData();
		if (!deleteSet(locals.user!.id, Number(field(form, 'set'))))
			return fail(404, { error: 'Série não encontrada.' });
	}
};
