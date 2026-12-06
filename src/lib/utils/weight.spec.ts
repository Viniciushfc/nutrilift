import { describe, expect, it } from 'vitest';
import { signedKg, weightStatus } from './weight.ts';

describe('weightStatus', () => {
	const d = (date: string, weight_kg: number) => ({ date, weight_kg });
	it('com peso de hoje: compara com o anterior', () => {
		expect(weightStatus([d('2026-12-05', 79.4), d('2026-11-28', 80)], '2026-12-05')).toMatchObject({
			current: { weight_kg: 79.4 },
			previous: { date: '2026-11-28' }
		});
		expect(
			weightStatus([d('2026-12-05', 79.4), d('2026-11-28', 80)], '2026-12-05').delta
		).toBeCloseTo(-0.6);
	});
	it('sem peso de hoje: o último vira "anterior" e não há diferença', () => {
		expect(weightStatus([d('2026-12-04', 80)], '2026-12-05')).toEqual({
			current: undefined,
			previous: d('2026-12-04', 80),
			delta: null
		});
		expect(weightStatus([], '2026-12-05').previous).toBeUndefined();
	});
	it('sinal da diferença', () => {
		expect([signedKg(0.4), signedKg(-0.6), signedKg(0)]).toEqual(['+0,4', '−0,6', '±0']);
		const tiny = weightStatus([d('2026-12-05', 79.96), d('2026-12-04', 80)], '2026-12-05').delta!;
		expect(signedKg(tiny)).toBe('±0');
	});
});
