<script lang="ts">
	let { title, text }: { title: string; text: string } = $props();
</script>

<section class="empty">
	<h1>{title}</h1>
	<p>{text}</p>
</section>

<style>
	.empty {
		padding: calc(var(--space) * 2) var(--space);
		border-radius: var(--radius);
		background: var(--surface);
	}
	p {
		margin: 0;
		color: var(--text-muted);
	}
</style>
