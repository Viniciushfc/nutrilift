import { describe, expect, it } from 'vitest';
import { addDays, eachDay, isIsoDate, monthRange, todayIn, weekRange } from './dates.ts';

describe('dates', () => {
	it('21:30 em Brasília ainda é o mesmo dia, mesmo com o servidor em UTC', () => {
		const utc = new Date('2026-12-05T00:30:00Z');
		expect(todayIn('America/Sao_Paulo', utc)).toBe('2026-12-04');
		expect(todayIn('UTC', utc)).toBe('2026-12-05');
	});
	it('valida datas e soma dias atravessando mês', () => {
		expect(isIsoDate('2026-02-30')).toBe(false);
		expect(isIsoDate('2026-12-04')).toBe(true);
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
	});
	it('semana de segunda a domingo e mês calendário', () => {
		expect(weekRange('2026-12-04')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
		expect(weekRange('2026-12-06')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
		expect(monthRange('2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
		expect(eachDay('2026-12-30', '2027-01-02')).toHaveLength(4);
	});
});
