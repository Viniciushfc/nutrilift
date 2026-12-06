import { describe, expect, it } from 'vitest';
import {
	ageOn,
	bmi,
	bmiCategory,
	bmr,
	energy,
	goalDelta,
	targets,
	weeksToTarget
} from './metrics.ts';

describe('metrics (spec §6)', () => {
	it('homem, 30 anos, 80 kg, 180 cm: basal × dia a dia + exercício por MET', () => {
		const b = bmr('M', 80, 180, 30);
		expect(b).toBe(1780);
		const e = energy(
			b,
			'sitting',
			[{ modality: 'strength', per_week: 4, minutes: 60, intensity: 'moderate' }],
			80
		);
		expect(Math.round(e.daily)).toBe(712);
		expect(Math.round(e.exercise)).toBe(183);
		expect(Math.round(e.tdee)).toBe(2675);
		expect(energy(b, 'manual', [], 80).exercise).toBe(0);
		expect(bmi(80, 180)).toBeCloseTo(24.7, 1);
		expect(bmiCategory(bmi(80, 180))).toBe('Peso normal');
	});

	it('mulher usa −161', () => {
		expect(bmr('F', 60, 165, 25)).toBe(10 * 60 + 6.25 * 165 - 125 - 161);
	});

	it('idade conta o aniversário', () => {
		expect(ageOn('1996-06-15', '2026-06-14')).toBe(29);
		expect(ageOn('1996-06-15', '2026-06-15')).toBe(30);
	});

	it('meta: déficit pelo ritmo, piso na TMB, override e macros', () => {
		expect(goalDelta('lose', 'moderate', 80, 2759)).toBeCloseTo(-660);
		expect(goalDelta('gain', 'fast', 80, 2759)).toBe(500);
		expect(goalDelta('recomp', 'moderate', 80, 2759)).toBeCloseTo(-275.9);
		expect(goalDelta('performance', 'fast', 80, 2759)).toBe(0);
		const t = targets({ sex: 'M', weightKg: 80, bmr: 1780, tdee: 2759, goal: 'lose' });
		expect(t.kcal).toBe(2099);
		expect(t.proteinG).toBe(160);
		expect(t.fatG).toBe(58);
		expect(t.carbsG).toBe(Math.round((2099 - 160 * 4 - 58 * 9) / 4));
		expect(t.fiberMinG).toBe(38);
		expect(
			targets({ sex: 'F', weightKg: 60, bmr: 1400, tdee: 1600, goal: 'lose', pace: 'fast' }).kcal
		).toBe(1400);
		expect(
			targets({ sex: 'M', weightKg: 80, bmr: 1780, tdee: 2759, goal: 'gain', kcalOverride: 3000 })
				.kcal
		).toBe(3000);
	});

	it('semanas até o peso-alvo', () => {
		expect(weeksToTarget(80, 74, -660)).toBe(10);
		expect(weeksToTarget(80, 85, 300)).toBe(18);
		expect(weeksToTarget(80, 85, -660)).toBeNull();
		expect(weeksToTarget(80, null, -660)).toBeNull();
	});

	it('carboidrato nunca negativo', () => {
		expect(
			targets({ sex: 'M', weightKg: 200, bmr: 1000, tdee: 1000, goal: 'gain', kcalOverride: 1200 })
				.carbsG
		).toBe(0);
	});
});
