export const COACH_SCREENS = {
	hoje: {
		label: 'Hoje',
		shortcuts: ['O que falta eu comer hoje para bater a meta?', 'Como foi meu dia até agora?']
	},
	refeicoes: {
		label: 'Refeições',
		shortcuts: ['Registre o que eu comi no almoço.', 'Sugira um jantar que feche minha proteína.']
	},
	alimentos: {
		label: 'Alimentos',
		shortcuts: ['Esse alimento combina com o meu objetivo?', 'Me dê opções com mais proteína.']
	},
	dieta: {
		label: 'Dieta',
		shortcuts: ['Monte uma dieta para o meu objetivo.', 'Revise minha dieta da semana.']
	},
	treinos: {
		label: 'Treino',
		shortcuts: ['Registre o treino que eu fiz hoje.', 'Revise minha rotina de treino.']
	},
	progresso: {
		label: 'Progresso',
		shortcuts: ['Analise minha última semana.', 'Estou no ritmo do meu objetivo?']
	},
	perfil: {
		label: 'Perfil',
		shortcuts: ['Meu objetivo e ritmo fazem sentido?', 'Registre meu peso de hoje.']
	},
	coach: {
		label: '',
		shortcuts: [
			'Monte uma dieta para o meu objetivo.',
			'Sugira refeições para eu bater minha proteína hoje.',
			'Revise minha rotina de treino.'
		]
	}
} as const;

export type CoachScreen = keyof typeof COACH_SCREENS;

export const isCoachScreen = (v: string): v is CoachScreen => Object.hasOwn(COACH_SCREENS, v);

export function screenOf(routeId: string | null): CoachScreen {
	const first = (routeId ?? '').replace('/(app)', '').split('/')[1] ?? '';
	return isCoachScreen(first) ? first : 'hoje';
}
