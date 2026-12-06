import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	userToday,
	logWeight,
	saveProfile,
	weightHistory
} from '#lib/server/db/queries/profiles.ts';
import { deleteUser } from '#lib/server/db/queries/users.ts';
import { SESSION_COOKIE, sessionCookie, deleteSession } from '#lib/server/auth.ts';
import { parseProfileForm } from '#lib/services/profileForm.ts';
import { isIsoDate, todayIn } from '#lib/utils/dates.ts';
import { db } from '#lib/server/db/db.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = ({ locals }) => ({
	weights: weightHistory(locals.user!.id, 10)
});

export const actions: Actions = {
	profile: async ({ request, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const today = userToday(userId);
		const r = parseProfileForm(form, today);
		if (r.errors) return fail(400, { profileErrors: r.errors });
		const { weight_kg, ...profile } = r.data;
		db.exec('BEGIN');
		try {
			saveProfile({ ...profile, user_id: userId });
			logWeight(userId, todayIn(profile.timezone), weight_kg);
			db.exec('COMMIT');
		} catch (err) {
			db.exec('ROLLBACK');
			throw err;
		}
		return { profileSaved: 'Perfil salvo.' };
	},

	weight: async ({ request, locals }) => {
		const userId = locals.user!.id;
		const form = await request.formData();
		const weight = Number(field(form, 'weight_kg').replace(',', '.'));
		const today = userToday(userId);
		const date = field(form, 'date') || today;
		if (!(weight >= 25 && weight <= 400))
			return fail(400, { weightError: 'Peso entre 25 e 400 kg.' });
		if (!isIsoDate(date) || date > today)
			return fail(400, { weightError: 'Escolha uma data até hoje.' });
		logWeight(userId, date, weight);
		return { weightSaved: 'Peso registrado.' };
	},

	logout: ({ cookies, url }) => {
		const token = cookies.get(SESSION_COOKIE);
		if (token) deleteSession(token);
		cookies.delete(SESSION_COOKIE, sessionCookie(url));
		redirect(303, '/login');
	},

	delete: async ({ request, locals, cookies, url }) => {
		const form = await request.formData();
		if (form.get('confirm') !== 'APAGAR')
			return fail(400, { deleteError: 'Digite APAGAR para confirmar.' });
		deleteUser(locals.user!.id);
		cookies.delete(SESSION_COOKIE, sessionCookie(url));
		redirect(303, '/cadastro');
	}
};
