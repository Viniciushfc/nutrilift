<script lang="ts">
	import BottomNav from '#lib/components/ui/BottomNav.svelte';
	import Sidebar from '#lib/components/ui/Sidebar.svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/ui/Icon.svelte';
	import { coachItem, weightIcon } from '#lib/utils/nav.ts';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import WeightCheckin from '#lib/components/features/WeightCheckin.svelte';
	import CoachChat from '#lib/components/features/CoachChat.svelte';
	import { COACH_SCREENS, screenOf } from '#lib/coachScreens.ts';
	import { page } from '$app/state';
	import { fmtDec } from '#lib/utils/format.ts';
	import { signedKg, weightStatus } from '#lib/utils/weight.ts';
	import { online } from 'svelte/reactivity/window';
	import { invalidateAll, preloadData } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import { loadQueue, offline, sendQueue } from '#lib/state/offline.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const w = $derived(weightStatus(data.weights, data.today));
	const screen = $derived(screenOf(page.route.id));
	const onCoachPage = $derived(screen === 'coach');

	const today = $derived(data.today);
	onMount(() => {
		loadQueue();
		if (!navigator.onLine) void invalidateAll();
	});
	$effect(() => {
		if (!online.current) return;
		const day = today;
		untrack(() => {
			void sendQueue();
			for (const href of [
				resolve('/(app)'),
				resolve('/(app)/refeicoes'),
				resolve('/(app)/refeicoes/[data]', { data: day }),
				resolve('/(app)/treinos'),
				resolve('/(app)/treinos/dia/[data]', { data: day }),
				resolve('/(app)/dieta'),
				...[1, 2, 3, 4, 5, 6, 7].map((d) => `${resolve('/(app)/dieta')}?dia=${d}`),
				resolve('/(app)/treinos/rotina'),
				...[1, 2, 3, 4, 5, 6, 7].map((d) => `${resolve('/(app)/treinos/rotina')}?dia=${d}`),
				resolve('/(app)/treinos/historico'),
				resolve('/(app)/progresso')
			])
				void preloadData(href).catch(() => {});
		});
	});
</script>

<div class="shell" class:fit={onCoachPage}>
	<div class="sidebar-slot">
		<Sidebar>
			<button type="button" class="scale" popovertarget="weight" class:due={!w.current}>
				<span class="scale-top">
					<Icon path={weightIcon} size={20} />
					{w.current ? 'Peso de hoje' : 'Registrar peso de hoje'}
				</span>
				{#if w.current}
					<span class="scale-value">
						<b>{fmtDec(w.current.weight_kg)}</b> kg
						{#if w.delta != null}<span class="label">{signedKg(w.delta)} kg</span>{/if}
					</span>
				{:else if w.previous}
					<span class="label">Último: {fmtDec(w.previous.weight_kg)} kg</span>
				{/if}
			</button>
		</Sidebar>
	</div>
	<header class="mobile-header">
		<a href={resolve('/(app)')}>
			<img src="/logo-horizontal.webp" alt="Nutrilift" width="101" height="29" />
		</a>
		<div class="actions">
			<button
				type="button"
				class="icon-btn"
				class:due={!w.current}
				popovertarget="weight"
				aria-label={w.current ? 'Peso de hoje' : 'Registrar peso de hoje'}
			>
				<Icon path={weightIcon} />
			</button>
			{#if !onCoachPage}
				<button type="button" class="icon-btn" popovertarget="coach" aria-label={coachItem.label}>
					<Icon path={coachItem.icon} />
				</button>
			{/if}
		</div>
	</header>
	<main>
		{#if online.current === false}
			<p class="offline" role="status">
				Sem internet. Você está vendo dados salvos. Marcações e séries novas ficam neste aparelho e
				são enviadas quando a conexão voltar.
			</p>
		{:else if offline.stuck && offline.queue.length}
			<p class="offline" role="status">
				Conexão instável. O que você registrou está salvo neste aparelho e serão enviadas assim que
				der.
			</p>
		{/if}
		{@render children()}
	</main>
	<div class="bottom-slot"><BottomNav /></div>
	<Sheet id="weight" title="Peso de hoje">
		<WeightCheckin weights={data.weights} today={data.today} />
	</Sheet>
	{#if !onCoachPage}
		<button type="button" class="coach-fab" popovertarget="coach">
			<Icon path={coachItem.icon} size={20} /> Coach
		</button>
		<Sheet
			id="coach"
			side
			title={COACH_SCREENS[screen].label ? `Coach · ${COACH_SCREENS[screen].label}` : 'Coach IA'}
		>
			<CoachChat coach={data.coach} {screen} compact />
			<a class="label full" href={resolve(coachItem.route)}>Abrir a conversa inteira</a>
		</Sheet>
	{/if}
</div>

<style>
	.shell {
		min-height: 100dvh;
	}
	main {
		padding: var(--space);
		padding-bottom: calc(var(--nav-height) + env(safe-area-inset-bottom) + var(--space));
		max-width: 1280px;
	}
	.sidebar-slot {
		display: none;
	}
	.shell.fit {
		height: 100dvh;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.fit main {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.offline {
		margin: 0 0 var(--space);
		padding: 10px 14px;
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--fs-label);
	}
	.mobile-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 56px;
		padding: env(safe-area-inset-top) var(--space) 0;
	}
	.mobile-header > a {
		display: block;
		padding: 6px 0;
	}
	.actions {
		display: flex;
		gap: 4px;
		margin-right: -10px;
	}
	.icon-btn {
		position: relative;
		display: grid;
		place-items: center;
		width: var(--touch);
		height: var(--touch);
		padding: 0;
		border: 0;
		border-radius: 12px;
		background: none;
		color: var(--primary);
	}
	.due::after {
		content: '';
		position: absolute;
		top: 10px;
		right: 9px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--primary);
		box-shadow: 0 0 0 2px var(--bg);
	}
	.icon-btn.due {
		color: var(--text);
	}
	.scale {
		position: relative;
		display: grid;
		gap: 2px;
		width: 100%;
		padding: 12px;
		border: 1px solid var(--surface-2);
		border-radius: 12px;
		background: none;
		color: var(--text);
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.scale:hover {
		background: var(--surface-2);
	}
	.scale-top {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: var(--fs-label);
		font-weight: 600;
	}
	.scale-top :global(svg) {
		color: var(--primary);
	}
	.scale-value {
		display: flex;
		align-items: baseline;
		gap: 4px;
	}
	.scale-value .label {
		margin-left: auto;
	}
	.scale-value b {
		font-size: 1.75rem;
		font-weight: 800;
		font-stretch: 125%;
		font-variant-numeric: tabular-nums;
	}
	.scale.due {
		border-color: var(--primary);
	}
	.scale.due::after {
		top: 12px;
		right: 12px;
		box-shadow: 0 0 0 2px var(--surface);
	}
	.coach-fab {
		display: none;
	}
	.full {
		display: inline-block;
		margin-top: 8px;
		color: var(--text-muted);
	}
	.mobile-header img {
		display: block;
		height: 29px;
		width: auto;
	}
	@media (min-width: 1024px) {
		.shell {
			display: grid;
			grid-template-columns: var(--sidebar-width) 1fr;
		}
		.sidebar-slot {
			display: block;
		}
		.shell.fit {
			display: grid;
		}
		.fit main {
			height: 100dvh;
		}
		.bottom-slot,
		.mobile-header {
			display: none;
		}
		.coach-fab {
			position: fixed;
			right: 24px;
			bottom: 24px;
			display: inline-flex;
			align-items: center;
			gap: 8px;
			min-height: 48px;
			padding: 0 20px;
			border: 0;
			border-radius: 999px;
			background: var(--primary);
			color: var(--on-primary);
			font: inherit;
			font-weight: 700;
			cursor: pointer;
			box-shadow: 0 6px 20px rgb(0 0 0 / 0.35);
		}
		main {
			max-width: none;
			padding: calc(var(--space) * 2) calc(var(--space) * 2.5);
		}
	}
</style>
