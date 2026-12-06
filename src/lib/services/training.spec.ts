import { describe, expect, it } from 'vitest';
import {
	applyAdds,
	applyPlanChecks,
	dayTraining,
	planVolume,
	readPlanSets,
	readSet,
	setsSummary,
	setsText
} from './training.ts';

const form = (o: Record<string, string>) => {
	const f = new FormData();
	for (const [k, v] of Object.entries(o)) f.set(k, v);
	return f;
};

describe('dayTraining', () => {
	it('separa o que foi feito do plano, o que falta e os extras', () => {
		const plan = [{ id: 1 }, { id: 2 }];
		const s = (exercise_id: number, plan_item_id: number | null) => ({
			exercise_id,
			reps: 10,
			load_kg: 50,
			plan_item_id
		});
		const sets = [s(7, 1), s(7, 1), s(9, null), s(9, null), s(8, 99)];
		const day = dayTraining(plan, sets);
		expect(day.planned.map((p) => p.sets.length)).toEqual([2, 0]);
		expect(day.done).toBe(1);
		expect(day.extras.map((e) => [e.exercise_id, e.sets.length])).toEqual([
			[9, 2],
			[8, 1]
		]);
		expect(day.volume).toBe(5 * 10 * 50);
	});
});

it('planVolume soma repetições × carga de cada série', () => {
	expect(
		planVolume([
			{
				sets: [
					{ reps: 10, load_kg: 60 },
					{ reps: 8, load_kg: 70 }
				]
			}
		])
	).toBe(1160);
});

it('setsSummary: séries iguais viram "3 × 10", diferentes viram "3 séries" com faixa de carga', () => {
	const s = (reps: number, load_kg: number) => ({ reps, load_kg });
	expect(setsSummary([s(10, 60), s(10, 60), s(10, 60)])).toEqual({ main: '3 × 10', load: '60 kg' });
	expect(setsSummary([s(12, 40), s(10, 50), s(8, 62.5)])).toEqual({
		main: '3 séries',
		load: '40–62,5 kg'
	});
	expect(setsSummary([s(15, 0)])).toEqual({ main: '1 × 15', load: '' });
});

it('readPlanSets: N séries iguais (adicionar) ou uma por par de campos (editar)', () => {
	expect(readPlanSets(form({ sets: '3', reps: '10', load_kg: '22,5' }))).toEqual([
		{ reps: 10, load_kg: 22.5 },
		{ reps: 10, load_kg: 22.5 },
		{ reps: 10, load_kg: 22.5 }
	]);
	const f = new FormData();
	for (const [r, l] of [
		['12', '40'],
		['10', ''],
		['8', '60']
	]) {
		f.append('reps', r);
		f.append('load_kg', l);
	}
	expect(readPlanSets(f)).toEqual([
		{ reps: 12, load_kg: 40 },
		{ reps: 10, load_kg: 0 },
		{ reps: 8, load_kg: 60 }
	]);
	expect(readPlanSets(form({ sets: '0', reps: '10' }))).toHaveProperty('error');
	expect(readPlanSets(form({ sets: '21', reps: '10' }))).toHaveProperty('error');
	expect(readPlanSets(new FormData())).toHaveProperty('error');
	expect(readPlanSets(form({ reps: '1.5' }))).toHaveProperty('error');
	expect(readSet('10', '-1')).toHaveProperty('error');
});

it('setsText: iguais resumidas, diferentes por extenso', () => {
	expect(
		setsText([
			{ reps: 10, load_kg: 60 },
			{ reps: 10, load_kg: 60 }
		])
	).toBe('2 × 10 · 60 kg');
	expect(setsText([{ reps: 15, load_kg: 0 }])).toBe('1 × 15');
	expect(
		setsText([
			{ reps: 12, load_kg: 40 },
			{ reps: 8, load_kg: 62.5 }
		])
	).toBe('12 × 40 · 8 × 62,5');
});

describe('applyPlanChecks', () => {
	const plan = [
		{
			id: 1,
			exercise_id: 7,
			name: 'Supino',
			sets: [
				{ reps: 10, load_kg: 40 },
				{ reps: 8, load_kg: 50 }
			]
		},
		{ id: 2, exercise_id: 8, name: 'Remada', sets: [{ reps: 12, load_kg: 30 }] }
	];
	const sets = [
		{ id: 5, exercise_id: 8, name: 'Remada', set_number: 1, reps: 12, load_kg: 30, plan_item_id: 2 }
	];
	it('cria as séries do plano marcado e tira as do desmarcado', () => {
		const out = applyPlanChecks(
			plan,
			sets,
			new Map([
				[1, true],
				[2, false]
			])
		);
		expect(out.map((s) => [s.plan_item_id, s.reps, s.load_kg])).toEqual([
			[1, 10, 40],
			[1, 8, 50]
		]);
		expect(dayTraining(plan, out).volume).toBe(800);
	});
	it('não duplica o que já foi feito', () => {
		expect(applyPlanChecks(plan, sets, new Map([[2, true]]))).toEqual(sets);
	});
});

describe('applyAdds', () => {
	const exercises = [{ id: 7, name: 'Supino' }];
	const base = [
		{
			id: 5,
			exercise_id: 7,
			name: 'Supino',
			set_number: 1,
			reps: 10,
			load_kg: 40,
			plan_item_id: null
		}
	];
	it('mostra as séries criadas offline, com exercício conhecido ou novo', () => {
		const out = applyAdds(
			base,
			[
				{ exercise: '7', reps: '8', load_kg: '42,5' },
				{ exercise: 'new', exercise_name: ' Remada  curvada', reps: '12', load_kg: '30' },
				{ exercise: 'new', exercise_name: 'remada curvada', reps: '10', load_kg: '32' },
				{ exercise: 'new', exercise_name: 'supino', reps: '6', load_kg: '50' },
				{ exercise: '7', reps: '0', load_kg: '40' }
			],
			exercises
		);
		expect(
			out.slice(1).map((s) => [s.exercise_id, s.name, s.set_number, s.reps, s.load_kg])
		).toEqual([
			[7, 'Supino', 2, 8, 42.5],
			[-1, 'Remada curvada', 1, 12, 30],
			[-1, 'Remada curvada', 2, 10, 32],
			[7, 'Supino', 3, 6, 50]
		]);
		expect(dayTraining([], out).volume).toBe(400 + 340 + 360 + 320 + 300);
	});
});
