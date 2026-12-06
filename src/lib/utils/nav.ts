export const navItems = [
	{
		route: '/(app)',
		label: 'Hoje',
		icon: 'M12 3a9 9 0 1 0 9 9h-9z M14 1.5V10h8.5A8.5 8.5 0 0 0 14 1.5z'
	},
	{
		route: '/(app)/refeicoes',
		label: 'Refeições',
		icon: 'M7 2v9a3 3 0 0 0 2 2.8V22h2v-8.2A3 3 0 0 0 13 11V2h-1.5v7h-1V2h-1v7h-1V2zM17 2c-1.7 0-3 2.2-3 5v6h2v9h2V2z'
	},
	{
		route: '/(app)/treinos',
		label: 'Treino',
		icon: 'M2 10h2V7h3v10H4v-3H2zm20 0h-2V7h-3v10h3v-3h2zM8 11h8v2H8z'
	},
	{
		route: '/(app)/progresso',
		label: 'Progresso',
		icon: 'M3 21V3h2v16h16v2zm4-4v-6h3v6zm5 0V7h3v10zm5 0v-4h3v4z'
	},
	{
		route: '/(app)/perfil',
		label: 'Perfil',
		icon: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z'
	}
] as const;

export const dietItem = {
	route: '/(app)/dieta',
	label: 'Dieta',
	icon: 'M9 2h6v2h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3zm0 2v2h6V4zm-.9 9.6L7 14.7l3 3 6.5-6.5-1.1-1.1-5.4 5.4z'
} as const;

export const coachItem = {
	route: '/(app)/coach',
	label: 'Coach IA',
	icon: 'M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4z'
} as const;

export const isActive = (route: string, current: string | null, withDiet = false) => {
	if (current?.startsWith('/(app)/alimentos')) current = '/(app)/refeicoes';
	if (!withDiet && current?.startsWith('/(app)/dieta')) current = '/(app)/refeicoes';
	return route === '/(app)'
		? current === route
		: current === route || !!current?.startsWith(route + '/');
};

export const weightIcon =
	'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 5v14h14V5zM7 12a5 5 0 0 1 10 0h-2a3 3 0 0 0-6 0zM11.2 11.4l3.1-3.6 1.1 1-3.1 3.6z';
