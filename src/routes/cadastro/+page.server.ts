import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { SESSION_COOKIE, sessionCookie, createSession, hashPassword } from '#lib/server/auth.ts';
import { createUser } from '#lib/server/db/queries/users.ts';
import { field } from '#lib/utils/form.ts';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const email = field(form, 'email').trim().toLowerCase();
		const password = field(form, 'password');
		const consent = form.get('consent') === 'on';

		const errors: Record<string, string> = {};
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
			errors.email = 'Informe um e-mail válido.';
		if (password.length < 8 || password.length > 200)
			errors.password = 'A senha precisa ter pelo menos 8 caracteres.';
		if (!consent) errors.consent = 'Para continuar, aceite o uso dos seus dados de saúde.';
		if (Object.keys(errors).length) return fail(400, { email, errors });

		const userId = createUser(email, await hashPassword(password));
		if (userId === null) {
			errors.email = 'Já existe uma conta com este e-mail.';
			return fail(400, { email, errors });
		}

		const { token, expires } = createSession(userId);
		cookies.set(SESSION_COOKIE, token, { ...sessionCookie(url), expires });
		redirect(303, '/onboarding');
	}
};
