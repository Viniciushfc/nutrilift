import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exportUserData } from '#lib/server/db/queries/export.ts';

export const GET: RequestHandler = ({ locals }) => {
	if (!locals.user) error(401, 'Entre na sua conta para exportar seus dados.');
	return json(exportUserData(locals.user.id), {
		headers: {
			'content-disposition': 'attachment; filename="nutrilift-dados.json"',
			'cache-control': 'no-store'
		}
	});
};
