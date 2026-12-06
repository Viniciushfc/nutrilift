import { describe, expect, it } from 'vitest';
import { parseProfileForm } from './profileForm.ts';

const base = {
	name: 'Ana',
	sex: 'F',
	birth_date: '1995-03-10',
	height_cm: '165',
	weight_kg: '62,5',
	daily_activity: 'standing',
	want: 'lose',
	timezone: 'America/Recife',
	kcal_override: ''
};
const form = (over: Record<string, string> = {}, ex: string[][] = []) => {
	const f = new FormData();
	for (const [k, v] of Object.entries({ ...base, ...over }))
		if (k === 'want') for (const w of v.split(',')) f.append('want', w);
		else f.set(k, v);
	for (const [m, w, min, i] of ex) {
		f.append('ex_modality', m);
		f.append('ex_per_week', w);
		f.append('ex_minutes', min);
		f.append('ex_intensity', i);
	}
	return f;
};

describe('parseProfileForm', () => {
	it('"o que você quer" vira um objetivo: perder + ganhar = recomposição', () => {
		const goal = (want: string) => parseProfileForm(form({ want }), '2026-12-04').data.goal;
		expect(goal('lose,gain')).toBe('recomp');
		expect(goal('gain,performance')).toBe('gain');
		expect(goal('performance,health')).toBe('performance');
		expect(goal('health')).toBe('maintain');
		expect(parseProfileForm(form({ want: '' }), '2026-12-04').errors?.goal).toMatch(/Marque/);
	});

	it('aceita vírgula decimal e fuso válido', () => {
		const r = parseProfileForm(form(), '2026-12-04');
		expect(r.data).toMatchObject({
			weight_kg: 62.5,
			timezone: 'America/Recife',
			kcal_override: null
		});
	});
	it('rejeita valores fora dos limites e campos manipulados', () => {
		const r = parseProfileForm(
			form({ height_cm: '50', sex: 'X', want: 'bulk', birth_date: '2020-01-01' }),
			'2026-12-04'
		);
		expect(Object.keys(r.errors ?? {}).sort()).toEqual(['birth_date', 'goal', 'height_cm', 'sex']);
	});
	it('lê os exercícios, ignora linha vazia e confere limites', () => {
		const ok = parseProfileForm(
			form({}, [
				['strength', '4', '60', 'moderate'],
				['', '3', '60', 'moderate']
			]),
			'2026-12-04'
		);
		expect(ok.data?.activities).toEqual([
			{ modality: 'strength', per_week: 4, minutes: 60, intensity: 'moderate' }
		]);
		expect(
			parseProfileForm(form({}, [['running', '20', '60', 'moderate']]), '2026-12-04').errors
		).toHaveProperty('activities');
		expect(
			parseProfileForm(form({}, [['voo', '2', '60', 'moderate']]), '2026-12-04').errors
		).toHaveProperty('activities');
	});
	it('peso-alvo precisa seguir o objetivo', () => {
		expect(parseProfileForm(form({ target_weight_kg: '70' }), '2026-12-04').errors).toHaveProperty(
			'target_weight_kg'
		);
		expect(
			parseProfileForm(form({ target_weight_kg: '58' }), '2026-12-04').data?.target_weight_kg
		).toBe(58);
	});
	it('fuso inválido cai no padrão', () => {
		expect(parseProfileForm(form({ timezone: 'Marte/Base' }), '2026-12-04').data?.timezone).toBe(
			'America/Sao_Paulo'
		);
	});
});
