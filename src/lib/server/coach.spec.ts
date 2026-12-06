import { describe, expect, it } from 'vitest';
import { askCoach, buildContext, plainText } from './coach.ts';
import { CoachError, type AiProvider, type ChatMessage, type CoachPrompt } from './ai/provider.ts';
import { PICK_PROMPT } from './ai/prompt.ts';
import {
	chatHistory,
	clearChat,
	DAILY_LIMIT,
	HISTORY_SENT,
	saveExchange
} from './db/queries/ai.ts';
import { createUser } from './db/queries/users.ts';
import { getProfile, latestWeight, logWeight, saveProfile } from './db/queries/profiles.ts';
import { addDietItem, deleteDietItem, dietFor } from './db/queries/diet.ts';
import { addMealItem, dayItems } from './db/queries/meals.ts';
import { getFood } from './db/queries/foods.ts';
import { addPlanItem, daySets, planFor } from './db/queries/workoutPlan.ts';
import { exerciseByName } from './db/queries/workouts.ts';
import {
	applyProposal,
	fitMeal,
	foodCandidates,
	dayNames,
	listProposals,
	undoProposal,
	type MealView
} from './coachTools.ts';
import { addDays, timeIn, todayIn } from '#lib/utils/dates.ts';
import { mealAt } from '#lib/meals.ts';

type Got = { prompt: CoachPrompt; messages: ChatMessage[]; search?: boolean };
function fake(...answers: unknown[]) {
	const got: Got[] = [];
	const provider: AiProvider = {
		complete(prompt, messages, opts) {
			got.push({ prompt, messages, search: opts?.search });
			const a = answers.shift() ?? { reply: 'fim' };
			if (a instanceof Error) return Promise.reject(a);
			return Promise.resolve(typeof a === 'string' ? a : JSON.stringify(a));
		}
	};
	return { provider, got };
}

function userWithProfile(email: string) {
	const id = createUser(email, 'x')!;
	saveProfile({
		user_id: id,
		name: 'Fulano Secreto',
		sex: 'M',
		birth_date: '1996-01-01',
		height_cm: 180,
		daily_activity: 'sitting',
		activities: [{ modality: 'strength', per_week: 4, minutes: 60, intensity: 'moderate' }],
		goal: 'lose',
		goal_pace: 'moderate',
		target_weight_kg: null,
		timezone: 'America/Sao_Paulo',
		kcal_override: null
	});
	logWeight(id, todayIn('America/Sao_Paulo'), 80);
	return id;
}
const today = () => todayIn('America/Sao_Paulo');
const codes = (id: number, day: number) => dietFor(id, day).map((x) => x.food_code);
async function yes(id: number, text = 'Sim!') {
	const { provider, got } = fake();
	const answer = await askCoach(id, text, provider);
	expect(got).toHaveLength(0);
	return answer;
}
const frango = 'frango grelhado';

describe('coach (plano em duas etapas; o código grava, com Desfazer)', () => {
	it('1ª etapa: pedido curto com pesquisa, sem lista de alimentos nem dados pessoais', async () => {
		const id = userWithProfile('coach@segredo.com');
		addMealItem(id, today(), 'lunch', 'TACO-1', { grams: 150, unit: null, qty: null });
		const { provider, got } = fake({ reply: 'resposta' });

		expect(await askCoach(id, '  O que comer no jantar?  ', provider, 'Refeições')).toBe(
			'resposta'
		);
		expect(got).toHaveLength(1);
		const { prompt, messages, search } = got[0];
		expect(search).toBe(true);
		expect(messages).toEqual([{ role: 'user', content: 'O que comer no jantar?' }]);
		const ctx = buildContext(id);
		expect(prompt.data).toContain('Tela aberta agora: Refeições.');
		expect(prompt.data).toMatch(/Agora: \d\d:\d\d, hora do (café da manhã|almoço|lanche|jantar)\./);
		expect(prompt.data).toContain(`lanche ${Math.round(ctx.targets.kcal * 0.13)} kcal`);
		expect(prompt.data).toMatch(/id \d+ · Almoço · Arroz, integral, cozido 150 g/);
		expect(prompt.data).not.toContain('TACO-');
		for (const secret of ['Fulano', 'coach@segredo.com'])
			expect(prompt.data + prompt.instructions).not.toContain(secret);
		expect((prompt.instructions + prompt.data).length / 4).toBeLessThan(2500);
		expect(chatHistory(id).map((m) => m.role)).toEqual(['user', 'assistant']);
		expect(listProposals(id)).toEqual([]);
	});

	it(`envia só as últimas ${HISTORY_SENT} mensagens, cortadas, e respeita o limite de 30 em 24 h`, async () => {
		const id = userWithProfile('limite@teste.com');
		for (let i = 0; i < DAILY_LIMIT - 1; i++) saveExchange(id, `p${i}`, 'r'.repeat(1000));
		const { provider, got } = fake('ok', 'ok');

		await askCoach(id, 'última', provider);
		expect(got[0].messages).toHaveLength(HISTORY_SENT + 1);
		expect(got[0].messages.map((m) => m.content.length)).toContain(401);
		await expect(askCoach(id, 'mais uma', provider)).rejects.toThrow(/limite de 30/);
		clearChat(id);
		await expect(askCoach(id, 'e agora?', provider)).rejects.toThrow(/limite de 30/);
		await expect(askCoach(id, '   ', provider)).rejects.toThrow(/Escreva/);
		expect(got).toHaveLength(1);
	});

	it('candidatos: acha pelo nome comum, ignora "de", entende "desfiado" e tira palavras do fim se precisar', () => {
		const c = (n: string) => foodCandidates(n).map((r) => r.code);
		expect(c(frango)).toContain('TACO-410');
		expect(c('arroz integral cozido do restaurante')).toContain('TACO-1');
		expect(c('peito de frango desfiado')).toContain('TACO-408');
		expect(c('pão francês')).toContain('TACO-53');
		expect(c('pedra lunar')).toEqual([]);
	});

	it('set_diet pelo nome: escolhe o alimento, ajusta à meta, espera o "sim", aplica e desfaz', async () => {
		const id = userWithProfile('dieta@teste.com');
		const slice = buildContext(id).targets.kcal * 0.32;
		const plan = (items: unknown[]) => ({
			reply: 'Almoço simples e com bastante proteína.',
			sources: ['https://www.gov.br/saude/guia', 'javascript:alert(1)'],
			actions: [{ type: 'set_diet', days: [1, 3], meals: [{ meal: 'lunch', items }] }]
		});
		const { provider, got } = fake(
			plan([
				{ food: 'TACO-3', grams: 600 },
				{ food: frango, grams: 50 }
			]),
			{ 1: 'TACO-410' }
		);
		const answer = await askCoach(id, 'monte meu almoço de segunda e quarta', provider);
		expect(got[1].prompt.instructions).toBe(PICK_PROMPT);
		expect(got[1].search).toBeUndefined();
		expect(got[1].prompt.data).toMatch(new RegExp(`^1\\. "${frango}": .*TACO-410 Frango, peito`));
		expect(answer).toMatch(/^Almoço simples[^\n]*\n\nQuer que eu aplique/);
		const [lunch] = (listProposals(id)[0].payload as { view: MealView[] }).view;
		expect([lunch.meal, lunch.days, lunch.items.map((x) => x.name.split(',')[0])]).toEqual([
			'lunch',
			'Seg, Qua',
			['Arroz', 'Frango']
		]);
		expect(lunch.kcal).toBeLessThanOrEqual(slice * 1.1);
		expect(lunch.p).toBeGreaterThanOrEqual(20);
		expect(answer).toMatch(/Quer que eu aplique\? Responda "sim" ou toque em "Aplicar"\./);
		expect(answer).toMatch(/Fontes:\n- https:\/\/www\.gov\.br\/saude\/guia$/);
		expect(dietFor(id, 1)).toEqual([]);
		const [card] = listProposals(id);
		expect([card.kind, card.status, card.message_id]).toEqual([
			'diet',
			'pending',
			chatHistory(id).at(-1)!.id
		]);
		expect(await yes(id)).toMatch(/^Pronto, apliquei\./);
		expect(codes(id, 1)).toEqual(['TACO-3', 'TACO-410']);
		expect(codes(id, 3)).toEqual(['TACO-3', 'TACO-410']);
		expect(listProposals(id)[0].status).toBe('applied');

		await askCoach(
			id,
			'troque por batata doce',
			fake(
				plan([
					{ food: 'TACO-88', grams: 200 },
					{ food: 'TACO-410', grams: 120 }
				])
			).provider
		);
		const card2 = listProposals(id)[1];
		expect(applyProposal(id, card2.id)).toEqual({});
		expect(applyProposal(id, card2.id).error).toMatch(/já foi resolvida/);
		expect(codes(id, 1)).toEqual(['TACO-88', 'TACO-410']);
		expect(undoProposal(id, card2.id)).toEqual({});
		expect(codes(id, 1)).toEqual(['TACO-3', 'TACO-410']);
		expect(undoProposal(id, card.id)).toEqual({});
		expect(dietFor(id, 1)).toEqual([]);
		expect(undoProposal(id, card.id).error).toMatch(/já foi desfeita/);
	});

	it('refeição por dia vai só no próprio dia; repetida no mesmo dia é recusada', async () => {
		const id = userWithProfile('pordia@teste.com');
		const lunch = (days: number[], food: string) => ({
			meal: 'lunch',
			days,
			items: [
				{ food: 'TACO-3', grams: 150 },
				{ food, grams: 120 }
			]
		});
		const diet = (meals: unknown[]) => ({ type: 'set_diet', days: [1, 2], meals });
		const { provider } = fake({
			reply: 'ok',
			actions: [
				diet([lunch([], 'TACO-410'), lunch([2], 'TACO-377')]),
				diet([lunch([1], 'TACO-410'), lunch([2], 'TACO-377')])
			]
		});
		const answer = await askCoach(id, 'almoço de segunda e terça, carne na terça', provider);
		expect(answer).toMatch(/Não deu para fazer: Almoço de terça veio duas vezes/);
		await yes(id, 'pode');
		expect(codes(id, 1)).toEqual(['TACO-3', 'TACO-410']);
		expect(codes(id, 2)).toEqual(['TACO-3', 'TACO-377']);
		const view = (listProposals(id)[0].payload as { view: MealView[] }).view;
		expect(view.map((m) => m.days)).toEqual(['Seg', 'Ter']);
	});

	it('alimento que não existe sai com aviso; refeição que ficou vazia não apaga a que existe', async () => {
		const id = userWithProfile('falta@teste.com');
		addDietItem(id, 1, 'dinner', 'TACO-410', { grams: 100, unit: null, qty: null });
		const { provider, got } = fake({
			reply: 'ok',
			actions: [
				{
					type: 'set_diet',
					days: [1],
					meals: [
						{
							meal: 'lunch',
							items: [
								{ food: 'TACO-3', grams: 150 },
								{ food: 'pedra lunar', grams: 100 }
							]
						},
						{ meal: 'dinner', items: [{ food: 'pedra lunar', grams: 100 }] }
					]
				}
			]
		});
		const answer = await askCoach(id, 'monte segunda', provider);
		expect(got).toHaveLength(1);
		expect(answer).toMatch(/Não achei no banco do app: pedra lunar, pedra lunar\./);
		await yes(id, 'ok');
		expect(
			dietFor(id, 1)
				.map((x) => [x.type, x.food_code])
				.sort()
		).toEqual([
			['dinner', 'TACO-410'],
			['lunch', 'TACO-3']
		]);
	});

	it('2ª etapa: sem escolha válida o item sai (não chuta); sem cota, nada grava', async () => {
		const id = userWithProfile('escolha@teste.com');
		const plan = {
			reply: 'ok',
			actions: [{ type: 'log_meal', meal: 'breakfast', items: [{ food: frango, grams: 100 }] }]
		};
		for (const pick of [{ 1: null }, { 1: 'TACO-999' }, 'quebrado', {}]) {
			const answer = await askCoach(id, 'comi frango', fake(plan, pick).provider);
			expect(answer).toMatch(/Não achei no banco do app: frango grelhado\./);
		}
		expect(dayItems(id, today())).toEqual([]);
		await expect(
			askCoach(id, 'comi frango', fake(plan, new CoachError('ocupado')).provider)
		).rejects.toThrow('ocupado');
		expect(dayItems(id, today())).toEqual([]);
		expect(listProposals(id)).toEqual([]);
	});

	it('registros: refeição, peso e treino gravam; desfazer não apaga o que foi mexido depois', async () => {
		const id = userWithProfile('registro@teste.com');
		addMealItem(id, today(), 'breakfast', 'TACO-1', { grams: 100, unit: null, qty: null });
		const [cafe] = dayItems(id, today());
		const { provider } = fake({
			reply: 'Registrei tudo.',
			actions: [
				{
					type: 'log_meal',
					meal: 'lunch',
					items: [{ food: 'TACO-1', grams: 150 }],
					remove_ids: [cafe.id]
				},
				{ type: 'log_weight', weight_kg: 79.46 },
				{
					type: 'log_workout',
					exercises: [
						{
							exercise: 'Supino reto',
							muscle_group: 'peito',
							sets: [
								{ reps: 10, load_kg: 40 },
								{ reps: 8, load_kg: 45 }
							]
						}
					]
				},
				{ type: 'log_weight', date: addDays(today(), 1), weight_kg: 80 },
				{ type: 'apagar_tudo' }
			]
		});
		const answer = await askCoach(id, 'almocei 150 g, pesei 79,5 e fiz supino', provider);
		expect(answer).toMatch(/Pronto, registrei\./);
		expect(answer).not.toMatch(/Quer que eu aplique/);
		expect(answer).toMatch(
			/Não deu para fazer: date: de hoje até 60 dias atrás\. Ação desconhecida: apagar_tudo\./
		);
		const [meal, weight, workout] = listProposals(id);
		expect(weight.lines).toEqual(['Peso de hoje: 79,5 kg']);
		expect(dayItems(id, today()).map((i) => [i.type, i.grams])).toEqual([['lunch', 150]]);
		expect(latestWeight(id)).toBe(79.5);
		expect(daySets(id, today()).map((st) => [st.name, st.reps, st.load_kg])).toEqual([
			['Supino reto', 10, 40],
			['Supino reto', 8, 45]
		]);

		expect(undoProposal(id, meal.id)).toEqual({});
		expect(dayItems(id, today()).map((i) => [i.id, i.type, i.grams])).toEqual([
			[cafe.id, 'breakfast', 100]
		]);
		expect(undoProposal(id, workout.id)).toEqual({});
		expect(daySets(id, today())).toEqual([]);
		logWeight(id, today(), 78);
		expect(undoProposal(id, weight.id).error).toMatch(/alterado depois/);
		expect(latestWeight(id)).toBe(78);
	});

	it('set_routine e update_profile esperam o "sim"; depois desfazem', async () => {
		const id = userWithProfile('rotina@teste.com');
		const ex = exerciseByName(id, 'Agachamento livre', 'pernas');
		if ('error' in ex) throw new Error(ex.error);
		addPlanItem(id, 1, ex.id, [{ reps: 10, load_kg: 60 }]);
		const { provider } = fake({
			reply: 'Segunda vira dia de peito.',
			actions: [
				{
					type: 'set_routine',
					days: [1],
					exercises: [
						{
							exercise: 'supino reto com barra',
							muscle_group: 'peito',
							sets: [{ reps: 10, load_kg: 60 }]
						}
					]
				},
				{ type: 'update_profile', goal: 'recomp' }
			]
		});
		await askCoach(id, 'segunda quero peito e mudar para recomposição', provider);
		expect(planFor(id, 1).map((x) => x.name)).toEqual(['Agachamento livre']);
		expect(getProfile(id)!.goal).toBe('lose');
		await yes(id, 'Confirmo.');
		expect(planFor(id, 1).map((x) => x.name)).toEqual(['Supino reto com barra']);
		expect(getProfile(id)!.goal).toBe('recomp');
		const [routine, profile] = listProposals(id);
		expect(profile.lines).toEqual(['Objetivo: Perder gordura → Recomposição corporal']);

		expect(undoProposal(id, routine.id)).toEqual({});
		expect(planFor(id, 1).map((x) => x.name)).toEqual(['Agachamento livre']);
		expect(undoProposal(id, profile.id)).toEqual({});
		expect(getProfile(id)!.goal).toBe('lose');
		expect(undoProposal(userWithProfile('outro@teste.com'), routine.id).error).toBeTruthy();
	});

	it('"não" descarta; plano novo substitui o pendente; "sim, mas…" vai para o modelo', async () => {
		const id = userWithProfile('confirma@teste.com');
		const plan = (food: string) => ({
			reply: 'ok',
			actions: [
				{
					type: 'set_diet',
					days: [1],
					meals: [{ meal: 'lunch', items: [{ food, grams: 150 }] }]
				}
			]
		});
		await askCoach(id, 'monte o almoço', fake(plan('TACO-410')).provider);
		expect(await yes(id, 'não')).toMatch(/não mudei nada/);
		expect(listProposals(id).map((p) => p.status)).toEqual(['dismissed']);
		const normal = fake({ reply: 'Sim o quê?' });
		expect(await askCoach(id, 'sim', normal.provider)).toBe('Sim o quê?');

		await askCoach(id, 'monte o almoço', fake(plan('TACO-410')).provider);
		const mas = fake(plan('TACO-301'));
		await askCoach(id, 'sim, mas com peixe', mas.provider);
		expect(mas.got).toHaveLength(1);
		expect(mas.got[0].prompt.data).toMatch(
			/ainda não aplicada[^\n]*\nSeg · Almoço: Frango, peito, sem pele, grelhado \d+ g$/
		);
		expect(listProposals(id).map((p) => p.status)).toEqual(['dismissed', 'dismissed', 'pending']);
		await yes(id);
		expect(codes(id, 1)).toEqual(['TACO-301']);
	});

	it('plano que ficou velho não aplica e avisa', async () => {
		const id = userWithProfile('velho@teste.com');
		addDietItem(id, 1, 'lunch', 'TACO-3', { grams: 100, unit: null, qty: null });
		await askCoach(
			id,
			'troque o almoço',
			fake({
				reply: 'ok',
				actions: [
					{
						type: 'set_diet',
						days: [1],
						meals: [{ meal: 'lunch', items: [{ food: 'TACO-410', grams: 150 }] }]
					}
				]
			}).provider
		);
		for (const x of dietFor(id, 1)) deleteDietItem(id, x.id);
		expect(await yes(id)).toMatch(/Não deu para aplicar: .*Peça de novo ao coach\./);
		expect(dietFor(id, 1)).toEqual([]);
		expect(listProposals(id)[0].status).toBe('pending');
	});

	it('resposta fora do JSON: mostra o texto, sem Markdown e sem gravar nada', async () => {
		const id = userWithProfile('texto@teste.com');
		const { provider } = fake('**Beba água** ao longo do dia.');
		expect(await askCoach(id, 'e água?', provider)).toBe('Beba água ao longo do dia.');
		expect(listProposals(id)).toEqual([]);
		await expect(
			askCoach(
				id,
				'monte o almoço',
				fake('{"reply":"Segue o almoço","actions":[{"type":"set_').provider
			)
		).rejects.toThrow(/não terminou/);
	});

	it('dias: todos, seguidos e soltos', () => {
		expect(dayNames([1, 2, 3, 4, 5, 6, 7])).toBe('Todos os dias');
		expect(dayNames([1, 2, 3, 4, 5])).toBe('Seg a Sex');
		expect(dayNames([1, 3])).toBe('Seg, Qua');
		expect(dayNames([1, 2])).toBe('Seg, Ter');
	});

	it('fitMeal: sobe a proteína até o mínimo, desce até o máximo e reduz o resto', () => {
		const arroz = getFood('TACO-3')!;
		const peito = getFood('TACO-410')!;
		const { items, notes } = fitMeal(
			[
				{ food: arroz, grams: 500 },
				{ food: peito, grams: 30 }
			],
			600,
			20
		);
		const kcal = items.reduce((t, x) => t + ((x.food.kcal ?? 0) * x.grams) / 100, 0);
		const prot = items.reduce((t, x) => t + ((x.food.protein_g ?? 0) * x.grams) / 100, 0);
		expect(prot).toBeGreaterThanOrEqual(20);
		expect(kcal).toBeLessThanOrEqual(660);
		expect(items.every((x) => x.grams % 5 === 0)).toBe(true);
		expect(notes).toEqual([]);
		const big = fitMeal([{ food: peito, grams: 400 }], 900, 20, 45).items[0];
		expect(((peito.protein_g ?? 0) * big.grams) / 100).toBeLessThanOrEqual(45);
		expect(fitMeal([{ food: getFood('TACO-260')!, grams: 10 }], 600, 20).notes[0]).toMatch(
			/Proteína abaixo de 20 g/
		);
	});

	it('resposta sem Markdown: tira negrito e títulos, mantém listas', () => {
		expect(
			plainText('## Treino\n- **Supino reto**: 4 × 8\n- __Crucifixo__ 3 × 12\n2 * 3 = 6')
		).toBe('Treino\n- Supino reto: 4 × 8\n- Crucifixo 3 × 12\n2 * 3 = 6');
	});

	it('refeição de agora pela hora local, no fuso do usuário', () => {
		expect(['07:59', '10:00', '14:59', '15:00', '17:59', '18:00', '23:30'].map(mealAt)).toEqual([
			'breakfast',
			'lunch',
			'lunch',
			'snack',
			'snack',
			'dinner',
			'dinner'
		]);
		expect(timeIn('America/Sao_Paulo', new Date('2026-12-05T21:30:00Z'))).toBe('18:30');
	});

	it('sem perfil, não chama o provedor', () => {
		const id = createUser('semperfil@teste.com', 'x')!;
		expect(() => buildContext(id)).toThrow(/perfil/);
	});
});
