import type { PageServerLoad } from './$types';
import { listWorkouts, personalRecords, volumeByGroup } from '#lib/server/db/queries/workouts.ts';
import { weekRange } from '#lib/utils/dates.ts';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { today } = await parent();
	const { from, to } = weekRange(today);
	const userId = locals.user!.id;
	return {
		week: { from, to, groups: volumeByGroup(userId, from, to) },
		workouts: listWorkouts(userId),
		records: personalRecords(userId)
	};
};
