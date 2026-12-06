import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listExercises, pickExercise } from '#lib/server/db/queries/workouts.ts';
import {
	addPlanItem,
	copyPlan,
	deletePlanItem,
	planWeek,
	updatePlanItem
} from '#lib/server/db/queries/workoutPlan.ts';
import { planVolume, readPlanSets } from '#lib/services/training.ts';
import { isoWeekday } from '#lib/utils/dates.ts';
import { field } from '#lib/utils/form.ts';

const isWeekday = (n: number) => Number.isInteger(n) && n >= 1 && n <= 7;

export const load: PageServerLoad = async ({ url, locals, parent }) => {
	const { today } = await parent();
	const asked = Number(url.searchParams.get('dia'));
	const weekday = isWeekday(asked) ? asked : isoWeekday(today);
	const userId = locals.user!.id;
	const week = planWeek(userId);
	const plan = week[weekday - 1];
	return {
		weekday,
		plan,
		volume: planVolume(plan),
		week,
		exercises: listExercises(userId)
	};
};

export const actions: Actions = {
	add: async ({ request, url, locals }) => {
		const form = await request.formData();
		const weekday = Number(url.searchParams.get('dia'));
		const sets = readPlanSets(form);
		if (!isWeekday(weekday)) return fail(400, { error: 'Dia da semana inválido.', where: 'add' });
		if ('error' in sets) return fail(400, { error: sets.error, where: 'add' });
		const ex = pickExercise(locals.user!.id, form);
		if ('error' in ex) return fail(400, { error: ex.error, where: 'add' });
		addPlanItem(locals.user!.id, weekday, ex.id, sets);
	},
	update: async ({ request, locals }) => {
		const form = await request.formData();
		const sets = readPlanSets(form);
		if ('error' in sets) return fail(400, { error: sets.error });
		const op = field(form, 'op');
		if (op === 'add') {
			if (sets.length >= 20) return fail(400, { error: 'No máximo 20 séries por exercício.' });
			sets.push({ ...sets[sets.length - 1] });
		} else if (op === 'drop') {
			if (sets.length === 1)
				return fail(400, { error: 'O exercício precisa de pelo menos uma série.' });
			sets.pop();
		}
		if (!updatePlanItem(locals.user!.id, Number(field(form, 'item')), sets))
			return fail(404, { error: 'Exercício da rotina não encontrado.' });
	},
	remove: async ({ request, locals }) => {
		const form = await request.formData();
		if (!deletePlanItem(locals.user!.id, Number(field(form, 'item'))))
			return fail(404, { error: 'Exercício da rotina não encontrado.' });
	},
	copy: async ({ request, locals, url }) => {
		const form = await request.formData();
		const from = Number(url.searchParams.get('dia'));
		const to = form.getAll('to').map(Number).filter(isWeekday);
		if (!isWeekday(from)) return fail(400, { error: 'Dia de origem inválido.', where: 'copy' });
		if (!to.length) return fail(400, { error: 'Escolha pelo menos um dia.', where: 'copy' });
		copyPlan(locals.user!.id, from, to);
		return { copied: to.length };
	}
};
