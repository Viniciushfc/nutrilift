import { field } from '#lib/utils/form.ts';
import type { DaySet } from '#lib/workouts.ts';

type Set = { exercise_id: number; reps: number; load_kg: number; plan_item_id: number | null };

export function dayTraining<P extends { id: number }, S extends Set>(plan: P[], sets: S[]) {
	const ids = new Set(plan.map((p) => p.id));
	const loose = sets.filter((s) => s.plan_item_id == null || !ids.has(s.plan_item_id));
	const planned = plan.map((p) => ({ plan: p, sets: sets.filter((s) => s.plan_item_id === p.id) }));
	return {
		planned,
		extras: [...new Set(loose.map((s) => s.exercise_id))].map((id) => ({
			exercise_id: id,
			sets: loose.filter((s) => s.exercise_id === id)
		})),
		done: planned.filter((p) => p.sets.length).length,
		volume: sets.reduce((t, s) => t + s.reps * s.load_kg, 0)
	};
}

export type PlanSet = { reps: number; load_kg: number };

export const planVolume = (plan: { sets: PlanSet[] }[]) =>
	plan.reduce((t, p) => t + p.sets.reduce((v, s) => v + s.reps * s.load_kg, 0), 0);

export function setsSummary(sets: PlanSet[]) {
	const reps = new Set(sets.map((s) => s.reps));
	const loads = sets.map((s) => s.load_kg);
	const [min, max] = [Math.min(...loads), Math.max(...loads)];
	const kg = (v: number) => String(v).replace('.', ',');
	return {
		main: reps.size === 1 ? `${sets.length} × ${sets[0].reps}` : `${sets.length} séries`,
		load: !max ? '' : min === max ? `${kg(max)} kg` : `${kg(min)}–${kg(max)} kg`
	};
}

export function setsText(sets: PlanSet[]) {
	const kg = (v: number) => String(v).replace('.', ',');
	const same = sets.every((s) => s.reps === sets[0].reps && s.load_kg === sets[0].load_kg);
	if (same) {
		const { reps, load_kg } = sets[0];
		return `${sets.length} × ${reps}${load_kg ? ` · ${kg(load_kg)} kg` : ''}`;
	}
	return sets.map((s) => `${s.reps} × ${kg(s.load_kg)}`).join(' · ');
}

export function readSet(repsText: string, loadText: string): PlanSet | { error: string } {
	const reps = Number(repsText);
	const load_kg = Number(loadText.replace(',', '.') || '0');
	if (!(Number.isInteger(reps) && reps >= 1 && reps <= 1000))
		return { error: 'Repetições: número inteiro de 1 a 1000.' };
	if (!(load_kg >= 0 && load_kg <= 1000)) return { error: 'Carga entre 0 e 1000 kg.' };
	return { reps, load_kg };
}

export function readPlanSets(form: FormData): PlanSet[] | { error: string } {
	const reps = form.getAll('reps').map(String);
	const loads = form.getAll('load_kg').map(String);
	const n = form.has('sets') ? Number(field(form, 'sets')) : reps.length;
	if (!(Number.isInteger(n) && n >= 1 && n <= 20))
		return { error: 'Séries: número inteiro de 1 a 20.' };
	const sets: PlanSet[] = [];
	for (let i = 0; i < n; i++) {
		const j = Math.min(i, reps.length - 1);
		const set = readSet(reps[j] ?? '', loads[j] ?? '');
		if ('error' in set) return set;
		sets.push(set);
	}
	return sets;
}

export function applyPlanChecks(
	plan: { id: number; exercise_id: number; name: string; sets: PlanSet[] }[],
	sets: DaySet[],
	checks: Map<number, boolean>
): DaySet[] {
	const has = new Set(sets.map((s) => s.plan_item_id));
	return [
		...sets.filter((s) => s.plan_item_id == null || checks.get(s.plan_item_id) !== false),
		...plan
			.filter((p) => checks.get(p.id) && !has.has(p.id))
			.flatMap((p) =>
				p.sets.map((s, i) => ({
					id: -(p.id * 100 + i),
					exercise_id: p.exercise_id,
					name: p.name,
					set_number: i + 1,
					reps: s.reps,
					load_kg: s.load_kg,
					plan_item_id: p.id
				}))
			)
	];
}

export function applyAdds(
	sets: DaySet[],
	adds: Record<string, string>[],
	exercises: { id: number; name: string }[]
): DaySet[] {
	const out = [...sets];
	const newNames: string[] = [];
	const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
	adds.forEach((f, i) => {
		const t = readSet(f.reps ?? '', f.load_kg ?? '');
		const typed = (f.exercise_name ?? '').trim().replace(/\s+/g, ' ');
		const known =
			f.exercise === 'new'
				? exercises.find((e) => same(e.name, typed))
				: exercises.find((e) => String(e.id) === f.exercise);
		if ('error' in t || (!known && (f.exercise !== 'new' || !typed))) return;
		let n = newNames.findIndex((x) => same(x, typed));
		if (!known && n < 0) n = newNames.push(typed) - 1;
		const exercise_id = known?.id ?? -1 - n;
		out.push({
			id: -1e9 - i,
			exercise_id,
			name: known?.name ?? newNames[n],
			set_number: out.filter((s) => s.exercise_id === exercise_id).length + 1,
			reps: t.reps,
			load_kg: t.load_kg,
			plan_item_id: null
		});
	});
	return out;
}
