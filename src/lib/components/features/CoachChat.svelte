<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { onMount, tick, untrack } from 'svelte';
	import { canDictate, canSpeak, dictate, speak, stopSpeaking } from '#lib/voice.ts';
	import { field } from '#lib/utils/form.ts';
	import { COACH_SCREENS, type CoachScreen } from '#lib/coachScreens.ts';
	import type { ChatMessage } from '#lib/server/ai/provider.ts';
	import type { MealView, Proposal } from '#lib/server/coachTools.ts';
	import type { AiModel } from '#lib/aiModels.ts';
	import DietPlan from './DietPlan.svelte';

	type Props = {
		coach: {
			models: AiModel[];
			messages: (ChatMessage & { id: number })[];
			proposals: Proposal[];
			remaining: number;
			maxQuestion: number;
		};
		screen: CoachScreen;
		compact?: boolean;
		form?: {
			question?: string;
			error?: string;
			proposalError?: string;
			proposalId?: number;
		} | null;
	};
	let { coach, screen, compact = false, form = null }: Props = $props();

	const KIND_TITLE = {
		profile: 'Mudança no perfil',
		diet: 'Nova dieta',
		routine: 'Nova rotina de treino',
		meal: 'Refeição registrada',
		weight: 'Peso registrado',
		workout: 'Treino registrado'
	};
	const dietView = (payload: unknown) =>
		(payload as { view?: MealView[] } | null)?.view?.length
			? (payload as { view: MealView[] }).view
			: null;
	const STATUS = { dismissed: 'Descartada', undone: 'Desfeita' } as const;

	let pending = $state<string | null>(null);
	let question = $state(untrack(() => form?.question ?? ''));
	let error = $state('');
	let proposalErrors = $state<Record<number, string>>({});
	const errOf = (id: number) =>
		proposalErrors[id] ?? (form?.proposalId === id ? form.proposalError : '');
	let list = $state<HTMLElement>();
	const shortcuts = $derived(COACH_SCREENS[screen].shortcuts);
	const awaiting = $derived(
		coach.proposals.some(
			(p) => p.status === 'pending' && p.message_id === coach.messages.at(-1)?.id
		)
	);
	let input = $state<HTMLTextAreaElement>();
	const MODEL_KEY = 'nutrilift:model';
	let model = $state(untrack(() => coach.models[0]?.id ?? ''));
	onMount(() => {
		const saved = localStorage.getItem(MODEL_KEY);
		if (coach.models.some((m) => m.id === saved)) model = saved!;
	});
	const pickModel = () => localStorage.setItem(MODEL_KEY, model);

	let voice = $state({ dictate: false, speak: false });
	let stopListening = $state<(() => void) | null>(null);
	let speakingId = $state<number | null>(null);
	let askForm = $state<HTMLFormElement>();
	let byVoice = false;
	onMount(() => {
		voice = { dictate: canDictate(), speak: canSpeak() };
		return () => voice.speak && stopSpeaking();
	});

	function toggleListening() {
		if (stopListening) return stopListening();
		error = '';
		stopListening = dictate(
			(text) => (question = text),
			({ text, error: err }) => {
				stopListening = null;
				if (err) error = err;
				if (err || !text) return;
				question = text;
				byVoice = true;
				void tick().then(() => askForm?.requestSubmit());
			}
		);
	}

	function toggleSpeaking(m: { id: number; content: string }) {
		if (speakingId === m.id) return stopSpeaking();
		speakingId = m.id;
		speak(m.content, () => {
			if (speakingId === m.id) speakingId = null;
		});
	}

	$effect(() => {
		void coach.messages.length;
		void pending;
		void tick().then(() => list?.scrollTo({ top: list.scrollHeight }));
	});

	function sendOnEnter(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !matchMedia('(pointer: fine)').matches)
			return;
		e.preventDefault();
		if (!pending && question.trim()) askForm?.requestSubmit();
	}

	const ask: SubmitFunction = ({ formData }) => {
		formData.set('model', model);
		const voiced = byVoice;
		byVoice = false;
		pending = field(formData, 'question').trim();
		question = '';
		error = '';
		return async ({ result }) => {
			if (result.type === 'failure') {
				error = String(result.data?.error ?? '');
				question = String(result.data?.question ?? pending);
			} else if (result.type === 'error') error = 'Algo deu errado. Tente de novo.';
			await invalidateAll();
			pending = null;
			const answer = coach.messages.at(-1);
			if (voiced && voice.speak && result.type === 'success' && answer?.role === 'assistant')
				toggleSpeaking(answer);
		};
	};
	const resolve: SubmitFunction = ({ formData }) => {
		const id = Number(field(formData, 'id'));
		return async ({ result }) => {
			if (result.type === 'failure') proposalErrors[id] = String(result.data?.proposalError ?? '');
			await invalidateAll();
		};
	};
	const reload: SubmitFunction = () => async () => {
		await invalidateAll();
	};
</script>

{#if !coach.models.length}
	<p class="muted">
		O coach IA não está configurado neste servidor. Todo o resto do app funciona normalmente.
	</p>
{:else}
	<div class="chat-box" class:compact>
		<ol class="chat" aria-live="polite" bind:this={list}>
			{#if !coach.messages.length && !pending}
				<li class="muted intro">
					Pergunte sobre alimentação, dieta ou treino de qualquer modalidade, ou conte o que comeu,
					treinou ou pesou para registrar. O coach vê seu perfil, suas metas, sua dieta, sua rotina
					e o que você registrou, mas não vê seu nome nem seu e-mail. Peça uma dieta ou um treino:
					ele monta, mostra e só aplica quando você disser "sim". O que você contar que comeu,
					treinou ou pesou ele registra na hora, e tudo tem "Desfazer".
				</li>
			{/if}
			{#each coach.messages as m (m.id)}
				<li class={m.role}>
					<span class="sr-only">{m.role === 'user' ? 'Você:' : 'Coach:'}</span>{m.content}
					{#if m.role === 'assistant' && voice.speak}
						<button
							type="button"
							class="link label listen"
							aria-pressed={speakingId === m.id}
							onclick={() => toggleSpeaking(m)}
						>
							{speakingId === m.id ? 'Parar' : 'Ouvir'}
						</button>
					{/if}
				</li>
				{#each coach.proposals.filter((p) => p.message_id === m.id) as p (p.id)}
					<li class="proposal" class:resolved={p.status !== 'pending'}>
						<h3>{KIND_TITLE[p.kind]}</h3>
						{#if dietView(p.payload)}
							<DietPlan view={dietView(p.payload)!} />
							{#if (p.payload as { remove?: unknown[] }).remove?.length}
								<p class="label">Substitui o que você tinha nessas refeições.</p>
							{/if}
						{:else}
							<ul>
								{#each p.lines as line, i (i)}<li>{line}</li>{/each}
							</ul>
						{/if}
						{#if errOf(p.id)}<p class="error" role="alert">{errOf(p.id)}</p>{/if}
						{#if p.status === 'pending'}
							<div class="actions">
								<form method="POST" action="/coach?/apply" use:enhance={resolve}>
									<input type="hidden" name="id" value={p.id} />
									<button class="btn btn-primary">Aplicar</button>
								</form>
								<form method="POST" action="/coach?/dismiss" use:enhance={resolve}>
									<input type="hidden" name="id" value={p.id} />
									<button class="btn">Descartar</button>
								</form>
							</div>
						{:else if p.status === 'applied'}
							<div class="actions">
								<p class="label status">Aplicada</p>
								<form method="POST" action="/coach?/undo" use:enhance={resolve}>
									<input type="hidden" name="id" value={p.id} />
									<button class="btn">Desfazer</button>
								</form>
							</div>
						{:else}
							<p class="label status">{STATUS[p.status]}</p>
						{/if}
					</li>
				{/each}
			{/each}
			{#if pending}
				<li class="user"><span class="sr-only">Você:</span>{pending}</li>
				<li class="assistant thinking">
					<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> Pensando…
				</li>
			{/if}
		</ol>

		<div class="compose">
			{#if error || form?.error}
				<div class="error-box" role="alert">
					<p>{error || form?.error}</p>
					{#if question.trim() && !pending}
						<button type="button" class="btn" onclick={() => askForm?.requestSubmit()}>
							Tentar de novo
						</button>
					{/if}
				</div>
			{/if}
			{#if coach.remaining > 0}
				<div class="shortcuts" class:quick={awaiting}>
					{#if awaiting && !pending}
						{#each [['sim', 'Sim, aplicar'], ['não', 'Não']] as [q, label] (q)}
							<form method="POST" action="/coach?/ask" use:enhance={ask}>
								<input type="hidden" name="question" value={q} />
								<input type="hidden" name="screen" value={screen} />
								<button class="btn" class:btn-primary={q === 'sim'}>{label}</button>
							</form>
						{/each}
						<button type="button" class="btn" onclick={() => input?.focus()}>
							Quero mudar algo
						</button>
					{:else}
						{#each shortcuts as s (s)}
							<form method="POST" action="/coach?/ask" use:enhance={ask}>
								<input type="hidden" name="question" value={s} />
								<input type="hidden" name="screen" value={screen} />
								<button class="btn" disabled={!!pending}>{s}</button>
							</form>
						{/each}
					{/if}
				</div>
				<form method="POST" action="/coach?/ask" use:enhance={ask} class="ask" bind:this={askForm}>
					<input type="hidden" name="screen" value={screen} />
					<label class="sr-only" for="q-{compact ? 'panel' : 'page'}">Sua pergunta</label>
					<textarea
						id="q-{compact ? 'panel' : 'page'}"
						name="question"
						rows="2"
						maxlength={coach.maxQuestion}
						placeholder={awaiting
							? 'Ex.: troque o frango por peixe'
							: 'Ex.: monte uma dieta para ganhar massa'}
						required
						aria-describedby="q-hint-{compact ? 'panel' : 'page'}"
						onkeydown={sendOnEnter}
						bind:this={input}
						bind:value={question}></textarea>
					<div class="row">
						<span class="label" id="q-hint-{compact ? 'panel' : 'page'}">
							<span class="keys">
								Enter envia, Shift+Enter quebra a linha ·&nbsp;
							</span>{coach.remaining}
							perguntas restantes em 24 h
						</span>
						<div class="send">
							<label class="sr-only" for="model-{compact ? 'panel' : 'page'}">Modelo de IA</label>
							<select
								id="model-{compact ? 'panel' : 'page'}"
								class="model"
								bind:value={model}
								onchange={pickModel}
								disabled={!!pending}
							>
								{#each coach.models as m (m.id)}
									<option value={m.id}>{m.label}</option>
								{/each}
							</select>
							{#if voice.dictate}
								<button
									type="button"
									class="btn mic"
									class:on={!!stopListening}
									aria-pressed={!!stopListening}
									aria-label={stopListening ? 'Parar de ouvir' : 'Falar a pergunta'}
									disabled={!!pending}
									onclick={toggleListening}
								>
									<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
										<path
											fill="currentColor"
											d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2Z"
										/>
									</svg>
								</button>
							{/if}
							<button class="btn btn-primary" disabled={!!pending}>Enviar</button>
						</div>
					</div>
				</form>
			{:else}
				<p class="muted">Você usou as 30 perguntas das últimas 24 horas. Volte mais tarde.</p>
			{/if}
			{#if coach.messages.length && !compact}
				<form method="POST" action="/coach?/clear" use:enhance={reload} class="clear">
					<button class="link label">Apagar conversa</button>
				</form>
			{/if}
		</div>
	</div>
{/if}

<style>
	.muted {
		color: var(--text-muted);
	}
	.compact {
		display: flex;
		flex-direction: column;
		height: min(72dvh, 640px);
	}
	@media (min-width: 1024px) {
		.compact {
			height: calc(100dvh - 130px);
		}
	}
	.chat-box:not(.compact) {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.chat-box:not(.compact) .chat {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		margin-top: 0;
	}
	.chat-box:not(.compact) .compose {
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	@media (min-width: 1024px) {
		.chat-box:not(.compact) .chat {
			padding-right: 8px;
		}
		.chat-box:not(.compact) .assistant,
		.chat-box:not(.compact) .proposal,
		.chat-box:not(.compact) .intro {
			max-width: 75ch;
		}
		.chat-box:not(.compact) .user {
			max-width: 60%;
		}
	}
	.compact .chat {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		margin-top: 0;
	}
	.compact .compose {
		padding-top: 8px;
		border-top: 1px solid var(--line);
	}
	.chat {
		position: relative;
		list-style: none;
		padding: 0;
		margin: var(--space) 0;
		display: grid;
		align-content: start;
		gap: 12px;
	}
	.chat li {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		line-height: 1.5;
	}
	.chat .intro {
		white-space: normal;
	}
	.proposal {
		display: grid;
		gap: 8px;
		padding: 14px 16px;
		border: 1px solid var(--primary);
		border-radius: var(--radius);
		white-space: normal;
	}
	.proposal.resolved {
		border-color: var(--surface-2);
	}
	.proposal h3 {
		margin: 0;
		font-size: 1rem;
	}
	.proposal ul {
		margin: 0;
		padding-left: 1.1em;
		display: grid;
		gap: 4px;
	}
	.proposal .actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.proposal .status {
		margin: 0;
	}
	.user {
		justify-self: end;
		max-width: 85%;
		background: var(--surface-2);
		padding: 10px 14px;
		border-radius: 14px 14px 4px 14px;
	}
	.assistant {
		padding: 4px 0 4px 14px;
		border-left: 2px solid var(--line);
	}
	.thinking {
		color: var(--text-muted);
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.dots {
		display: inline-flex;
		gap: 4px;
	}
	.dots i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.4;
	}
	@media (prefers-reduced-motion: no-preference) {
		.dots i {
			animation: blink 1.2s ease-in-out infinite;
		}
		.dots i:nth-child(2) {
			animation-delay: 0.2s;
		}
		.dots i:nth-child(3) {
			animation-delay: 0.4s;
		}
	}
	@keyframes blink {
		40% {
			opacity: 1;
		}
	}
	@media not (pointer: fine) {
		.keys {
			display: none;
		}
	}
	.error-box {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin: 0 0 8px;
		padding: 10px 14px;
		border: 1px solid #ff8a80;
		border-radius: var(--radius);
	}
	.error-box p {
		margin: 0;
	}
	.shortcuts {
		display: flex;
		flex-wrap: nowrap;
		overflow-x: auto;
		gap: 8px;
		margin: 0 0 8px;
		padding-bottom: 2px;
	}
	.shortcuts .btn {
		font-size: var(--fs-label);
		white-space: nowrap;
	}
	textarea {
		width: 100%;
		resize: none;
		font: inherit;
		field-sizing: content;
		min-height: calc(2lh + 16px);
		max-height: calc(8lh + 16px);
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space);
		margin-top: 8px;
	}
	.row {
		flex-wrap: wrap;
	}
	.send {
		display: flex;
		gap: 8px;
		margin-left: auto;
	}
	.model {
		max-width: 11rem;
		font-size: var(--fs-label);
	}
	.mic {
		min-width: var(--touch);
		padding: 0;
		display: grid;
		place-items: center;
	}
	.mic.on {
		background: var(--primary);
		color: var(--on-primary, #000);
		border-color: var(--primary);
	}
	@media (prefers-reduced-motion: no-preference) {
		.mic.on {
			animation: pulse 1.2s ease-in-out infinite;
		}
	}
	@keyframes pulse {
		50% {
			box-shadow: 0 0 0 6px color-mix(in srgb, var(--primary) 30%, transparent);
		}
	}
	.listen {
		display: block;
		margin-top: 2px;
		min-height: 32px;
		color: var(--text-muted);
	}
	.clear {
		margin-top: 4px;
	}
	.link {
		background: none;
		border: 0;
		padding: 0;
		min-height: var(--touch);
		text-decoration: underline;
		cursor: pointer;
	}
</style>
