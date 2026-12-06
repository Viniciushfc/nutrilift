import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	addSet,
	deleteSet,
	deleteWorkout,
	getWorkout,
	listExercises,
	pickExercise
} from '#lib/server/db/queries/workouts.ts';
import { readSet } from '#lib/services/training.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = ({ params, locals }) => {
	const workout = getWorkout(locals.user!.id, Number(params.id));
	if (!workout) error(404, 'Treino não encontrado.');
	return { workout, exercises: listExercises(locals.user!.id) };
};

export const actions: Actions = {
	add: async ({ request, params, locals }) => {
		const form = await request.formData();
		const t = readSet(field(form, 'reps'), field(form, 'load_kg'));
		if ('error' in t) return fail(400, { error: t.error });
		const ex = pickExercise(locals.user!.id, form);
		if ('error' in ex) return fail(400, { error: ex.error });
		if (!addSet(locals.user!.id, Number(params.id), ex.id, t.reps, t.load_kg))
			error(404, 'Treino não encontrado.');
	},
	removeSet: async ({ request, locals }) => {
		const form = await request.formData();
		if (!deleteSet(locals.user!.id, Number(field(form, 'set'))))
			return fail(404, { error: 'Série não encontrada.' });
	},
	delete: ({ params, locals }) => {
		deleteWorkout(locals.user!.id, Number(params.id));
		redirect(303, '/treinos/historico');
	}
};
