import type { SQLInputValue } from 'node:sqlite';
import { db, tx } from './db/db.ts';
import { searchName } from '#lib/utils/search.ts';
import { CoachError } from './ai/provider.ts';
import { searchFoods, getFood, type Food } from './db/queries/foods.ts';
import { addDietItem, deleteDietItem, dietFor } from './db/queries/diet.ts';
import { addPlanItem, deletePlanItem, planFor } from './db/queries/workoutPlan.ts';
import { exerciseByName } from './db/queries/workouts.ts';
import {
	getProfile,
	latestWeight,
	logWeight,
	saveProfile,
	userToday
} from './db/queries/profiles.ts';
import { addMealItem, dayItems, deleteItem } from './db/queries/meals.ts';
import { addDaySet, daySets } from './db/queries/workoutPlan.ts';
import { validateProfile } from '#lib/services/profileForm.ts';
import { readSet, setsText, type PlanSet } from '#lib/services/training.ts';
import { DAILY_LABELS, activityText } from '#lib/activity.ts';
import { MEAL_LABELS, MEAL_SHARE, isMealType, type MealType } from '#lib/meals.ts';
import { profileMetrics } from '#lib/services/metrics.ts';
import { MUSCLE_GROUPS_LABELS } from '#lib/workouts.ts';
import { GOAL_LABELS, PACE_LABELS, type Profile } from '#lib/types.ts';
import { WEEKDAYS, addDays, isIsoDate, isoWeekday } from '#lib/utils/dates.ts';
import { fmtDec, fmtInt } from '#lib/utils/format.ts';

export type ProposalKind = 'profile' | 'diet' | 'routine' | 'meal' | 'weight' | 'workout';
export type ProposalDraft = { kind: ProposalKind; payload: unknown; lines: string[] };
export type Proposal = ProposalDraft & {
	id: number;
	message_id: number;
	status: 'pending' | 'applied' | 'dismissed' | 'undone';
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? (v as unknown[]) : []);
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
class Invalid extends Error {}
const need = (ok: unknown, msg: string): void => {
	if (!ok) throw new Invalid(msg);
};
function days(v: unknown) {
	const d = [...new Set(list(v))];
	const ok = (x: unknown): x is number =>
		Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 7;
	need(d.length && d.every(ok), 'days: de 1 a 7.');
	return (d as number[]).sort((a, b) => a - b);
}
function sets(v: unknown): PlanSet[] {
	const raw = list(v);
	need(raw.length >= 1 && raw.length <= 20, 'sets: de 1 a 20 séries.');
	return raw.map((s) => {
		const r = isObj(s) ? readSet(str(s.reps), str(s.load_kg) || '0') : { error: 'série inválida' };
		need(!('error' in r), `sets: ${'error' in r ? r.error : ''}`);
		return r as PlanSet;
	});
}
const dayShort = (x: number) => WEEKDAYS[x - 1].slice(0, 3);
export function dayNames(d: number[]) {
	if (d.length === 7) return 'Todos os dias';
	const seguidos = d.length >= 3 && d.every((x, i) => i === 0 || x === d[i - 1] + 1);
	return seguidos ? `${dayShort(d[0])} a ${dayShort(d.at(-1)!)}` : d.map(dayShort).join(', ');
}
const ids = (v: unknown) => list(v).filter((x): x is number => Number.isInteger(x));

function dateArg(userId: number, v: unknown) {
	const today = userToday(userId);
	if (v == null || v === '') return today;
	need(typeof v === 'string' && isIsoDate(v), 'date: use AAAA-MM-DD.');
	const d = v as string;
	need(d <= today && d >= addDays(today, -60), 'date: de hoje até 60 dias atrás.');
	return d;
}
const dateName = (userId: number, d: string) =>
	d === userToday(userId) ? 'Hoje' : `${d.slice(8)}/${d.slice(5, 7)}`;

function dayText(userId: number, date: string) {
	const items = dayItems(userId, date);
	const sum = (k: 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g') =>
		fmtInt(items.reduce((t, i) => t + (i[k] ?? 0), 0));
	const byExercise = new Map<string, string[]>();
	for (const st of daySets(userId, date))
		byExercise.set(st.name, [
			...(byExercise.get(st.name) ?? []),
			`${st.reps} × ${fmtDec(st.load_kg)} kg`
		]);
	const w = db
		.prepare('SELECT weight_kg FROM weight_logs WHERE user_id = ? AND date = ?')
		.get(userId, date) as { weight_kg: number } | undefined;
	const workout = [...byExercise].map(([n, ss]) => `${n} (${ss.join(', ')})`).join('; ');
	return [
		`${date} (${WEEKDAYS[isoWeekday(date) - 1].toLowerCase()}):`,
		'Refeições:',
		...(items.length
			? items.map(
					(i) =>
						`id ${i.id} · ${MEAL_LABELS[i.type]} · ${i.name} ${fmtInt(i.grams)} g · ${fmtInt(i.kcal ?? 0)} kcal, P ${fmtInt(i.protein_g ?? 0)} g`
				)
			: ['nada registrado']),
		`Total do dia: ${sum('kcal')} kcal, P ${sum('protein_g')} g, C ${sum('carbs_g')} g, G ${sum('fat_g')} g.`,
		`Treino feito: ${workout || 'nenhuma série registrada'}.`,
		`Peso: ${w ? `${fmtDec(w.weight_kg)} kg` : 'não registrado'}.`
	].join('\n');
}

const PROFILE_KEYS = [
	'goal',
	'goal_pace',
	'target_weight_kg',
	'daily_activity',
	'activities',
	'kcal_override'
] as const;
type ProfileChanges = Partial<Pick<Profile, (typeof PROFILE_KEYS)[number]>>;

function mergedProfile(userId: number, changes: ProfileChanges) {
	const p = getProfile(userId);
	const weight = latestWeight(userId);
	need(p && weight !== undefined, 'Perfil incompleto.');
	const next = { ...p!, ...changes };
	const errors = validateProfile({ ...next, weight_kg: weight! }, userToday(userId));
	need(!Object.keys(errors).length, Object.values(errors).join(' '));
	return { before: p!, next };
}

function profileDraft(userId: number, input: Obj): ProposalDraft {
	const changes: ProfileChanges = {};
	for (const k of PROFILE_KEYS) if (k in input) Object.assign(changes, { [k]: input[k] });
	need(Object.keys(changes).length, 'Nenhuma mudança no perfil.');
	if ('activities' in changes) {
		need(Array.isArray(changes.activities), 'activities precisa ser uma lista.');
		changes.activities = changes.activities!.map((a) => {
			const x = (isObj(a) ? a : {}) as Obj;
			return {
				modality: x.modality,
				per_week: x.per_week,
				minutes: x.minutes,
				intensity: x.intensity
			} as Profile['activities'][number];
		});
	}
	const { before } = mergedProfile(userId, changes);
	const show: Record<(typeof PROFILE_KEYS)[number], (p: Profile) => string> = {
		goal: (p) => `Objetivo: ${GOAL_LABELS[p.goal]}`,
		goal_pace: (p) => `Ritmo: ${PACE_LABELS[p.goal_pace]}`,
		target_weight_kg: (p) =>
			`Peso-alvo: ${p.target_weight_kg == null ? 'sem alvo' : fmtDec(p.target_weight_kg) + ' kg'}`,
		daily_activity: (p) => `Dia a dia: ${DAILY_LABELS[p.daily_activity]}`,
		activities: (p) =>
			`Exercícios: ${p.activities.length ? p.activities.map(activityText).join('; ') : 'nenhum'}`,
		kcal_override: (p) =>
			`Meta de calorias: ${p.kcal_override == null ? 'automática' : fmtInt(p.kcal_override) + ' kcal (manual)'}`
	};
	const after = { ...before, ...changes };
	const lines = Object.keys(changes).map((k) => {
		const f = show[k as (typeof PROFILE_KEYS)[number]];
		return `${f(before)} → ${f(after).split(': ')[1]}`;
	});
	return { kind: 'profile', payload: changes, lines };
}

function dietDraft(userId: number, input: Obj): ProposalDraft {
	const add = list(input.add).map((a) => {
		need(isObj(a) && isMealType(String(a.meal)), 'add.meal inválido.');
		const food = foodOf(a as Obj);
		const grams = Number((a as Obj).grams);
		need(grams >= 1 && grams <= 2000, 'grams: de 1 a 2000.');
		return {
			meal: (a as Obj).meal as string,
			days: days((a as Obj).days ?? input.days),
			food_code: food.code,
			grams: Math.round(grams),
			name: food.name,
			kcal: food.kcal ?? 0
		};
	});
	const remove = ids(input.remove).map((id) => {
		const row = db
			.prepare(
				`SELECT d.id, d.weekday, d.type, f.name FROM diet_items d JOIN foods f ON f.code = d.food_code
				 WHERE d.id = ? AND d.user_id = ?`
			)
			.get(id, userId) as { id: number; weekday: number; type: string; name: string } | undefined;
		need(row, 'Um item a tirar não está mais na dieta.');
		return row!;
	});
	need(add.length || remove.length, 'Nada para mudar na dieta.');
	const d = [...new Set(add.flatMap((a) => a.days))].sort((a, b) => a - b);
	const lines = [
		...add.map(
			(a) =>
				`${dayNames(a.days)} · ${MEAL_LABELS[a.meal as keyof typeof MEAL_LABELS]}: + ${a.name}, ${a.grams} g (${fmtInt((a.grams / 100) * a.kcal)} kcal)`
		),
		...remove.map(
			(r) =>
				`${WEEKDAYS[r.weekday - 1].slice(0, 3)} · ${MEAL_LABELS[r.type as keyof typeof MEAL_LABELS]}: − ${r.name}`
		)
	];
	return {
		kind: 'diet',
		payload: {
			days: d,
			add: add.map(({ meal, days, food_code, grams }) => ({ meal, days, food_code, grams })),
			remove: remove.map((r) => r.id)
		},
		lines
	};
}

function planItem(userId: number, id: number) {
	const row = db
		.prepare(
			`SELECT p.id, p.weekday, e.name FROM workout_plan_items p JOIN exercises e ON e.id = p.exercise_id
			 WHERE p.id = ? AND p.user_id = ?`
		)
		.get(id, userId) as { id: number; weekday: number; name: string } | undefined;
	need(row, 'Um exercício citado não está mais na rotina.');
	return row!;
}

function newExercise(a: unknown) {
	need(isObj(a), 'add inválido.');
	const o = a as Obj;
	const name = str(o.exercise).trim();
	need(name && name.length <= 60, 'exercise: nome de 1 a 60 letras.');
	need(Object.hasOwn(MUSCLE_GROUPS_LABELS, str(o.muscle_group)), 'muscle_group inválido.');
	return { exercise: name, muscle_group: str(o.muscle_group), sets: sets(o.sets) };
}

function routineDraft(userId: number, input: Obj): ProposalDraft {
	const add = list(input.add).map(newExercise);
	const remove = ids(input.remove).map((id) => planItem(userId, id));
	need(add.length || remove.length, 'Nada para mudar na rotina.');
	const d = add.length ? days(input.days) : [];
	const day = (w: number) => WEEKDAYS[w - 1].slice(0, 3);
	return {
		kind: 'routine',
		payload: {
			days: d,
			add,
			remove: remove.map((r) => r.id)
		},
		lines: [
			...add.map((a) => `${dayNames(d)}: + ${a.exercise}, ${setsText(a.sets)}`),
			...remove.map((r) => `${day(r.weekday)}: − ${r.name}`)
		]
	};
}

function mealLogDraft(userId: number, input: Obj): ProposalDraft {
	const date = dateArg(userId, input.date);
	const add = list(input.add).map((a) => {
		need(isObj(a), 'add inválido.');
		const food = foodOf(a as Obj);
		const grams = Number((a as Obj).grams);
		need(grams >= 1 && grams <= 2000, 'grams: de 1 a 2000.');
		return {
			food_code: food.code,
			grams: Math.round(grams),
			name: food.name,
			kcal: food.kcal ?? 0
		};
	});
	const meal = str(input.meal);
	need(!add.length || isMealType(meal), 'meal: breakfast, lunch, snack ou dinner.');
	const mine = new Map(dayItems(userId, date).map((i) => [i.id, i]));
	const remove = ids(input.remove).map((id) => {
		need(mine.has(id), 'Um item a tirar não está registrado nesse dia.');
		return mine.get(id)!;
	});
	need(add.length || remove.length, 'Nada para registrar.');
	const when = dateName(userId, date);
	return {
		kind: 'meal',
		payload: {
			date,
			meal: add.length ? meal : null,
			add: add.map(({ food_code, grams }) => ({ food_code, grams })),
			remove: remove.map((r) => r.id)
		},
		lines: [
			...add.map(
				(a) =>
					`${when} · ${MEAL_LABELS[meal as keyof typeof MEAL_LABELS]}: + ${a.name}, ${a.grams} g (${fmtInt((a.grams / 100) * a.kcal)} kcal)`
			),
			...remove.map((r) => `${when} · ${MEAL_LABELS[r.type]}: − ${r.name}`)
		]
	};
}

function weightLogDraft(userId: number, input: Obj): ProposalDraft {
	const date = dateArg(userId, input.date);
	const kg = Math.round(Number(input.weight_kg) * 10) / 10;
	need(kg >= 25 && kg <= 400, 'weight_kg: de 25 a 400.');
	const when = date === userToday(userId) ? 'de hoje' : `em ${dateName(userId, date)}`;
	return {
		kind: 'weight',
		payload: { date, weight_kg: kg },
		lines: [`Peso ${when}: ${fmtDec(kg)} kg`]
	};
}

function workoutLogDraft(userId: number, input: Obj): ProposalDraft {
	const date = dateArg(userId, input.date);
	const add = list(input.add).map(newExercise);
	need(add.length, 'Nada para registrar.');
	const when = dateName(userId, date);
	return {
		kind: 'workout',
		payload: { date, add },
		lines: add.map((a) => `${when}: ${a.exercise}, ${setsText(a.sets)}`)
	};
}

export const todayDataText = (userId: number) =>
	`Registrado hoje:\n${dayText(userId, userToday(userId))}`;

function foodOf(a: Obj) {
	const ref = str(a.food ?? a.food_code).trim();
	need(ref, 'Um alimento veio sem nome.');
	const food = getFood(ref.toUpperCase()) ?? getFood(searchFoods(ref, 1)[0]?.code ?? '');
	need(food && food.kcal != null, `"${ref}" não está no banco de alimentos do app.`);
	return food!;
}

const MIN_PROTEIN: Record<MealType, number> = { breakfast: 20, lunch: 20, snack: 0, dinner: 20 };
const SLICE_TOLERANCE = 1.1;

export type Portion = { food: Food; grams: number };
const kcalOf = (xs: Portion[]) => xs.reduce((t, x) => t + ((x.food.kcal ?? 0) * x.grams) / 100, 0);
const protOf = (xs: Portion[]) =>
	xs.reduce((t, x) => t + ((x.food.protein_g ?? 0) * x.grams) / 100, 0);
const to5 = (g: number) => Math.max(5, Math.round(g / 5) * 5);

export function fitMeal(
	items: Portion[],
	slice: number,
	minProtein: number,
	maxProtein = Infinity
) {
	const xs = items.map((x) => ({ ...x, grams: to5(x.grams) }));
	const density = (x: Portion) => (x.food.protein_g ?? 0) / Math.max(x.food.kcal ?? 0, 1);
	const best = xs.reduce<Portion | undefined>(
		(b, x) => ((x.food.protein_g ?? 0) > 0 && (!b || density(x) > density(b)) ? x : b),
		undefined
	);
	const missing = minProtein - protOf(xs);
	if (best && missing > 0)
		best.grams = Math.ceil((best.grams + (missing / best.food.protein_g!) * 100) / 5) * 5;
	const extra = protOf(xs) - maxProtein;
	if (best && extra > 0)
		best.grams = to5(Math.max(best.grams - (extra / best.food.protein_g!) * 100, 5));
	if (kcalOf(xs) > slice * SLICE_TOLERANCE) {
		const others = xs.filter((x) => x !== best);
		const room = slice - (best ? kcalOf([best]) : 0);
		const factor = others.length && room > 0 ? room / kcalOf(others) : 0;
		if (factor > 0) for (const x of others) x.grams = to5(x.grams * factor);
		if (kcalOf(xs) > slice * SLICE_TOLERANCE) {
			const all = slice / kcalOf(xs);
			for (const x of xs) x.grams = to5(x.grams * all);
		}
	}
	const notes: string[] = [];
	if (protOf(xs) < minProtein)
		notes.push(
			`Proteína abaixo de ${minProtein} g nesta refeição: inclua uma fonte de proteína (ovo, frango, carne, peixe, iogurte).`
		);
	return { items: xs, notes };
}

export type MealView = {
	meal: MealType;
	days: string;
	slice: number;
	kcal: number;
	p: number;
	c: number;
	f: number;
	items: { name: string; grams: number; kcal: number }[];
	notes: string[];
};

function mealView(
	days: number[],
	meal: MealType,
	xs: Portion[],
	slice: number,
	notes: string[]
): MealView {
	const sum = (k: 'carbs_g' | 'fat_g') =>
		xs.reduce((t, i) => t + ((i.food[k] ?? 0) * i.grams) / 100, 0);
	return {
		meal,
		days: dayNames(days),
		slice: Math.round(slice),
		kcal: Math.round(kcalOf(xs)),
		p: Math.round(protOf(xs)),
		c: Math.round(sum('carbs_g')),
		f: Math.round(sum('fat_g')),
		items: xs.map((x) => ({ name: x.food.name, grams: x.grams, kcal: Math.round(kcalOf([x])) })),
		notes
	};
}

function setDiet(userId: number, input: Obj) {
	const p = getProfile(userId);
	const weight = latestWeight(userId);
	need(p && weight !== undefined, 'Perfil incompleto.');
	const targets = profileMetrics(p!, weight!, userToday(userId)).targets;
	const seen = new Set<string>();
	const meals = list(input.meals).map((m) => {
		need(isObj(m) && isMealType(str(m.meal)), 'meal: breakfast, lunch, snack ou dinner.');
		const meal = str((m as Obj).meal) as MealType;
		const d = days(list((m as Obj).days).length ? (m as Obj).days : input.days);
		for (const day of d) {
			need(
				!seen.has(`${meal}${day}`),
				`${MEAL_LABELS[meal]} de ${WEEKDAYS[day - 1].toLowerCase()} veio duas vezes: para variar por dia, mande "days" em cada refeição.`
			);
			seen.add(`${meal}${day}`);
		}
		return {
			meal,
			days: d,
			items: list((m as Obj).items).map((a) => {
				need(isObj(a), 'Item de refeição inválido.');
				const grams = Number((a as Obj).grams);
				return { food: foodOf(a as Obj), grams: grams >= 1 && grams <= 1000 ? grams : 100 };
			})
		};
	});
	need(meals.length, 'Nenhuma refeição enviada.');
	const view: MealView[] = [];
	const add = meals.flatMap(({ meal, days: d, items }) => {
		if (!items.length) return [];
		const slice = targets.kcal * MEAL_SHARE[meal];
		const maxProtein = Math.max(40, targets.proteinG * MEAL_SHARE[meal] * 1.25);
		const fit = fitMeal(items, slice, MIN_PROTEIN[meal], maxProtein);
		view.push(mealView(d, meal, fit.items, slice, fit.notes));
		return fit.items.map((x) => ({ meal, days: d, food: x.food.code, grams: x.grams }));
	});
	const remove = meals.flatMap(({ meal, days: d }) =>
		d.flatMap((day) =>
			dietFor(userId, day)
				.filter((x) => x.type === meal)
				.map((x) => x.id)
		)
	);
	const draft = dietDraft(userId, { add, remove });
	draft.payload = { ...(draft.payload as Obj), view };
	return { draft, text: '' };
}

function setRoutine(userId: number, input: Obj) {
	const d = days(input.days);
	const add = list(input.exercises);
	const remove = d.flatMap((day) => planFor(userId, day).map((x) => x.id));
	return routineDraft(userId, { days: d, add, remove });
}

export type Answer = { reply: string; sources: string[]; actions: Obj[] };

export function parseAnswer(raw: string): Answer {
	const a = raw.indexOf('{');
	if (a < 0) return { reply: raw, sources: [], actions: [] };
	let o: unknown;
	try {
		o = JSON.parse(raw.slice(a, raw.lastIndexOf('}') + 1));
	} catch {
		throw new CoachError(CUT_OFF);
	}
	if (!isObj(o)) throw new CoachError(CUT_OFF);
	return {
		reply: str(o.reply),
		sources: list(o.sources)
			.map(str)
			.filter((s) => /^https?:\/\/\S+$/.test(s)),
		actions: list(o.actions).filter(isObj)
	};
}
const CUT_OFF = 'O coach não terminou a resposta. Tente de novo.';

export function foodItems(actions: Obj[]): Obj[] {
	return actions.flatMap((a) =>
		(a.type === 'set_diet'
			? list(a.meals).flatMap((m) => (isObj(m) ? list(m.items) : []))
			: a.type === 'log_meal'
				? list(a.items)
				: []
		).filter(isObj)
	);
}

const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'no', 'na']);
const PREP_ALIASES: Record<string, string> = { desfiado: 'cozido', desfiada: 'cozida' };
export function foodCandidates(name: string) {
	const words = searchName(name)
		.split(/\s+/)
		.filter((w) => w && !STOP_WORDS.has(w))
		.map((w) => PREP_ALIASES[w] ?? w);
	for (let n = words.length; n > 0; n--) {
		const rows = searchFoods(words.slice(0, n).join(' '), 6).filter((r) => r.kcal != null);
		if (rows.length) return rows;
	}
	return [];
}

export function pickText(asks: { name: string; options: { code: string; name: string }[] }[]) {
	return asks
		.map(
			(q, i) => `${i + 1}. "${q.name}": ${q.options.map((o) => `${o.code} ${o.name}`).join(' | ')}`
		)
		.join('\n');
}

export function dropMissingFoods(actions: Obj[]) {
	const found = (it: unknown) => isObj(it) && str(it.food) !== '';
	for (const a of actions) {
		if (a.type === 'log_meal') a.items = list(a.items).filter(found);
		if (a.type === 'set_diet')
			a.meals = list(a.meals).filter((m) => {
				if (!isObj(m) || !list(m.items).length) return true;
				m.items = list(m.items).filter(found);
				return list(m.items).length > 0;
			});
	}
}

const WRITES: Record<string, (userId: number, a: Obj) => { draft: ProposalDraft; text?: string }> =
	{
		set_diet: setDiet,
		set_routine: (u, a) => ({ draft: setRoutine(u, a) }),
		log_meal: (u, a) => ({ draft: mealLogDraft(u, { ...a, add: a.items, remove: a.remove_ids }) }),
		log_weight: (u, a) => ({ draft: weightLogDraft(u, a) }),
		log_workout: (u, a) => ({ draft: workoutLogDraft(u, { ...a, add: a.exercises }) }),
		update_profile: (u, a) => ({ draft: profileDraft(u, a) })
	};

const PLANS = new Set(['set_diet', 'set_routine', 'update_profile']);

export type Change = { draft: ProposalDraft; undo?: Undo };

export function runActions(userId: number, actions: Obj[], changes: Change[]) {
	const texts: string[] = [];
	const failed: string[] = [];
	for (const a of actions)
		try {
			tx(() => {
				need(Object.hasOwn(WRITES, str(a.type)), `Ação desconhecida: ${str(a.type) || '?'}.`);
				const w = WRITES[str(a.type)](userId, a);
				changes.push({
					draft: w.draft,
					undo: PLANS.has(str(a.type)) ? undefined : applyDraft(userId, w.draft)
				});
				if (w.text) texts.push(w.text);
			});
		} catch (err) {
			if (!(err instanceof Invalid)) throw err;
			failed.push(err.message);
		}
	return { texts, failed };
}

type Scope = { days?: number[]; date?: string };
type Row = Record<string, unknown> & { _rowid: number };
export type Undo = Scope & { before: Row[]; after: Row[] };

const SCOPE_SQL: Record<ProposalKind, (s: Scope) => [table: string, where: string]> = {
	diet: (s) => ['diet_items', `user_id = ? AND weekday IN (${s.days!.map(Number).join(',')})`],
	routine: (s) => [
		'workout_plan_items',
		`user_id = ? AND weekday IN (${s.days!.map(Number).join(',')})`
	],
	meal: () => ['meal_items', 'meal_id IN (SELECT id FROM meals WHERE user_id = ? AND date = ?)'],
	weight: () => ['weight_logs', 'user_id = ? AND date = ?'],
	workout: () => [
		'workout_sets',
		'workout_id IN (SELECT id FROM workouts WHERE user_id = ? AND date = ?)'
	],
	profile: () => ['profiles', 'user_id = ?']
};
function scopeRows(userId: number, kind: ProposalKind, s: Scope) {
	const [table, where] = SCOPE_SQL[kind](s);
	const args = s.date ? [userId, s.date] : [userId];
	return db
		.prepare(`SELECT rowid AS _rowid, * FROM ${table} WHERE ${where} ORDER BY rowid`)
		.all(...args) as Row[];
}
const weekdaysOf = (table: string, userId: number, rowIds: number[]) =>
	rowIds.length
		? (
				db
					.prepare(
						`SELECT DISTINCT weekday FROM ${table} WHERE user_id = ? AND id IN (${rowIds.map(Number).join(',')})`
					)
					.all(userId) as { weekday: number }[]
			).map((r) => r.weekday)
		: [];
function scopeOf(userId: number, d: ProposalDraft): Scope {
	const o = d.payload as Obj;
	if (d.kind === 'diet' || d.kind === 'routine') {
		const table = d.kind === 'diet' ? 'diet_items' : 'workout_plan_items';
		const touched = ids(o.remove);
		return {
			days: [...new Set([...list(o.days).map(Number), ...weekdaysOf(table, userId, touched)])]
		};
	}
	return d.kind === 'profile' ? {} : { date: String(o.date) };
}

const GONE = 'Um item não existe mais.';

function applyDraft(userId: number, d: ProposalDraft): Undo {
	const scope = scopeOf(userId, d);
	const before = scopeRows(userId, d.kind, scope);
	const o = d.payload as Obj;
	if (d.kind === 'profile') {
		saveProfile(mergedProfile(userId, o).next);
	} else if (d.kind === 'diet') {
		for (const r of ids(o.remove)) need(deleteDietItem(userId, r), GONE);
		for (const a of list(o.add) as {
			meal: MealType;
			days: number[];
			food_code: string;
			grams: number;
		}[])
			for (const day of days(a.days))
				addDietItem(userId, day, a.meal, a.food_code, { grams: a.grams, unit: null, qty: null });
	} else if (d.kind === 'meal') {
		for (const r of ids(o.remove)) need(deleteItem(userId, r), GONE);
		for (const a of list(o.add) as { food_code: string; grams: number }[])
			addMealItem(userId, String(o.date), o.meal as MealType, a.food_code, {
				grams: a.grams,
				unit: null,
				qty: null
			});
	} else if (d.kind === 'weight') {
		logWeight(userId, String(o.date), Number(o.weight_kg));
	} else if (d.kind === 'workout') {
		for (const a of list(o.add) as { exercise: string; muscle_group: string; sets: unknown }[]) {
			const ex = exerciseByName(userId, a.exercise, a.muscle_group);
			need(!('error' in ex), 'error' in ex ? ex.error : '');
			for (const st of sets(a.sets))
				addDaySet(userId, String(o.date), (ex as { id: number }).id, st.reps, st.load_kg);
		}
	} else {
		for (const r of ids(o.remove)) need(deletePlanItem(userId, r), GONE);
		for (const a of list(o.add) as { exercise: string; muscle_group: string; sets: unknown }[]) {
			const ex = exerciseByName(userId, a.exercise, a.muscle_group);
			need(!('error' in ex), 'error' in ex ? ex.error : '');
			for (const day of days(o.days))
				addPlanItem(userId, day, (ex as { id: number }).id, sets(a.sets));
		}
	}
	return { ...scope, before, after: scopeRows(userId, d.kind, scope) };
}

export function saveChanges(userId: number, messageId: number, changes: Change[]) {
	if (changes.some((c) => !c.undo))
		db.prepare(
			"UPDATE ai_proposals SET status = 'dismissed' WHERE user_id = ? AND status = 'pending'"
		).run(userId);
	const ins = db.prepare(
		`INSERT INTO ai_proposals (user_id, message_id, kind, payload, lines, status, undo)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`
	);
	for (const { draft: d, undo } of changes)
		ins.run(
			userId,
			messageId,
			d.kind,
			JSON.stringify(d.payload),
			JSON.stringify(d.lines),
			undo ? 'applied' : 'pending',
			undo ? JSON.stringify(undo) : null
		);
}

export function listProposals(userId: number, fromMessage = 0): Proposal[] {
	return (
		db
			.prepare(
				`SELECT id, message_id, kind, payload, lines, status FROM ai_proposals
				 WHERE user_id = ? AND message_id >= ? ORDER BY id`
			)
			.all(userId, fromMessage) as (Proposal & { payload: string; lines: string })[]
	).map((r) => ({
		...r,
		payload: JSON.parse(r.payload) as unknown,
		lines: JSON.parse(r.lines) as string[]
	}));
}

export function lastPending(userId: number): Proposal[] {
	const last = db
		.prepare(
			"SELECT id FROM ai_messages WHERE user_id = ? AND role = 'assistant' ORDER BY id DESC LIMIT 1"
		)
		.get(userId) as { id: number } | undefined;
	return last
		? listProposals(userId, last.id).filter(
				(p) => p.message_id === last.id && p.status === 'pending'
			)
		: [];
}

export function applyProposal(userId: number, id: number): { error?: string } {
	const p = listProposals(userId).find((x) => x.id === id);
	if (p?.status !== 'pending') return { error: 'Essa proposta já foi resolvida.' };
	try {
		tx(() => {
			const undo = applyDraft(userId, p);
			db.prepare("UPDATE ai_proposals SET status = 'applied', undo = ? WHERE id = ?").run(
				JSON.stringify(undo),
				id
			);
		});
		return {};
	} catch (err) {
		if (!(err instanceof Invalid)) throw err;
		return { error: `Não deu para aplicar: ${err.message} Peça de novo ao coach.` };
	}
}

export function dismissProposal(userId: number, id: number) {
	return db
		.prepare(
			"UPDATE ai_proposals SET status = 'dismissed' WHERE id = ? AND user_id = ? AND status = 'pending'"
		)
		.run(id, userId).changes;
}

export function undoProposal(userId: number, id: number): { error?: string } {
	const row = db
		.prepare(
			"SELECT kind, undo FROM ai_proposals WHERE id = ? AND user_id = ? AND status = 'applied'"
		)
		.get(id, userId) as { kind: ProposalKind; undo: string | null } | undefined;
	if (!row?.undo) return { error: 'Essa mudança já foi desfeita.' };
	const u = JSON.parse(row.undo) as Undo;
	const [table] = SCOPE_SQL[row.kind](u);
	return tx(() => {
		if (JSON.stringify(scopeRows(userId, row.kind, u)) !== JSON.stringify(u.after))
			return { error: 'Isso foi alterado depois; ajuste direto na tela.' };
		const before = new Map(u.before.map((r) => [r._rowid, r]));
		const after = new Map(u.after.map((r) => [r._rowid, r]));
		for (const id of after.keys())
			if (!before.has(id)) db.prepare(`DELETE FROM ${table} WHERE rowid = ?`).run(id);
		for (const [id, row] of before) {
			const r: Record<string, unknown> = { ...row };
			delete r._rowid;
			const cols = Object.keys(r);
			const vals = Object.values(r) as SQLInputValue[];
			if (!after.has(id))
				db.prepare(
					`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`
				).run(...vals);
			else if (JSON.stringify(after.get(id)) !== JSON.stringify(before.get(id)))
				db.prepare(
					`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE rowid = ?`
				).run(...vals, id);
		}
		db.prepare("UPDATE ai_proposals SET status = 'undone' WHERE id = ?").run(id);
		return {};
	});
}
