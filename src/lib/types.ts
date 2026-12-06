import type { ActivityEntry, DailyActivity } from './activity.ts';

export type Sex = 'M' | 'F';

export type Goal = 'lose' | 'maintain' | 'gain' | 'recomp' | 'performance';
export type GoalPace = 'slow' | 'moderate' | 'fast';

export type Profile = {
	user_id: number;
	name: string;
	sex: Sex;
	birth_date: string;
	height_cm: number;
	daily_activity: DailyActivity;
	activities: ActivityEntry[];
	goal: Goal;
	goal_pace: GoalPace;
	target_weight_kg: number | null;
	timezone: string;
	kcal_override: number | null;
};

export type Targets = {
	kcal: number;
	proteinG: number;
	carbsG: number;
	fatG: number;
	satFatMaxG: number;
	fiberMinG: number;
	sodiumMaxMg: number;
};

export const GOAL_LABELS: Record<Goal, string> = {
	lose: 'Perder gordura',
	maintain: 'Manter o peso',
	gain: 'Ganhar massa muscular',
	recomp: 'Recomposição corporal',
	performance: 'Desempenho no esporte'
};

export const GOAL_PLAN: Record<Goal, string> = {
	lose: 'Déficit de calorias no ritmo que você escolher e proteína alta (2 g/kg) para perder gordura sem perder músculo.',
	maintain: 'Comer o que você gasta, com proteína de 1,6 g/kg, para manter o peso com saúde.',
	gain: 'Pequeno excesso de calorias e proteína de 1,8 g/kg, com treino de força, para ganhar músculo com pouca gordura.',
	recomp:
		'Perder gordura e ganhar músculo ao mesmo tempo: déficit leve (−10 %), proteína alta (2,2 g/kg) e treino de força. O peso muda pouco; a cintura e a força contam mais.',
	performance:
		'Calorias para treinar e competir bem, sem déficit, com proteína de 1,8 g/kg e carboidrato suficiente.'
};

export const WANTS = {
	lose: 'Perder gordura',
	gain: 'Ganhar massa muscular',
	performance: 'Melhorar no meu esporte',
	health: 'Manter o peso e cuidar da saúde'
} as const;
export type Want = keyof typeof WANTS;

export function goalFromWants(wants: readonly string[]): Goal | null {
	const w = new Set(wants);
	if (w.has('lose') && w.has('gain')) return 'recomp';
	if (w.has('lose')) return 'lose';
	if (w.has('gain')) return 'gain';
	if (w.has('performance')) return 'performance';
	if (w.has('health')) return 'maintain';
	return null;
}

export function wantsFromGoal(goal: Goal | undefined): Want[] {
	if (goal === 'recomp') return ['lose', 'gain'];
	if (goal === 'maintain') return ['health'];
	return goal ? [goal] : [];
}

export const PACE_LABELS: Record<GoalPace, string> = {
	slow: 'Leve',
	moderate: 'Moderado',
	fast: 'Acelerado'
};
