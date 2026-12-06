import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function axe(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		.analyze();
	const summary = violations.map(
		(v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
	);
	expect(summary, `axe em ${page.url()}`).toEqual([]);
}

test('cadastro → onboarding → refeição → Hoje → Progresso, com a11y em cada tela', async ({
	page
}) => {
	test.setTimeout(60_000);
	const email = `e2e${Date.now()}@exemplo.com`;

	await page.goto('/cadastro');
	await axe(page);
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Senha').fill('senha12345');
	await page.getByRole('checkbox').check();
	await page.getByRole('button', { name: /criar conta/i }).click();

	await expect(page).toHaveURL(/\/onboarding/);
	await axe(page);
	const next = page.getByRole('button', { name: 'Continuar' });
	await expect(page.getByText('Etapa 1 de 5')).toBeVisible();
	await next.click();
	await expect(page.getByText('Etapa 1 de 5')).toBeVisible();
	await page.getByLabel('Nome').fill('Teste E2E');
	await page.getByLabel(/masculino/i).check();
	await page.getByLabel(/nascimento/i).fill('1996-01-01');
	await next.click();
	await page.getByLabel(/altura/i).fill('180');
	await page.getByLabel('Peso (kg)').fill('80');
	await next.click();
	await page.getByLabel(/sentado/i).check();
	await page
		.getByRole('combobox', { name: 'Exercício 1', exact: true })
		.selectOption({ label: 'Musculação' });
	await page.getByLabel('Vezes por semana do exercício 1').fill('4');
	await page.getByRole('button', { name: '+ Adicionar exercício' }).click();
	await page
		.getByRole('combobox', { name: 'Exercício 2', exact: true })
		.selectOption({ label: 'Corrida' });
	await page.getByLabel('Minutos por sessão do exercício 2').fill('30');
	await page.getByLabel('Intensidade do exercício 2').selectOption({ label: 'Intensa' });
	await next.click();
	await axe(page);
	await next.click();
	await expect(page.getByText('Etapa 4 de 5')).toBeVisible();
	await page.getByLabel('Perder gordura').check();
	await page.getByLabel('Ganhar massa muscular').check();
	await expect(page.locator('.plan')).toContainText('Recomposição corporal');
	await page.getByLabel('Ganhar massa muscular').uncheck();
	await expect(page.locator('.plan')).toContainText('Perder gordura');
	await page.getByLabel('Peso-alvo (kg)').fill('74');
	await next.click();
	await expect(page.getByText('Etapa 5 de 5')).toBeVisible();
	await expect(page.getByText(/cerca de 10 semanas/)).toBeVisible();
	await axe(page);
	await page.getByRole('button', { name: 'Salvar e começar' }).click();
	await expect(page).toHaveURL(/\/$/);
	await page.goto('/perfil');
	await expect(page.getByText(/alvo 74 kg \(≈ 10 semanas\)/)).toBeVisible();
	await expect(
		page.getByText(/Musculação 4×\/sem, 60 min, moderada; Corrida 3×\/sem, 30 min, intensa/)
	).toBeVisible();
	await axe(page);

	await page.goto('/alimentos');
	await axe(page);
	await page.getByRole('searchbox').fill('arroz integral cozido');
	await page.getByRole('link', { name: /Arroz, integral, cozido/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Arroz, integral, cozido');
	await axe(page);
	await expect(page.getByRole('radio', { name: /colher de sopa/ })).toBeChecked();
	await page.getByRole('radio', { name: 'gramas' }).check();
	await page.getByLabel('Quantidade', { exact: true }).fill('150');
	await expect(page.locator('output .kcal')).toHaveText('186');
	await page.getByRole('radio', { name: 'Almoço' }).check();
	await page.getByRole('button', { name: /Adicionar ao almoço/ }).click();

	await expect(page).toHaveURL(/\/refeicoes\/\d{4}-\d{2}-\d{2}/);
	await expect(page.locator('.total')).toContainText('186');
	await axe(page);

	await page.getByText('Arroz, integral, cozido').click();
	const portion = page.locator('details[open]').getByLabel('Quantidade', { exact: true });
	await portion.fill('6000');
	await page.getByRole('button', { name: 'Salvar porção' }).click();
	await expect(
		page.locator('details[open]').getByText(/Quantidade entre 1 e 5.000 g/)
	).toBeVisible();
	await expect(page.locator('.total')).toContainText('186');
	await portion.fill('150');
	await page.getByRole('button', { name: 'Aumentar' }).click();
	await expect(page.locator('details[open] output .kcal')).toHaveText('198');
	await axe(page);
	await page.getByRole('button', { name: 'Salvar porção' }).click();
	await expect(page.locator('.total')).toContainText('198');
	await expect(page.getByText(/160 g · P/)).toBeVisible();

	await page.goto('/');
	await expect(page.locator('.display').first()).toHaveText('198');
	await axe(page);
	await page
		.locator('.sidebar')
		.getByRole('button', { name: /peso de hoje/i })
		.click();
	await expect(page.locator('#weight')).toBeVisible();
	await axe(page);
	await page.locator('#weight').getByLabel('Peso (kg)').fill('79,5');
	await page
		.locator('#weight')
		.getByRole('button', { name: /^(Registrar|Atualizar) peso$/ })
		.click();
	await expect(page.locator('#weight').getByRole('status')).toHaveText('Peso registrado.');
	await expect(page.locator('#weight .now')).toContainText('79,5');
	await expect(page.locator('.sidebar .scale')).toContainText('79,5');

	await page.locator('#weight').getByRole('link', { name: 'Ver evolução' }).click();
	await expect(page).toHaveURL(/\/progresso/);
	await expect(page.locator('#weight')).toBeHidden();
	await expect(page.getByText(/1\s+dia registrado/)).toBeVisible();
	await expect(page.getByRole('row', { name: /Calorias/ })).toContainText('198 kcal');
	await axe(page);

	await page.goto('/alimentos');
	await page.getByRole('searchbox').fill('ovo galinha inteiro cru');
	await page.getByRole('link', { name: /Ovo, de galinha, inteiro, cru/ }).click();
	await expect(page.getByRole('radio', { name: /unidade/ })).toBeChecked();
	await page.getByRole('button', { name: '5 unidades' }).click();
	await expect(page.locator('output')).toContainText('322');
	await expect(page.locator('output')).toContainText('225 g');
	await axe(page);
	await page.getByRole('radio', { name: 'Café' }).check();
	await page.getByRole('button', { name: /Adicionar ao café/ }).click();
	await expect(page.getByText(/5 unidades · 225 g · P/)).toBeVisible();
	await expect(page.locator('.total')).toContainText('520');

	await page.getByRole('link', { name: 'Montar dieta', exact: true }).click();
	await expect(page).toHaveURL(/\/dieta\?dia=[1-7]/);
	await axe(page);
	await page.getByRole('link', { name: 'Adicionar ao café da manhã' }).click();
	await page.getByRole('searchbox').fill('ovo galinha inteiro cru');
	await page.getByRole('link', { name: /Ovo, de galinha, inteiro, cru/ }).click();
	await page.getByRole('button', { name: '2 unidades' }).click();
	await page.getByRole('button', { name: /Pôr na dieta de/ }).click();
	await expect(page).toHaveURL(/\/dieta\?dia=[1-7]/);
	await expect(page.getByText(/2 unidades · 90 g/)).toBeVisible();

	await page.goto('/refeicoes');
	await expect(page.locator('p.diet')).toContainText('0 de 1 item comido');
	await expect(page.locator('.total')).toContainText('520');
	await axe(page);
	await page.getByRole('button', { name: 'Comi: Ovo, de galinha, inteiro, cru' }).click();
	await expect(page.locator('.total')).toContainText('649');
	await expect(page.getByRole('button', { name: /^Comi: Ovo/ })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await axe(page);
	await page.getByRole('button', { name: /^Comi: Ovo/ }).click();
	await expect(page.locator('.total')).toContainText('520');

	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await page.waitForLoadState('networkidle');
	await page.context().setOffline(true);
	await page.getByRole('button', { name: /^Comi: Ovo/ }).click();
	await expect(page.locator('.total')).toContainText('649');
	await expect(page.getByRole('status')).toContainText('Sem internet');
	await page.locator('.sidebar').getByRole('link', { name: 'Hoje' }).click();
	await expect(page.locator('.display').first()).toHaveText('649');
	await page.reload();
	await expect(page.locator('.display').first()).toHaveText('649');
	await page.locator('.sidebar').getByRole('link', { name: 'Refeições' }).click();
	await page.getByRole('link', { name: 'Minha dieta' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dieta');
	await expect(page.getByText(/2 unidades · 90 g/)).toBeVisible();
	await page.context().setOffline(false);
	await expect.poll(() => page.evaluate(() => localStorage.getItem('nutrilift:queue'))).toBe('[]');
	await page.goto('/refeicoes');
	await expect(page.locator('.total')).toContainText('649');
	await page.getByRole('button', { name: /^Comi: Ovo/ }).click();
	await expect(page.locator('.total')).toContainText('520');

	await page.route('**/*?/check', (r) => r.abort());
	await page.getByRole('button', { name: /^Comi: Ovo/ }).click();
	await expect(page.locator('.total')).toContainText('649');
	await expect(page.getByRole('status')).toContainText('Conexão instável');
	await page.unroute('**/*?/check');
	await page.context().setOffline(true);
	await page.context().setOffline(false);
	await expect(page.getByRole('status')).toBeHidden();
	await page.reload();
	await expect(page.locator('.total')).toContainText('649');
	await page.getByRole('button', { name: /^Comi: Ovo/ }).click();
	await expect(page.locator('.total')).toContainText('520');

	await page.getByRole('link', { name: 'Minha dieta' }).click();
	await expect(page.getByRole('link', { name: 'Minha dieta' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.getByRole('button', { name: 'Copiar para outros dias' }).click();
	await page.locator('input[name=to]').first().check();
	await page.getByRole('button', { name: 'Copiar', exact: true }).click();
	await expect(page.getByRole('status')).toHaveText('Dieta copiada para 1 dia.');

	await page.goto('/treinos');
	await expect(page).toHaveURL(/\/treinos\/dia\/\d{4}-\d{2}-\d{2}$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Descanso');
	await page.getByRole('link', { name: /^Montar a rotina de/ }).click();
	await expect(page).toHaveURL(/\/treinos\/rotina\?dia=[1-7]$/);
	await page
		.getByRole('combobox', { name: 'Exercício' })
		.selectOption({ label: 'Supino reto com barra' });
	await page.getByLabel('Séries').fill('3');
	await page.getByLabel('Repetições').fill('10');
	await page.getByLabel('Carga (kg)').fill('60');
	await page.getByRole('button', { name: /^Pôr na rotina de/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Peito');
	await expect(page.locator('.list').getByText('3 × 10')).toBeVisible();
	await expect(page.locator('.board [aria-current=page]')).toContainText('Supino reto com barra');
	await page.locator('.list summary', { hasText: 'Supino reto com barra' }).click();
	await page.getByLabel('Carga da série 3 (kg)').fill('70');
	await page.getByRole('button', { name: 'Salvar' }).click();
	await expect(page.locator('.list').getByText('60–70 kg')).toBeVisible();
	await page.getByRole('button', { name: '+ Série' }).click();
	await expect(page.getByLabel('Repetições da série 4')).toBeVisible();
	await page.getByRole('button', { name: '− Série' }).click();
	await expect(page.getByLabel('Repetições da série 4')).toHaveCount(0);
	await axe(page);
	await page.getByRole('link', { name: 'Treino do dia' }).click();
	await expect(page).toHaveURL(/\/treinos\/dia\//);
	await expect(page.locator('.status')).toContainText('0 de 1');
	await page.getByRole('button', { name: 'Fiz: Supino reto com barra' }).click();
	await expect(page.locator('.status')).toContainText('1.900 kg');
	await expect(page.getByText('10 × 60 · 10 × 60 · 10 × 70')).toBeVisible();
	await page.getByRole('button', { name: /série 3 de Supino/ }).click();
	const pop = page.locator('[popover]:popover-open');
	await pop.getByLabel('Repetições').fill('8');
	await axe(page);
	await pop.getByRole('button', { name: 'Salvar série' }).click();
	await expect(pop).toHaveCount(0);
	await expect(page.locator('.status')).toContainText('1.760 kg');
	await page
		.getByRole('combobox', { name: 'Exercício' })
		.selectOption({ label: 'Outro (digitar o nome)' });
	await page.getByLabel('Nome do exercício').fill('Remada cavalinho');
	await page.getByLabel('Grupo muscular').selectOption({ label: 'Costas' });
	await page.locator('#extra').getByLabel('Repetições').fill('8');
	await page.getByRole('button', { name: 'Adicionar série' }).click();
	await expect(page.getByText('Fora da rotina')).toBeVisible();
	await expect(page.locator('.sheet-list .name', { hasText: 'Remada cavalinho' })).toBeVisible();
	await expect(page.locator('.status')).toContainText('2.320 kg');
	await axe(page);
	await page.getByRole('link', { name: 'Histórico e recordes' }).click();
	await expect(page).toHaveURL(/\/treinos\/historico$/);
	await expect(page.getByText('2.320 kg').first()).toBeVisible();
	await axe(page);
	await page.goto('/treinos');
	await page.waitForLoadState('networkidle');
	await page.context().setOffline(true);
	await page.locator('#extra').getByLabel('Repetições').fill('8');
	await page.locator('#extra').getByLabel('Carga (kg)').fill('20');
	await page.locator('#extra').getByRole('button', { name: 'Adicionar série' }).click();
	await expect(page.locator('.status')).toContainText('2.480 kg');
	await expect(page.locator('.chip.pending')).toHaveText('8 × 20');
	const extra = page.locator('#extra');
	await extra
		.getByRole('combobox', { name: 'Exercício' })
		.selectOption({ label: 'Outro (digitar o nome)' });
	await extra.getByLabel('Nome do exercício').fill('Puxada neutra');
	await extra.getByLabel('Grupo muscular').selectOption({ label: 'Costas' });
	await extra.getByLabel('Repetições').fill('10');
	await extra.getByLabel('Carga (kg)').fill('30');
	await extra.getByRole('button', { name: 'Adicionar série' }).click();
	await expect(page.locator('.status')).toContainText('2.780 kg');
	await expect(extra.getByRole('combobox', { name: 'Exercício' })).toHaveValue('new');
	await expect(extra.getByLabel('Nome do exercício')).toHaveValue('Puxada neutra');
	await page.getByRole('link', { name: 'Histórico e recordes' }).click();
	await expect(page.getByText('2.320 kg').first()).toBeVisible();
	await page.context().setOffline(false);
	await expect.poll(() => page.evaluate(() => localStorage.getItem('nutrilift:queue'))).toBe('[]');
	await expect(page.getByText('2.780 kg').first()).toBeVisible();
	await page.setViewportSize({ width: 320, height: 720 });
	for (const path of [
		'/',
		'/refeicoes',
		'/alimentos/TACO-489',
		'/treinos',
		'/treinos/rotina',
		'/treinos/historico',
		'/dieta',
		'/progresso',
		'/perfil'
	]) {
		await page.goto(path);
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width, `largura de ${path} em 320 px`).toBeLessThanOrEqual(320);
	}
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/treinos');
	await expect(page.locator('#extra')).toBeHidden();
	await page.getByRole('button', { name: 'Fiz outro exercício' }).click();
	await expect(page.locator('#extra')).toBeVisible();
	await axe(page);
	await page.locator('#extra').getByRole('button', { name: 'Adicionar série' }).click();
	await expect(page.locator('#extra')).toBeHidden();
	await page.locator('.mobile-header').getByRole('button', { name: 'Peso de hoje' }).click();
	await expect(page.locator('#weight .now')).toContainText('79,5');
	await page.locator('#weight').getByRole('button', { name: 'Fechar' }).click();
	await page.setViewportSize({ width: 1280, height: 720 });

	await page.goto('/coach');
	await expect(page.getByText(/não está configurado/)).toBeVisible();
	await axe(page);

	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await page.goto('/progresso');
	await page.context().setOffline(true);
	await page.reload();
	await expect(page.getByRole('status')).toContainText('Sem internet');
	await expect(page.getByRole('heading', { name: 'Progresso', level: 1 })).toBeVisible();
	await page.goto('/alimentos/TACO-2');
	await expect(page.getByText(/ainda não foi aberta/)).toBeVisible();
	await page.context().setOffline(false);
});
