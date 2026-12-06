export type DailyActivity = 'sitting' | 'standing' | 'manual';
export type Intensity = 'light' | 'moderate' | 'vigorous';
export type Modality =
	| 'strength'
	| 'running'
	| 'walking'
	| 'cycling'
	| 'swimming'
	| 'team_sports'
	| 'racket'
	| 'martial_arts'
	| 'hiit'
	| 'dance'
	| 'yoga_pilates'
	| 'other';

export type ActivityEntry = {
	modality: Modality;
	per_week: number;
	minutes: number;
	intensity: Intensity;
};

export const DAILY_LABELS: Record<DailyActivity, string> = {
	sitting: 'Sentado a maior parte do dia',
	standing: 'Em pé ou andando bastante',
	manual: 'Trabalho braçal ou pesado'
};

export const DAILY_FACTOR: Record<DailyActivity, number> = {
	sitting: 1.4,
	standing: 1.55,
	manual: 1.75
};

export const INTENSITY_LABELS: Record<Intensity, string> = {
	light: 'Leve',
	moderate: 'Moderada',
	vigorous: 'Intensa'
};

export const MODALITIES: Record<Modality, { label: string; met: [number, number, number] }> = {
	strength: { label: 'Musculação', met: [3.5, 5.0, 6.0] },
	running: { label: 'Corrida', met: [7.5, 9.3, 10.5] },
	walking: { label: 'Caminhada', met: [3.5, 4.8, 5.5] },
	cycling: { label: 'Ciclismo ou bike', met: [4.0, 7.0, 10.0] },
	swimming: { label: 'Natação', met: [5.3, 5.8, 9.8] },
	team_sports: { label: 'Futebol, vôlei, basquete', met: [4.0, 7.0, 9.5] },
	racket: { label: 'Tênis, beach tennis, padel', met: [4.5, 6.8, 8.0] },
	martial_arts: { label: 'Lutas', met: [5.3, 7.3, 10.3] },
	hiit: { label: 'Funcional, HIIT, crossfit', met: [3.5, 5.0, 7.5] },
	dance: { label: 'Dança', met: [3.8, 4.8, 8.0] },
	yoga_pilates: { label: 'Yoga ou pilates', met: [2.3, 2.8, 3.8] },
	other: { label: 'Outra atividade', met: [2.5, 4.5, 7.5] }
};

const IDX: Record<Intensity, number> = { light: 0, moderate: 1, vigorous: 2 };

export function exerciseKcalPerDay(entries: ActivityEntry[], weightKg: number): number {
	let weekly = 0;
	for (const e of entries) {
		const met = MODALITIES[e.modality].met[IDX[e.intensity]];
		weekly += e.per_week * (e.minutes / 60) * (met - 1) * weightKg;
	}
	return weekly / 7;
}

export const activityText = (e: ActivityEntry) =>
	`${MODALITIES[e.modality].label} ${e.per_week}×/sem, ${e.minutes} min, ${INTENSITY_LABELS[e.intensity].toLowerCase()}`;
