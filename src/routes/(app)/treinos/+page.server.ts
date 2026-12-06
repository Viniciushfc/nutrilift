import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { today } = await parent();
	redirect(307, `/treinos/dia/${today}`);
};
