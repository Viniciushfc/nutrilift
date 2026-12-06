import type { PageServerLoad } from './$types';
import { dayItems } from '#lib/server/db/queries/meals.ts';
import { dietFor } from '#lib/server/db/queries/diet.ts';
import { isoWeekday } from '#lib/utils/dates.ts';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { today } = await parent();
	return {
		items: dayItems(locals.user!.id, today),
		plan: dietFor(locals.user!.id, isoWeekday(today))
	};
};
