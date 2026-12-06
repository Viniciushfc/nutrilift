import type { PageServerLoad } from './$types';
import { dailyTotals, microTotals } from '#lib/server/db/queries/stats.ts';
import { weightHistory } from '#lib/server/db/queries/profiles.ts';
import { periodSummary } from '#lib/services/nutrition.ts';
import { addDays, eachDay, isIsoDate, monthRange, weekRange } from '#lib/utils/dates.ts';

export const load: PageServerLoad = async ({ url, locals, parent }) => {
	const { today } = await parent();
	const period = url.searchParams.get('periodo') === 'mes' ? 'mes' : 'semana';
	const ref = url.searchParams.get('ref') ?? '';
	const anchor = isIsoDate(ref) && ref <= today ? ref : today;
	const { from, to } = period === 'mes' ? monthRange(anchor) : weekRange(anchor);
	const userId = locals.user!.id;

	const logged = dailyTotals(userId, from, to);
	const byDate = new Map(logged.map((d) => [d.date, d]));
	const summary = periodSummary(logged, [
		'kcal',
		'protein_g',
		'carbs_g',
		'fat_g',
		'sat_fat_g',
		'fiber_g',
		'sodium_mg'
	]);
	const micros = microTotals(userId, from, to);
	const n = summary.daysLogged || 1;

	return {
		period,
		from,
		to,
		prev: period === 'mes' ? monthRange(addDays(from, -1)).from : addDays(from, -7),
		next: to < today ? addDays(to, 1) : null,
		days: eachDay(from, to).map((date) => ({ date, kcal: byDate.get(date)?.kcal ?? null })),
		summary,
		micros: Object.fromEntries(Object.entries(micros).map(([k, v]) => [k, v / n])),
		weights: weightHistory(userId, 90).reverse()
	};
};
