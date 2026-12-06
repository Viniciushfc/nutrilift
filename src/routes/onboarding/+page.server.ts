import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getProfile, logWeight, saveProfile } from '#lib/server/db/queries/profiles.ts';
import { parseProfileForm } from '#lib/services/profileForm.ts';
import { isValidTimeZone, todayIn } from '#lib/utils/dates.ts';
import { db } from '#lib/server/db/db.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
	if (getProfile(locals.user.id)) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/login');
		const form = await request.formData();
		const raw = field(form, 'timezone');
		const tz = isValidTimeZone(raw) ? raw : 'America/Sao_Paulo';
		const r = parseProfileForm(form, todayIn(tz));
		if (r.errors) return fail(400, { values: r.data, errors: r.errors });

		const { weight_kg, ...profile } = r.data;
		const userId = locals.user.id;
		db.exec('BEGIN');
		try {
			saveProfile({ ...profile, user_id: userId });
			logWeight(userId, todayIn(profile.timezone), weight_kg);
			db.exec('COMMIT');
		} catch (err) {
			db.exec('ROLLBACK');
			throw err;
		}
		redirect(303, '/');
	}
};
