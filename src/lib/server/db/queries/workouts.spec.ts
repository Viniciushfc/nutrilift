import { describe, expect, it } from 'vitest';
import { createUser, deleteUser } from './users.ts';
import {
	addSet,
	deleteSet,
	deleteWorkout,
	getWorkout,
	listExercises,
	listWorkouts,
	pickExercise,
	personalRecords,
	volumeByGroup
} from './workouts.ts';
import {
	addDaySet,
	addPlanItem,
	checkPlanItem,
	copyPlan,
	daySets,
	deletePlanItem,
	planFor,
	planWeek,
	uncheckPlanItem,
	updateDaySet,
	updatePlanItem
} from './workoutPlan.ts';

describe('treinos (banco em memória)', () => {
	const ex = (name: string) => listExercises(0).find((e) => e.name === name)!.id;

	it('série reenviada com o mesmo client_id não duplica', () => {
		const a = createUser('reenvio@teste.com', 'x')!;
		const supino = ex('Supino reto com barra');
		addDaySet(a, '2026-12-05', supino, 10, 60, 'abc');
		addDaySet(a, '2026-12-05', supino, 10, 60, 'abc');
		addDaySet(a, '2026-12-05', supino, 10, 60);
		expect(daySets(a, '2026-12-05').map((s) => s.set_number)).toEqual([1, 2]);
		deleteUser(a);
	});

	it('registra séries, soma volume por grupo e acha o PR', () => {
		expect(listExercises(0).length).toBeGreaterThanOrEqual(40);
		const a = createUser('treino@teste.com', 'x')!;
		const b = createUser('treino2@teste.com', 'x')!;
		const supino = ex('Supino reto com barra');
		const agacha = ex('Agachamento livre');

		addDaySet(a, '2026-12-01', supino, 10, 60);
		const w1 = listWorkouts(a)[0].id;
		expect(deleteSet(a, getWorkout(a, w1)!.sets[0].id)).toBe(1);
		expect(listWorkouts(a)).toEqual([]);
		expect(addSet(a, w1, supino, 10, 60)).toBe(true);
		expect(addSet(a, w1, supino, 8, 70)).toBe(true);
		expect(addSet(a, w1, agacha, 5, 100)).toBe(true);
		expect(addSet(b, w1, supino, 1, 999)).toBe(false);
		expect(getWorkout(a, w1)!.sets.map((s) => s.set_number)).toEqual([1, 2, 1]);
		expect(getWorkout(b, w1)).toBeUndefined();

		addDaySet(a, '2026-12-03', supino, 10, 60);
		const w2 = listWorkouts(a)[0].id;
		addSet(a, w2, supino, 8, 70);
		addSet(a, w2, agacha, 5, 100);
		expect(getWorkout(a, w2)!.sets.map((s) => [s.reps, s.load_kg])).toEqual([
			[10, 60],
			[8, 70],
			[5, 100]
		]);

		expect(volumeByGroup(a, '2026-11-30', '2026-12-06')).toEqual([
			{ muscle_group: 'peito', volume: 2320, sets: 4 },
			{ muscle_group: 'pernas', volume: 1000, sets: 2 }
		]);
		expect(personalRecords(a).find((p) => p.name === 'Supino reto com barra')).toEqual({
			name: 'Supino reto com barra',
			load_kg: 70,
			reps: 8,
			date: '2026-12-01'
		});
		expect(listWorkouts(a)[0]).toMatchObject({ id: w2, sets: 3, volume: 1660 });

		const setId = getWorkout(a, w2)!.sets[0].id;
		expect(deleteSet(b, setId)).toBe(0);
		expect(deleteSet(a, setId)).toBe(1);
		expect(deleteWorkout(b, w2)).toBe(0);
		expect(deleteWorkout(a, w2)).toBe(1);
	});

	it('plano: marcar cria as séries do plano uma vez só; extra entra só no dia; copiar mantém marcação', () => {
		const a = createUser('plano@teste.com', 'x')!;
		const b = createUser('plano2@teste.com', 'x')!;
		const FRI = 5;
		const pyramid = [
			{ reps: 12, load_kg: 40 },
			{ reps: 10, load_kg: 50 },
			{ reps: 8, load_kg: 60 }
		];
		addPlanItem(a, FRI, ex('Supino reto com barra'), [{ reps: 10, load_kg: 60 }]);
		const [supino] = planFor(a, FRI);
		expect(updatePlanItem(b, supino.id, pyramid)).toBe(0);
		expect(updatePlanItem(a, supino.id, pyramid)).toBe(1);
		expect(planFor(a, FRI)[0]).toMatchObject({ name: 'Supino reto com barra', sets: pyramid });
		const week = planWeek(a);
		expect(week.map((d) => d.length)).toEqual([0, 0, 0, 0, 1, 0, 0]);
		expect(week[4][0]).toEqual(planFor(a, FRI)[0]);
		expect(planWeek(b).flat()).toEqual([]);

		expect(checkPlanItem(a, '2026-12-03', 4, supino.id)).toBe(false);
		expect(checkPlanItem(b, '2026-12-04', FRI, supino.id)).toBe(false);
		expect(checkPlanItem(a, '2026-12-04', FRI, supino.id)).toBe(true);
		expect(checkPlanItem(a, '2026-12-04', FRI, supino.id)).toBe(true);
		expect(daySets(a, '2026-12-04').map((s) => [s.set_number, s.reps, s.load_kg])).toEqual([
			[1, 12, 40],
			[2, 10, 50],
			[3, 8, 60]
		]);
		const third = daySets(a, '2026-12-04')[2].id;
		expect(updateDaySet(b, third, { reps: 1, load_kg: 999 })).toBe(0);
		expect(updateDaySet(a, third, { reps: 6, load_kg: 62.5 })).toBe(1);
		expect(daySets(a, '2026-12-04')[2]).toMatchObject({ reps: 6, load_kg: 62.5 });
		addDaySet(a, '2026-12-04', ex('Supino reto com barra'), 8, 60);
		expect(daySets(a, '2026-12-04').at(-1)).toMatchObject({ set_number: 4, plan_item_id: null });
		expect(volumeByGroup(a, '2026-12-04', '2026-12-04')[0].volume).toBe(480 + 500 + 375 + 480);

		expect(uncheckPlanItem(b, '2026-12-04', supino.id)).toBe(0);
		expect(uncheckPlanItem(a, '2026-12-04', supino.id)).toBe(3);
		expect(daySets(a, '2026-12-04')).toHaveLength(1);

		checkPlanItem(a, '2026-12-04', FRI, supino.id);
		copyPlan(a, 1, [FRI]);
		expect(planFor(a, FRI)).toEqual([]);
		expect(daySets(a, '2026-12-04').every((s) => s.plan_item_id == null)).toBe(true);

		addPlanItem(a, 1, ex('Supino reto com barra'), [
			{ reps: 5, load_kg: 80 },
			{ reps: 5, load_kg: 80 }
		]);
		addPlanItem(a, FRI, ex('Supino reto com barra'), pyramid);
		const [fri] = planFor(a, FRI);
		checkPlanItem(a, '2026-12-04', FRI, fri.id);
		copyPlan(a, 1, [FRI]);
		const [copied] = planFor(a, FRI);
		expect(copied.sets).toEqual([
			{ reps: 5, load_kg: 80 },
			{ reps: 5, load_kg: 80 }
		]);
		expect(daySets(a, '2026-12-04').filter((s) => s.plan_item_id === copied.id)).toHaveLength(3);

		expect(deletePlanItem(b, copied.id)).toBe(0);
		expect(deletePlanItem(a, copied.id)).toBe(1);
		expect(daySets(a, '2026-12-04').every((s) => s.plan_item_id == null)).toBe(true);
	});

	it('exercício personalizado: só do dono, nome repetido reaproveita, apagar conta leva junto', () => {
		const a = createUser('custom@teste.com', 'x')!;
		const b = createUser('custom2@teste.com', 'x')!;
		const form = (o: Record<string, string>) => {
			const f = new FormData();
			for (const [k, v] of Object.entries(o)) f.set(k, v);
			return f;
		};
		const novo = (name: string, muscle_group = 'costas') =>
			pickExercise(a, form({ exercise: 'new', exercise_name: name, muscle_group }));

		const r = novo('  Remada   cavalinho ');
		if (!('id' in r)) throw new Error('não criou');
		expect(listExercises(a).find((e) => e.id === r.id)).toMatchObject({ name: 'Remada cavalinho' });
		expect(listExercises(b).some((e) => e.id === r.id)).toBe(false);
		expect(novo('remada CAVALINHO')).toEqual({ id: r.id });
		expect(novo('supino reto com barra')).toEqual({ id: ex('Supino reto com barra') });
		expect(novo('')).toHaveProperty('error');
		expect(novo('Pullover', 'inventado')).toHaveProperty('error');
		expect(pickExercise(b, form({ exercise: String(r.id) }))).toHaveProperty('error');
		expect(
			pickExercise(
				b,
				form({ exercise: 'new', exercise_name: 'Remada cavalinho', muscle_group: 'costas' })
			)
		).not.toEqual({ id: r.id });

		addDaySet(a, '2026-12-04', r.id, 10, 40);
		deleteUser(a);
		expect(listExercises(0).some((e) => e.id === r.id)).toBe(false);
	});
});
