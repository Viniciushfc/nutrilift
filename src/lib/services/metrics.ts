import type { Goal, GoalPace, Sex, Targets } from '#lib/types.ts';
import {
	DAILY_FACTOR,
	exerciseKcalPerDay,
	type ActivityEntry,
	type DailyActivity
} from '#lib/activity.ts';

const LOSS_PCT_PER_WEEK: Record<GoalPace, number> = { slow: 0.005, moderate: 0.0075, fast: 0.01 };
const GAIN_SURPLUS: Record<GoalPace, number> = { slow: 150, moderate: 300, fast: 500 };
const KCAL_PER_KG = 7700;
const RECOMP_FACTOR = 0.9;
const PROTEIN_PER_KG: Record<Goal, number> = {
	lose: 2.0,
	maintain: 1.6,
	gain: 1.8,
	recomp: 2.2,
	performance: 1.8
};

export function ageOn(birthDate: string, refDate: string): number {
	const [by, bm, bd] = birthDate.split('-').map(Number);
	const [ry, rm, rd] = refDate.split('-').map(Number);
	return ry - by - (rm < bm || (rm === bm && rd < bd) ? 1 : 0);
}

export function bmi(weightKg: number, heightCm: number): number {
	const m = heightCm / 100;
	return weightKg / (m * m);
}

export function bmiCategory(value: number): string {
	if (value < 18.5) return 'Abaixo do peso';
	if (value < 25) return 'Peso normal';
	if (value < 30) return 'Sobrepeso';
	return 'Obesidade';
}

export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
	return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'M' ? 5 : -161);
}

export function energy(
	bmrValue: number,
	daily: DailyActivity,
	activities: ActivityEntry[],
	weightKg: number
) {
	const base = bmrValue * DAILY_FACTOR[daily];
	const exercise = exerciseKcalPerDay(activities, weightKg);
	return { daily: base - bmrValue, exercise, tdee: base + exercise };
}

export function goalDelta(goal: Goal, pace: GoalPace, weightKg: number, tdeeValue: number) {
	if (goal === 'lose') return -((weightKg * LOSS_PCT_PER_WEEK[pace] * KCAL_PER_KG) / 7);
	if (goal === 'gain') return GAIN_SURPLUS[pace];
	if (goal === 'recomp') return tdeeValue * (RECOMP_FACTOR - 1);
	return 0;
}

export function weeksToTarget(weightKg: number, targetKg: number | null, kcalDelta: number) {
	if (targetKg == null || !kcalDelta) return null;
	const kgPerWeek = (kcalDelta * 7) / KCAL_PER_KG;
	const weeks = (targetKg - weightKg) / kgPerWeek;
	return weeks > 0 ? Math.max(1, Math.round(weeks)) : null;
}

export function targets(input: {
	sex: Sex;
	weightKg: number;
	bmr: number;
	tdee: number;
	goal: Goal;
	pace?: GoalPace;
	kcalOverride?: number | null;
}): Targets {
	const delta = goalDelta(input.goal, input.pace ?? 'moderate', input.weightKg, input.tdee);
	const kcal = Math.round(input.kcalOverride ?? Math.max(input.tdee + delta, input.bmr));
	const proteinG = Math.round(input.weightKg * PROTEIN_PER_KG[input.goal]);
	const fatG = Math.round((kcal * 0.25) / 9);
	const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
	return {
		kcal,
		proteinG,
		carbsG,
		fatG,
		satFatMaxG: Math.round((kcal * 0.1) / 9),
		fiberMinG: input.sex === 'M' ? 38 : 25,
		sodiumMaxMg: 2000
	};
}

export function profileMetrics(
	p: {
		sex: Sex;
		birth_date: string;
		height_cm: number;
		daily_activity: DailyActivity;
		activities: ActivityEntry[];
		goal: Goal;
		goal_pace: GoalPace;
		target_weight_kg: number | null;
		kcal_override: number | null;
	},
	weightKg: number,
	today: string
) {
	const age = ageOn(p.birth_date, today);
	const bmrValue = bmr(p.sex, weightKg, p.height_cm, age);
	const e = energy(bmrValue, p.daily_activity, p.activities, weightKg);
	const tdeeValue = e.tdee;
	const bmiValue = bmi(weightKg, p.height_cm);
	const t = targets({
		sex: p.sex,
		weightKg,
		bmr: bmrValue,
		tdee: tdeeValue,
		goal: p.goal,
		pace: p.goal_pace,
		kcalOverride: p.kcal_override
	});
	return {
		age,
		weightKg,
		bmi: bmiValue,
		bmiCategory: bmiCategory(bmiValue),
		bmr: Math.round(bmrValue),
		tdee: Math.round(tdeeValue),
		dailyKcal: Math.round(e.daily),
		exerciseKcal: Math.round(e.exercise),
		targets: t,
		weeksToTarget: weeksToTarget(weightKg, p.target_weight_kg, t.kcal - tdeeValue)
	};
}
