import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { searchFoods } from '#lib/server/db/queries/foods.ts';

export const GET: RequestHandler = ({ url, locals }) => {
	if (!locals.user) error(401, 'Entre na sua conta para buscar alimentos.');
	return json(searchFoods(url.searchParams.get('q') ?? '').slice(0, 25));
};
