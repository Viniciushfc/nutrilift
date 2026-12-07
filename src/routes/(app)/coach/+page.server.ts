import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';
import { getProvider } from '#lib/server/ai/index.ts';
import { CoachError } from '#lib/server/ai/provider.ts';
import { askCoach } from '#lib/server/coach.ts';
import { clearChat } from '#lib/server/db/queries/ai.ts';
import { field } from '#lib/utils/form.ts';
import { applyProposal, dismissProposal, undoProposal } from '#lib/server/coachTools.ts';
import { COACH_SCREENS, isCoachScreen } from '#lib/coachScreens.ts';

export const actions: Actions = {
	ask: async ({ request, locals }) => {
		const form = await request.formData();
		const question = field(form, 'question');
		const screen = field(form, 'screen');
		const provider = getProvider(field(form, 'model'));
		if (!provider) return fail(503, { question, error: 'O coach IA não está configurado.' });
		try {
			const label = isCoachScreen(screen) ? COACH_SCREENS[screen].label : '';
			await askCoach(locals.user!.id, question, provider, label);
		} catch (err) {
			if (err instanceof CoachError) return fail(400, { question, error: err.message });
			throw err;
		}
	},
	apply: async ({ request, locals }) => {
		const id = Number(field(await request.formData(), 'id'));
		const r = applyProposal(locals.user!.id, id);
		if (r.error) return fail(400, { proposalError: r.error, proposalId: id });
	},
	dismiss: async ({ request, locals }) => {
		dismissProposal(locals.user!.id, Number(field(await request.formData(), 'id')));
	},
	undo: async ({ request, locals }) => {
		const id = Number(field(await request.formData(), 'id'));
		const r = undoProposal(locals.user!.id, id);
		if (r.error) return fail(400, { proposalError: r.error, proposalId: id });
	},
	clear: ({ locals }) => {
		clearChat(locals.user!.id);
	}
};
