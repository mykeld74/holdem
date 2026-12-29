<script lang="ts">
	import type { Game } from './game.svelte';
	import { SPLITS, ordinal, type SplitId } from './tournament';

	let { game }: { game: Game } = $props();
</script>

<section class="panel payouts">
	<header>
		<h2>Payouts</h2>
		<select bind:value={game.s.split} aria-label="Payout split">
			{#each Object.keys(SPLITS) as id (id)}
				<option value={id}>{SPLITS[id as SplitId].label}</option>
			{/each}
		</select>
	</header>

	<div class="pot">
		<span class="eyebrow">Prize pool</span>
		<strong>${game.pot.toLocaleString()}</strong>
		<span class="sum">
			{game.entrants} buy-ins + {game.rebuys}
			{game.rebuys === 1 ? 'rebuy' : 'rebuys'} × ${game.s.buyIn}
		</span>
	</div>

	<ol>
		{#each game.prizes as prize, i (i)}
			{const winner = $derived(game.playerAtPlace(i + 1))}
			<li class={`p${i + 1}`}>
				<span class="medal">{ordinal(i + 1)}</span>
				<span class="who">{winner ? game.nameOf(winner) : ''}</span>
				<strong>${prize.toLocaleString()}</strong>
			</li>
		{/each}
	</ol>
</section>

<style>
	.pot {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 1rem;
	}
	.pot strong {
		font-family: var(--display);
		font-size: 4rem;
		line-height: 1.1;
		color: var(--accent);
		text-shadow: var(--glow);
		font-variant-numeric: lining-nums;
	}
	.sum {
		color: var(--muted);
		font-size: 0.85rem;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.6rem 0.9rem;
		border-radius: 12px;
		border: 1px solid var(--line);
		background: var(--field);
	}
	.medal {
		display: grid;
		place-items: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: 50%;
		font-weight: 800;
		color: #20170a;
		background: #c8cdd4;
	}
	.p1 .medal {
		background: #e6be64;
	}
	.p3 .medal {
		background: #cf8f5b;
	}
	.who {
		flex: 1;
		font-weight: 600;
	}
	li strong {
		font-size: 1.6rem;
		font-variant-numeric: tabular-nums;
	}
</style>
