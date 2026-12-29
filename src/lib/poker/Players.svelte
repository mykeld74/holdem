<script lang="ts">
	import type { Game } from './game.svelte';
	import { BREAK_AFTER, ONE_TABLE_SEATS, ordinal, rebuyChips } from './tournament';

	let { game }: { game: Game } = $props();
</script>

<section class="panel">
	<header>
		<h2>Players &amp; buy-ins</h2>
		<span class={['tag', { closed: !game.rebuysOpen }]}>
			{game.rebuysOpen ? `Rebuys open through level ${BREAK_AFTER}` : 'Rebuys closed'}
		</span>
	</header>

	<div class="setup">
		<div class="field">
			<label for="count">Number of players</label>
			<div class="stepper">
				<button onclick={() => game.setPlayerCount(game.entrants - 1)} aria-label="Remove a player">
					−
				</button>
				<input
					id="count"
					type="number"
					min="2"
					max={game.maxPlayers}
					value={game.entrants}
					onchange={(e) => {
						game.setPlayerCount(e.currentTarget.valueAsNumber);
						e.currentTarget.value = String(game.entrants);
					}}
				/>
				<button onclick={() => game.addPlayer()} aria-label="Add a player">+</button>
			</div>
		</div>
		<label class="field">
			Buy-in ($)
			<input
				type="number"
				min="0"
				step="5"
				value={game.s.buyIn}
				onchange={(e) => {
					game.s.buyIn = Math.max(0, Math.round(e.currentTarget.valueAsNumber) || 0);
					e.currentTarget.value = String(game.s.buyIn);
				}}
			/>
		</label>
		<label class="field">
			Rebuys each
			<select bind:value={game.s.maxRebuys}>
				<option value={0}>None</option>
				<option value={1}>1</option>
				<option value={2}>2</option>
				<option value={99}>No limit</option>
			</select>
		</label>
	</div>

	{#if !game.s.multiTable && game.entrants >= ONE_TABLE_SEATS}
		<p class="hint">One table seats {ONE_TABLE_SEATS}. For more, turn on multiple tables.</p>
	{/if}

	<ul>
		{#each game.s.players as player, i (player.id)}
			{const place = $derived(game.place(player.id))}
			{const isOut = $derived(game.s.out.includes(player.id))}
			<li class={{ out: isOut, champ: place === 1 }}>
				<span class="seat">{place ? ordinal(place) : i + 1}</span>
				<input
					class="name"
					bind:value={player.name}
					placeholder={`Player ${i + 1}`}
					aria-label={`Name of player ${i + 1}`}
				/>
				{#if player.table && !isOut}
					<span class="where">
						{game.s.multiTable ? `Table ${player.table} · seat` : 'Seat'}
						{player.seat}
					</span>
				{/if}
				<span class="paid">${(1 + player.rebuys) * game.s.buyIn}</span>
				<div class="actions">
					<button
						class="small wide"
						onclick={() => game.rebuy(player)}
						disabled={!game.canRebuy(player)}
						title={`Hand out ${rebuyChips(game.s.stackSize)}`}
					>
						Rebuy{player.rebuys ? ` (${player.rebuys})` : ''}
					</button>
					{#if player.rebuys}
						<button
							class="small"
							onclick={() => game.undoRebuy(player)}
							aria-label={`Undo rebuy for ${game.nameOf(player)}`}
							title="Undo rebuy"
						>
							↶
						</button>
					{/if}
					{#if isOut}
						<button class="small wide" onclick={() => game.bringBack(player.id)}>Back in</button>
					{:else}
						<button
							class="small wide danger"
							onclick={() => game.knockOut(player.id)}
							disabled={game.remainingPlayers <= 1}
						>
							Out
						</button>
					{/if}
					<button
						class="small ghost"
						onclick={() => game.removePlayer(player.id)}
						disabled={game.entrants <= 2}
						aria-label={`Remove ${game.nameOf(player)}`}
						title="Remove player"
					>
						✕
					</button>
				</div>
			</li>
		{/each}
	</ul>

	<p class="hint">
		A rebuy costs ${game.s.buyIn} and gets {rebuyChips(game.s.stackSize)}. Tap “Out” as people bust
		to record finishing places.
	</p>
</section>

<style>
	.setup {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr);
		gap: 0.75rem;
		align-items: end;
		margin-bottom: 1rem;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.85rem;
		color: var(--muted);
	}
	.field input,
	.field select {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		font-size: 1.2rem;
	}
	.stepper {
		display: flex;
		gap: 0.3rem;
	}
	.stepper input {
		width: 3.5rem;
		text-align: center;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	li {
		display: grid;
		grid-template-columns: 2.2rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.4rem 0.6rem;
		padding: 0.6rem 0;
		border-top: 1px solid var(--line);
	}
	.seat {
		text-align: center;
		color: var(--accent);
		font-weight: 700;
	}
	.name {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}
	.where {
		grid-column: 2 / -1;
		grid-row: 2;
		font-size: 0.8rem;
		color: var(--muted);
	}
	.paid {
		grid-column: 3;
		grid-row: 1;
		min-width: 3rem;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.actions {
		grid-column: 2 / -1;
		display: flex;
		gap: 0.4rem;
	}
	.wide {
		flex: 1;
	}
	/* On narrow phones the stepper takes its own row. */
	@media (max-width: 420px) {
		.setup {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.setup > :first-child {
			grid-column: 1 / -1;
		}
		.stepper input {
			flex: 1;
		}
	}
	.out .name,
	.out .paid {
		opacity: 0.45;
		text-decoration: line-through;
	}
	.champ {
		background: var(--highlight);
	}
	.tag {
		font-size: 0.8rem;
		padding: 0.2rem 0.7rem;
		border-radius: 99px;
		background: color-mix(in srgb, var(--ok) 18%, transparent);
		color: var(--ok);
	}
	.tag.closed {
		background: color-mix(in srgb, var(--danger) 18%, transparent);
		color: var(--danger);
	}
</style>
