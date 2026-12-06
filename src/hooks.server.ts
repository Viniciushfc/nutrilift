import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE, getSessionUser } from '#lib/server/auth.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = token ? getSessionUser(token) : null;
	if (!event.locals.user && event.route.id?.startsWith('/(app)')) redirect(303, '/login');
	return resolve(event);
};
