import type { AiProvider, CoachContext } from './ai/provider.ts';
import { CoachError, NO_ANSWER } from './ai/provider.ts';
import { PICK_PROMPT, SYSTEM_PROMPT, contextText } from './ai/prompt.ts';
import {
	DAILY_LIMIT,
	HISTORY_SENT,
	chatHistory,
	saveExchange,
	sentLast24h
} from './db/queries/ai.ts';
import { getProfile, latestWeight, weightHistory } from './db/queries/profiles.ts';
import { dailyTotals } from './db/queries/stats.ts';
import { dietFor } from './db/queries/diet.ts';
import { planWeek } from './db/queries/workoutPlan.ts';
import { getFood } from './db/queries/foods.ts';
import type { MealView, Proposal } from './coachTools.ts';
import {
	dropMissingFoods,
	foodCandidates,
	foodItems,
	parseAnswer,
	pickText,
	applyProposal,
	dismissProposal,
	lastPending,
	runActions,
	saveChanges,
	todayDataText,
	type Change
} from './coachTools.ts';
import { searchName } from '#lib/utils/search.ts';
import { profileMetrics } from '#lib/services/metrics.ts';
import { DAILY_LABELS, activityText } from '#lib/activity.ts';
import { GOAL_LABELS, PACE_LABELS, type Profile } from '#lib/types.ts';
import { groupsTitle } from '#lib/workouts.ts';
import { addDays, timeIn, todayIn, WEEKDAYS, isoWeekday } from '#lib/utils/dates.ts';
import { MEAL_LABELS, MEAL_SHARE, MEAL_TYPES, mealAt } from '#lib/meals.ts';

export const MAX_QUESTION = 2000;

export function buildContext(userId: number): CoachContext {
	const p = getProfile(userId);
	const weightKg = latestWeight(userId);
	if (!p || weightKg === undefined) throw new CoachError('Complete seu perfil para usar o coach.');
	const today = todayIn(p.timezone);
	const m = profileMetrics(p, weightKg, today);
	const days = dailyTotals(userId, addDays(today, -7), today).map((d) => ({
		date: d.date,
		kcal: d.kcal,
		proteinG: d.protein_g,
		carbsG: d.carbs_g,
		fatG: d.fat_g
	}));
	const t = days.find((d) => d.date === today);
	return {
		goal: p.goal,
		sex: p.sex,
		age: m.age,
		heightCm: p.height_cm,
		weightKg,
		targets: {
			kcal: m.targets.kcal,
			proteinG: m.targets.proteinG,
			carbsG: m.targets.carbsG,
			fatG: m.targets.fatG
		},
		today: t ?? { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
		last7Days: days.filter((d) => d.date !== today),
		details: detailsText(userId, p, m, today)
	};
}

const r = Math.round;

function detailsText(
	userId: number,
	p: Profile,
	m: ReturnType<typeof profileMetrics>,
	today: string
) {
	const weights = weightHistory(userId, 8)
		.reverse()
		.map((w) => `${w.date}: ${w.weight_kg} kg`)
		.join('; ');
	const routine = planWeek(userId).map((items, i) => {
		const groups = [...new Set(items.map((x) => x.muscle_group))];
		return `${WEEKDAYS[i]}: ${items.length ? `${groupsTitle(groups)} (${items.length} exercícios)` : 'descanso'}`;
	});
	const diet = WEEKDAYS.map((name, i) => {
		const items = dietFor(userId, i + 1);
		const kcal = items.reduce((t, x) => t + (x.kcal ?? 0), 0);
		const prot = items.reduce((t, x) => t + (x.protein_g ?? 0), 0);
		return `${name}: ${items.length ? `${r(kcal)} kcal, P ${r(prot)} g (${items.length} itens)` : 'vazia'}`;
	});
	const goal = [
		GOAL_LABELS[p.goal],
		p.goal === 'lose' || p.goal === 'gain' ? `ritmo ${PACE_LABELS[p.goal_pace].toLowerCase()}` : '',
		p.target_weight_kg ? `peso-alvo ${p.target_weight_kg} kg` : '',
		m.weeksToTarget ? `≈ ${m.weeksToTarget} semanas` : '',
		p.kcal_override ? `meta de calorias manual (${p.kcal_override} kcal)` : ''
	]
		.filter(Boolean)
		.join(', ');
	const now = timeIn(p.timezone);
	const slices = MEAL_TYPES.map(
		(t) => `${MEAL_LABELS[t].toLowerCase()} ${r(m.targets.kcal * MEAL_SHARE[t])} kcal`
	).join(', ');
	return `Hoje: ${today} (${WEEKDAYS[isoWeekday(today) - 1].toLowerCase()}). Agora: ${now}, hora do ${MEAL_LABELS[mealAt(now)].toLowerCase()}.
Objetivo detalhado: ${goal}.
Dia a dia: ${DAILY_LABELS[p.daily_activity].toLowerCase()}. Exercícios que pratica: ${p.activities.length ? p.activities.map(activityText).join('; ') : 'nenhum informado'}.
Fatia da meta por refeição: ${slices}.
Gasto estimado: basal ${m.bmr} + dia a dia ${m.dailyKcal} + exercícios ${m.exerciseKcal} = ${m.tdee} kcal/dia.
Pesos recentes: ${weights || 'só o do cadastro'}.
Dieta planejada por dia da semana:
${diet.join('\n')}
Rotina de treino por dia da semana:
${routine.join('\n')}`;
}

export const plainText = (s: string) =>
	s
		.replace(/\*\*(.+?)\*\*/g, '$1')
		.replace(/__(.+?)__/g, '$1')
		.replace(/^#{1,6}\s+/gm, '')
		.replace(/\s*【[^】]*】/g, '')
		.trim();

export async function askCoach(
	userId: number,
	question: string,
	provider: AiProvider,
	screen = ''
) {
	const q = question.trim();
	if (!q) throw new CoachError('Escreva uma pergunta.');
	if (q.length > MAX_QUESTION)
		throw new CoachError(`Pergunta muito longa (máx. ${MAX_QUESTION} caracteres).`);
	if (sentLast24h(userId) >= DAILY_LIMIT)
		throw new CoachError(
			`Você chegou ao limite de ${DAILY_LIMIT} perguntas em 24 horas. Volte mais tarde.`
		);

	const pending = lastPending(userId);
	const reply = searchName(q).replace(/[!.,]/g, '').trim();
	if (pending.length && (YES.test(reply) || NO.test(reply))) {
		const answer = YES.test(reply) ? confirm(userId, pending) : dismiss(userId, pending);
		saveExchange(userId, q, answer);
		return answer;
	}

	const history = chatHistory(userId, HISTORY_SENT).map(({ role, content }) => ({
		role,
		content: content.length > 400 ? `${content.slice(0, 400)}…` : content
	}));
	const data = [
		contextText({ ...buildContext(userId), screen }),
		todayDataText(userId),
		pendingText(pending)
	]
		.filter(Boolean)
		.join('\n\n');
	const plan = parseAnswer(
		await provider.complete(
			{ instructions: SYSTEM_PROMPT, data },
			[...history, { role: 'user', content: q }],
			{ search: true }
		)
	);
	const notes = await resolveFoods(plan.actions, provider);
	const changes: Change[] = [];
	const { texts, failed } = runActions(userId, plan.actions, changes);
	const answer = [
		plainText(plan.reply),
		...texts,
		...notes,
		failed.length ? `Não deu para fazer: ${[...new Set(failed)].join(' ')}` : '',
		changes.some((c) => c.undo)
			? 'Pronto, registrei. Se algo estiver errado, toque em "Desfazer".'
			: '',
		changes.some((c) => !c.undo)
			? 'Quer que eu aplique? Responda "sim" ou toque em "Aplicar".'
			: '',
		plan.sources.length
			? ['Fontes:', ...[...new Set(plan.sources)].slice(0, 5).map((s) => `- ${s}`)].join('\n')
			: ''
	]
		.filter(Boolean)
		.join('\n\n');
	if (!answer) throw new CoachError(NO_ANSWER);
	saveExchange(userId, q, answer, (answerId) => saveChanges(userId, answerId, changes));
	return answer;
}

async function resolveFoods(actions: Record<string, unknown>[], provider: AiProvider) {
	const asks = foodItems(actions)
		.map((it) => ({ it, name: typeof it.food === 'string' ? it.food.trim() : '' }))
		.filter((a) => !getFood(a.name.toUpperCase()))
		.map((a) => ({ ...a, options: foodCandidates(a.name) }));
	const doubt = asks.filter((a) => a.options.length > 1);
	let picks: Record<string, unknown> = {};
	if (doubt.length) {
		const raw = await provider.complete({ instructions: PICK_PROMPT, data: pickText(doubt) }, [
			{ role: 'user', content: 'Escolha.' }
		]);
		try {
			picks = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) as Record<
				string,
				unknown
			>;
		} catch {
			picks = {};
		}
	}
	const missing: string[] = [];
	for (const a of asks) {
		const pick = picks[String(doubt.indexOf(a) + 1)];
		const chosen = a.options.length === 1 ? a.options[0] : a.options.find((o) => o.code === pick);
		if (chosen) a.it.food = chosen.code;
		else {
			missing.push(a.name || 'alimento sem nome');
			a.it.food = '';
		}
	}
	dropMissingFoods(actions);
	return missing.length ? [`Não achei no banco do app: ${missing.join(', ')}.`] : [];
}

const YES =
	/^(sim|s|ss|sim pode|sim por favor|pode|pode sim|pode ser|pode aplicar|pode fazer|aplica|aplique|aplicar|confirmo|confirma|confirmado|ok|okay|beleza|blz|bora|fechado|claro|isso|perfeito|manda ver|quero)$/;
const NO = /^(nao|n|nao quero|deixa|deixa pra la|cancela|cancelar|esquece)$/;

function confirm(userId: number, pending: Proposal[]) {
	const errors = pending.flatMap((p) => applyProposal(userId, p.id).error ?? []);
	return errors.length === pending.length
		? errors.join(' ')
		: ['Pronto, apliquei. Se não gostou, toque em "Desfazer".', ...errors].join('\n\n');
}

function pendingText(pending: Proposal[]) {
	const meals = pending.flatMap((p) => (p.payload as { view?: MealView[] }).view ?? []);
	if (!meals.length) return '';
	const line = (m: MealView) =>
		`${m.days} · ${MEAL_LABELS[m.meal]}: ${m.items.map((i) => `${i.name} ${i.grams} g`).join('; ')}`;
	return `Dieta proposta na última resposta, ainda não aplicada (para mudar, mande a refeição inteira de novo):\n${meals.map(line).join('\n')}`;
}

function dismiss(userId: number, pending: Proposal[]) {
	for (const p of pending) dismissProposal(userId, p.id);
	return 'Certo, não mudei nada. Me diga o que quer diferente.';
}
