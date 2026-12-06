import { describe, expect, it } from 'vitest';
import { searchName } from './search.ts';

describe('searchName', () => {
	it('remove acento e cedilha', () => {
		expect(searchName('Açúcar, cristal')).toBe('acucar, cristal');
		expect(searchName('  PÃO ')).toBe('pao');
	});
});
