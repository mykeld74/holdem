<script lang="ts">
	import ClockFace from './ClockFace.svelte';
	import type { Game } from './game.svelte';
	import { unlockAudio } from './sound';
	import { SCHEDULE } from './tournament';

	let { game }: { game: Game } = $props();

	function start() {
		unlockAudio();
		game.toggle();
	}
</script>

<section>
	<ClockFace {game} />
	<div class="controls">
		<button class="primary" onclick={start}>{game.running ? 'Pause' : 'Start'}</button>
		<button onclick={() => game.goTo(game.live.index - 1)} disabled={game.live.index === 0}>
			‹ Prev
		</button>
		<button onclick={() => game.addTime(-60_000)}>−1 min</button>
		<button onclick={() => game.addTime(60_000)}>+1 min</button>
		<button
			onclick={() => game.goTo(game.live.index + 1)}
			disabled={game.live.index === SCHEDULE.length - 1}
		>
			Next ›
		</button>
	</div>
</section>

<style>
	.controls {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
	}
	.controls button {
		min-height: 3rem;
	}
	.controls .primary {
		grid-column: 1 / -1;
		font-size: 1.3rem;
		min-height: 3.6rem;
	}
</style>
