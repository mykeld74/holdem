<script lang="ts">
	import type { Game } from './game.svelte';

	let { game, movesOnly = false }: { game: Game; movesOnly?: boolean } = $props();

	const name = (id: number) => {
		const player = game.s.players.find((p) => p.id === id);
		return player ? game.nameOf(player) : '';
	};

	let tables = $derived(
		[...new Set(game.seated.map((s) => s.table))]
			.sort((a, b) => a - b)
			.map((table) => ({
				table,
				seats: game.seated.filter((s) => s.table === table).sort((a, b) => a.seat - b.seat)
			}))
	);
</script>

{#if game.s.moves.length}
	<p class="eyebrow">New seats</p>
	<ul class="moves">
		{#each game.s.moves as move (move.id)}
			<li><strong>{name(move.id)}</strong> → table {move.table}, seat {move.seat}</li>
		{/each}
	</ul>
{/if}

{#if !movesOnly}
	<div class="tables">
		{#each tables as { table, seats } (table)}
			<section>
				<h3>Table {table}</h3>
				<ol>
					{#each seats as s (s.id)}
						<li><span>{s.seat}</span>{name(s.id)}</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
{/if}

<style>
	ul,
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.moves {
		margin-bottom: 0.8rem;
	}
	.tables {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 1rem;
	}
	h3 {
		margin: 0 0 0.3rem;
		color: var(--accent);
	}
	.tables li {
		display: flex;
		gap: 0.6rem;
		padding: 0.15rem 0;
		border-top: 1px solid var(--line);
	}
	.tables span {
		width: 1.6rem;
		text-align: right;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
</style>
