import { expect, it } from 'vitest';
import { groupsTitle } from './workouts.ts';

it('groupsTitle junta os grupos sem repetir, em português', () => {
	expect(groupsTitle([])).toBe('');
	expect(groupsTitle(['peito', 'peito'])).toBe('Peito');
	expect(groupsTitle(['peito', 'ombros', 'peito', 'braços'])).toBe('Peito, ombros e braços');
});
