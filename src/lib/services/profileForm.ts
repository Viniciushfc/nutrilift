import type { Goal, GoalPace, Profile, Sex } from '#lib/types.ts';
import { GOAL_LABELS, PACE_LABELS, goalFromWants } from '#lib/types.ts';
import {
	DAILY_LABELS,
	INTENSITY_LABELS,
	MODALITIES,
	type ActivityEntry,
	type DailyActivity,
	type Intensity,
	type Modality
} from '#lib/activity.ts';
import { ageOn } from './metrics.ts';
import { isIsoDate, isValidTimeZone } from '#lib/utils/dates.ts';
import { field } from '#lib/utils/form.ts';

export type ProfileInput = Omit<Profile, 'user_id'> & { weight_kg: number };
export type FieldErrors = Partial<Record<keyof ProfileInput, string>>;

const num = (v: string) => Number(v.replace(',', '.'));
const MAX_ACTIVITIES = 10;

export function validateProfile(p: ProfileInput, today: string): FieldErrors {
	const errors: FieldErrors = {};
	if (!p.name || p.name.length > 80) errors.name = 'Informe seu nome (até 80 caracteres).';
	if (p.sex !== 'M' && p.sex !== 'F') errors.sex = 'Escolha uma opção.';
	if (!isIsoDate(p.birth_date)) errors.birth_date = 'Informe uma data válida.';
	else {
		const age = ageOn(p.birth_date, today);
		if (age < 13 || age > 100) errors.birth_date = 'O app é para pessoas de 13 a 100 anos.';
	}
	if (!(p.height_cm >= 100 && p.height_cm <= 250)) errors.height_cm = 'Altura entre 100 e 250 cm.';
	if (!(p.weight_kg >= 25 && p.weight_kg <= 400)) errors.weight_kg = 'Peso entre 25 e 400 kg.';
	if (!Object.hasOwn(DAILY_LABELS, p.daily_activity))
		errors.daily_activity = 'Escolha como é seu dia a dia.';
	if (!Array.isArray(p.activities) || p.activities.length > MAX_ACTIVITIES)
		errors.activities = `Até ${MAX_ACTIVITIES} exercícios.`;
	else if (!p.activities.every(validActivity))
		errors.activities =
			'Confira os exercícios: de 1 a 14 vezes por semana e de 10 a 300 minutos cada.';
	if (!Object.hasOwn(GOAL_LABELS, p.goal)) errors.goal = 'Marque o que você quer.';
	if (!Object.hasOwn(PACE_LABELS, p.goal_pace)) errors.goal_pace = 'Escolha o ritmo.';
	const t = p.target_weight_kg;
	if (t != null) {
		if (!(t >= 25 && t <= 400)) errors.target_weight_kg = 'Peso-alvo entre 25 e 400 kg.';
		else if (p.goal === 'lose' && t >= p.weight_kg)
			errors.target_weight_kg = 'Para perder gordura, o peso-alvo precisa ser menor que o atual.';
		else if (p.goal === 'gain' && t <= p.weight_kg)
			errors.target_weight_kg = 'Para ganhar massa, o peso-alvo precisa ser maior que o atual.';
	}
	const k = p.kcal_override;
	if (k !== null && !(Number.isInteger(k) && k >= 800 && k <= 6000))
		errors.kcal_override = 'Meta manual entre 800 e 6000 kcal, ou deixe em branco.';
	return errors;
}

function validActivity(e: ActivityEntry) {
	return (
		Object.hasOwn(MODALITIES, e?.modality) &&
		Object.hasOwn(INTENSITY_LABELS, e.intensity) &&
		Number.isInteger(e.per_week) &&
		e.per_week >= 1 &&
		e.per_week <= 14 &&
		Number.isInteger(e.minutes) &&
		e.minutes >= 10 &&
		e.minutes <= 300
	);
}

function readActivities(form: FormData): ActivityEntry[] {
	const mods = form.getAll('ex_modality').map(String);
	const weeks = form.getAll('ex_per_week').map(String);
	const mins = form.getAll('ex_minutes').map(String);
	const ints = form.getAll('ex_intensity').map(String);
	return mods.flatMap((m, i) =>
		m
			? [
					{
						modality: m as Modality,
						per_week: num(weeks[i] ?? ''),
						minutes: num(mins[i] ?? ''),
						intensity: (ints[i] || 'moderate') as Intensity
					}
				]
			: []
	);
}

export function parseProfileForm(
	form: FormData,
	today: string
): { data: ProfileInput; errors?: FieldErrors } {
	const optional = (name: string) => {
		const raw = field(form, name).trim();
		return raw ? num(raw) : null;
	};
	const tz = field(form, 'timezone');
	const override = optional('kcal_override');
	const data: ProfileInput = {
		name: field(form, 'name').trim(),
		sex: field(form, 'sex') as Sex,
		birth_date: field(form, 'birth_date'),
		height_cm: num(field(form, 'height_cm')),
		weight_kg: num(field(form, 'weight_kg')),
		daily_activity: field(form, 'daily_activity') as DailyActivity,
		activities: readActivities(form),
		goal: (goalFromWants(form.getAll('want').map(String)) ?? '') as Goal,
		goal_pace: (field(form, 'goal_pace') || 'moderate') as GoalPace,
		target_weight_kg: optional('target_weight_kg'),
		timezone: isValidTimeZone(tz) ? tz : 'America/Sao_Paulo',
		kcal_override: override === null ? null : Math.round(override)
	};
	const errors = validateProfile(data, today);
	return Object.keys(errors).length ? { data, errors } : { data };
}
