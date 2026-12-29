<script lang="ts">
	import type { ChipColor } from './tournament';

	let { color, size = 44, label }: { color: ChipColor; size?: number; label?: string } = $props();

	const fill: Record<ChipColor, string> = {
		red: '#c8323c',
		green: '#1f8a55',
		black: '#1b1d22',
		gray: '#8b929c'
	};
</script>

<svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
	<circle cx="50" cy="50" r="48" fill={fill[color]} stroke="rgba(0,0,0,.45)" stroke-width="2" />
	<circle
		cx="50"
		cy="50"
		r="41"
		fill="none"
		stroke="#f4efe2"
		stroke-width="13"
		stroke-dasharray="17 25.9"
	/>
	<circle cx="50" cy="50" r="30" fill={fill[color]} stroke="#f4efe2" stroke-width="2.5" />
	{#if label}
		<text x="50" y="59" text-anchor="middle" font-size="25" font-weight="800" fill="#fff">
			{label}
		</text>
	{/if}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.45));
	}
</style>
