<script lang="ts">
	import type { Game } from './game.svelte';
	import SeatChart from './SeatChart.svelte';
	import { ONE_TABLE_SEATS } from './tournament';
	import { tableSizes, tablesNeeded, type Advice } from './seating';

	let { game }: { game: Game } = $props();

	let confirming = $state(false);
	let needed = $derived(tablesNeeded(game.remainingPlayers, game.perTable));
	let stuck = $derived(game.s.multiTable && game.entrants > ONE_TABLE_SEATS);
	let inPlay = $derived(tableSizes(game.seated).length);

	const describe = (advice: Advice) =>
		advice.kind === 'final'
			? 'Time for the final table.'
			: advice.kind === 'break'
				? `Break table ${advice.table} and spread its players out.`
				: `Table ${advice.from} has two more than table ${advice.to}.`;

	const action = (advice: Advice) =>
		advice.kind === 'final'
			? 'Draw final table seats'
			: advice.kind === 'break'
				? `Break table ${advice.table}`
				: 'Move one player';

	// Drawing again moves everyone, so it takes a second tap.
	function drawSeats() {
		if (game.drawn && !confirming) {
			confirming = true;
			return;
		}
		confirming = false;
		game.drawSeats();
	}
</script>

<section class="panel">
	<header>
		<h2>Seating</h2>
		{#if game.s.multiTable}
			<select bind:value={game.s.seatsPerTable} aria-label="Most players at a table">
				{#each [6, 8, 9, 10] as seats (seats)}
					<option value={seats}>{seats} per table</option>
				{/each}
			</select>
		{/if}
	</header>

	<label class="switch">
		<input
			type="checkbox"
			checked={game.s.multiTable}
			disabled={stuck}
			onchange={(e) => game.setMultiTable(e.currentTarget.checked)}
		/>
		Multiple tables
	</label>
	{#if stuck}
		<p class="hint">Get down to {ONE_TABLE_SEATS} players to go back to one table.</p>
	{/if}

	{#if game.s.multiTable}
		<p class="count">
			{#if game.drawn}
				{game.remainingPlayers} players at {inPlay}
				{inPlay === 1 ? 'table' : 'tables'}
			{:else}
				{game.remainingPlayers} players need {needed}
				{needed === 1 ? 'table' : 'tables'}
			{/if}
		</p>
	{/if}

	{#if game.advice}
		<div class="advice" role="status">
			<p>{describe(game.advice)}</p>
			<button class="primary" onclick={() => game.followAdvice()}>{action(game.advice)}</button>
		</div>
	{/if}

	{#if game.drawn && game.s.seatsShown}
		<button class="close" onclick={() => (game.s.seatsShown = false)}>Close seating chart</button>
		<SeatChart {game} />
	{:else if game.s.moves.length}
		<SeatChart {game} movesOnly />
	{/if}

	<div class="tools">
		<button class={{ danger: confirming }} onclick={drawSeats} onblur={() => (confirming = false)}>
			{confirming ? 'Tap again to reshuffle' : game.drawn ? 'Redraw all seats' : 'Draw seats'}
		</button>
		{#if game.drawn && !game.s.seatsShown}
			<button onclick={() => (game.s.seatsShown = true)}>Show seating chart</button>
		{/if}
		{#if game.s.moves.length}
			<button onclick={() => (game.s.moves = [])}>Clear new seats</button>
		{/if}
	</div>
</section>

<style>
	.switch {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 0.8rem;
	}
	.switch input {
		width: 1.3rem;
		height: 1.3rem;
		accent-color: var(--accent);
	}
	.count {
		margin: 0 0 0.8rem;
		color: var(--muted);
	}
	.advice {
		display: grid;
		gap: 0.5rem;
		margin-bottom: 0.8rem;
		padding: 0.7rem;
		border: 1px solid var(--accent);
		border-radius: var(--radius);
	}
	.advice p {
		margin: 0;
	}
	.close {
		width: 100%;
		margin-bottom: 0.8rem;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.8rem;
	}
</style>
