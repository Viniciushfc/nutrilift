import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getProfile, weightHistory } from '#lib/server/db/queries/profiles.ts';
import { profileMetrics } from '#lib/services/metrics.ts';
import { todayIn } from '#lib/utils/dates.ts';
import { availableModels } from '#lib/server/ai/index.ts';
import { MAX_QUESTION } from '#lib/server/coach.ts';
import { chatHistory, DAILY_LIMIT, sentLast24h } from '#lib/server/db/queries/ai.ts';
import { listProposals } from '#lib/server/coachTools.ts';

export const load: LayoutServerLoad = ({ locals, depends }) => {
	depends('app:coach');
	if (!locals.user) redirect(303, '/login');
	const profile = getProfile(locals.user.id);
	const weights = profile ? weightHistory(locals.user.id, 2) : [];
	const weight = weights[0]?.weight_kg;
	if (!profile || weight === undefined) redirect(303, '/onboarding');

	const today = todayIn(profile.timezone);
	const messages = chatHistory(locals.user.id);
	return {
		email: locals.user.email,
		profile,
		today,
		weights,
		metrics: profileMetrics(profile, weight, today),
		coach: {
			models: availableModels(),
			messages,
			proposals: listProposals(locals.user.id, messages[0]?.id ?? 0),
			remaining: Math.max(0, DAILY_LIMIT - sentLast24h(locals.user.id)),
			maxQuestion: MAX_QUESTION
		}
	};
};
