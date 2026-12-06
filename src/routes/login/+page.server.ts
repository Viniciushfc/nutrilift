import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	SESSION_COOKIE,
	sessionCookie,
	clearAttempts,
	createSession,
	recordFailedAttempt,
	tooManyAttempts,
	verifyPassword
} from '#lib/server/auth.ts';
import { findUserByEmail } from '#lib/server/db/queries/users.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const email = field(form, 'email').trim().toLowerCase();
		const password = field(form, 'password');

		if (tooManyAttempts(email))
			return fail(429, { email, message: 'Muitas tentativas. Tente de novo em 15 minutos.' });

		const user = findUserByEmail(email);
		if (!user || !(await verifyPassword(password, user.password_hash))) {
			recordFailedAttempt(email);
			return fail(400, { email, message: 'E-mail ou senha incorretos.' });
		}
		clearAttempts(email);
		const { token, expires } = createSession(user.id);
		cookies.set(SESSION_COOKIE, token, { ...sessionCookie(url), expires });
		redirect(303, '/');
	}
};
