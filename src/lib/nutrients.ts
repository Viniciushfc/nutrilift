export const MICRO_LABELS: Record<string, [label: string, unit: string]> = {
	colesterol_mg: ['Colesterol', 'mg'],
	calcio_mg: ['Cálcio', 'mg'],
	magnesio_mg: ['Magnésio', 'mg'],
	manganes_mg: ['Manganês', 'mg'],
	fosforo_mg: ['Fósforo', 'mg'],
	ferro_mg: ['Ferro', 'mg'],
	potassio_mg: ['Potássio', 'mg'],
	cobre_mg: ['Cobre', 'mg'],
	zinco_mg: ['Zinco', 'mg'],
	retinol_mcg: ['Retinol', 'µg'],
	rae_mcg: ['Vitamina A (RAE)', 'µg'],
	tiamina_mg: ['Tiamina (B1)', 'mg'],
	riboflavina_mg: ['Riboflavina (B2)', 'mg'],
	piridoxina_mg: ['Piridoxina (B6)', 'mg'],
	niacina_mg: ['Niacina (B3)', 'mg'],
	vit_c_mg: ['Vitamina C', 'mg']
};

export const SOURCE_TEXT = {
	TACO: 'Tabela Brasileira de Composição de Alimentos – TACO, 4ª ed. NEPA/UNICAMP, 2011.',
	USDA: 'U.S. Department of Agriculture, Agricultural Research Service. FoodData Central.'
} as const;
export const sourceOf = (code: string) => (code.startsWith('USDA-') ? 'USDA' : 'TACO');
