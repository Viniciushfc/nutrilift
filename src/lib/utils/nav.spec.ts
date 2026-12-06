import { describe, expect, it } from 'vitest';
import { isActive } from './nav.ts';

describe('isActive', () => {
	it('"Hoje" só é ativo na raiz', () => {
		expect(isActive('/(app)', '/(app)')).toBe(true);
		expect(isActive('/(app)', '/(app)/treinos')).toBe(false);
	});
	it('ativa sub-rotas mas não prefixos parecidos', () => {
		expect(isActive('/(app)/treinos', '/(app)/treinos/[id]')).toBe(true);
		expect(isActive('/(app)/perfil', '/(app)/perfilx')).toBe(false);
		expect(isActive('/(app)/perfil', null)).toBe(false);
	});
	it('telas de alimentos acendem Refeições', () => {
		expect(isActive('/(app)/refeicoes', '/(app)/alimentos/[code]')).toBe(true);
		expect(isActive('/(app)', '/(app)/alimentos')).toBe(false);
		expect(isActive('/(app)/refeicoes', '/(app)/dieta')).toBe(true);
		expect(isActive('/(app)/refeicoes', '/(app)/dieta', true)).toBe(false);
		expect(isActive('/(app)/dieta', '/(app)/dieta', true)).toBe(true);
	});
});
