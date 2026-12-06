<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';

	let {
		id,
		title,
		inline = false,
		side = false,
		children
	}: { id: string; title: string; inline?: boolean; side?: boolean; children: Snippet } = $props();

	let el = $state<HTMLElement>();
	afterNavigate(({ type }) => {
		if (type !== 'enter' && el?.matches(':popover-open')) el.hidePopover();
	});
	function ontoggle(e: ToggleEvent) {
		if (e.newState === 'open' && !el?.contains(document.activeElement)) el?.focus();
	}
</script>

<div
	bind:this={el}
	{id}
	popover
	tabindex="-1"
	{ontoggle}
	class="sheet"
	class:inline
	class:side
	aria-labelledby="{id}-title"
>
	<header>
		<h2 id="{id}-title">{title}</h2>
		<button
			type="button"
			class="close"
			popovertarget={id}
			popovertargetaction="hide"
			aria-label="Fechar"
		>
			×
		</button>
	</header>
	{@render children()}
</div>

<style>
	.sheet {
		border: 0;
		padding: 8px 16px calc(20px + env(safe-area-inset-bottom));
		background: var(--surface);
		color: var(--text);
	}
	.sheet {
		position: fixed;
		inset: auto 0 0;
		width: 100%;
		max-width: none;
		max-height: 88dvh;
		margin: 0;
		overflow-y: auto;
		border-radius: 20px 20px 0 0;
		translate: 0 100%;
		transition:
			translate 0.22s ease-out,
			display 0.22s allow-discrete,
			overlay 0.22s allow-discrete;
	}
	.sheet:popover-open {
		translate: 0 0;
	}
	@starting-style {
		.sheet:popover-open {
			translate: 0 100%;
		}
	}
	.sheet:focus {
		outline: none;
	}
	.sheet::backdrop {
		background: rgb(0 0 0 / 0.55);
	}
	@media (prefers-reduced-motion: no-preference) {
		.sheet::backdrop {
			transition:
				background 0.22s,
				display 0.22s allow-discrete,
				overlay 0.22s allow-discrete;
		}
		.sheet:not(:popover-open)::backdrop {
			background: transparent;
		}
		@starting-style {
			.sheet:popover-open::backdrop {
				background: transparent;
			}
		}
	}
	.sheet::before {
		content: '';
		display: block;
		width: 36px;
		height: 4px;
		margin: 0 auto 8px;
		border-radius: 2px;
		background: var(--line);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 8px;
	}
	h2 {
		margin: 0;
		font-size: 1.125rem;
		overflow-wrap: anywhere;
	}
	.close {
		flex: none;
		width: var(--touch);
		height: var(--touch);
		margin-right: -10px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-muted);
		font-size: 1.5rem;
		cursor: pointer;
	}
	@media (min-width: 1024px) {
		.sheet::before {
			display: none;
		}
		.sheet {
			translate: none;
			opacity: 0;
			transition:
				opacity 0.15s ease-out,
				display 0.15s allow-discrete,
				overlay 0.15s allow-discrete;
		}
		.sheet:popover-open {
			opacity: 1;
		}
		@starting-style {
			.sheet:popover-open {
				opacity: 0;
			}
		}
		.sheet {
			inset: 0;
			width: min(440px, calc(100vw - 48px));
			height: fit-content;
			margin: auto;
			padding: 20px 24px 24px;
			border: 1px solid var(--line);
			border-radius: var(--radius);
		}
		.sheet.side {
			opacity: 1;
			translate: 100% 0;
			transition:
				translate 0.22s ease-out,
				display 0.22s allow-discrete,
				overlay 0.22s allow-discrete;
		}
		.sheet.side:popover-open {
			translate: 0 0;
		}
		.sheet.side {
			inset: 0 0 0 auto;
			width: min(440px, 100vw);
			height: 100dvh;
			max-height: none;
			border-width: 0 0 0 1px;
			border-radius: 0;
		}
		@starting-style {
			.sheet.side:popover-open {
				translate: 100% 0;
			}
		}
		.sheet.inline,
		.sheet.inline:popover-open {
			display: block;
			position: static;
			inset: auto;
			width: auto;
			max-height: none;
			margin: 0;
			padding: 0;
			overflow: visible;
			border: 0;
			background: none;
			translate: none;
			opacity: 1;
			transition: none;
		}
		.inline .close {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet::backdrop {
			transition: none;
		}
	}
</style>
