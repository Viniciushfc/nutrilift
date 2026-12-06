export const MUSCLE_GROUPS_LABELS: Record<string, string> = {
	peito: 'Peito',
	costas: 'Costas',
	pernas: 'Pernas',
	ombros: 'Ombros',
	braços: 'Braços',
	core: 'Core',
	cardio: 'Cardio'
};

export type DaySet = {
	id: number;
	exercise_id: number;
	name: string;
	set_number: number;
	reps: number;
	load_kg: number;
	plan_item_id: number | null;
};

export function groupsTitle(groups: string[]) {
	const names = [...new Set(groups)].map((g) => (MUSCLE_GROUPS_LABELS[g] ?? g).toLowerCase());
	const text =
		names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : (names[0] ?? '');
	return text.charAt(0).toUpperCase() + text.slice(1);
}
