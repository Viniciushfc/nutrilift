import type { PageServerLoad } from './$types';
import { searchFoods } from '#lib/server/db/queries/foods.ts';

export const load: PageServerLoad = ({ url }) => {
	const q = url.searchParams.get('q') ?? '';
	return { q, results: searchFoods(q) };
};
