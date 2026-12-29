<script lang="ts">
	import Chip from './Chip.svelte';
	import type { Game } from './game.svelte';
	import { CHIPS, chipsNeeded, startingStack, type ChipColor } from './tournament';

	let { game }: { game: Game } = $props();

	const colors = Object.keys(CHIPS) as ChipColor[];
	let stack = $derived(startingStack(game.s.stackSize, game.entrants));
	let needed = $derived(chipsNeeded(game.s.stackSize, game.entrants, game.rebuys));
	let short = $derived(colors.filter((c) => needed[c] > CHIPS[c].owned));
</script>

<section class="panel stack">
	<header>
		<h2>Starting stack</h2>
		<select bind:value={game.s.stackSize} aria-label="Starting stack size">
			<option value={1500}>1,500 chips</option>
			<option value={1000}>1,000 chips</option>
		</select>
	</header>

	<div class="stacks">
		{#each colors.filter((c) => stack[c] > 0) as color (color)}
			<div class="column">
				<div class="pile" aria-hidden="true">
					{#each { length: stack[color] }, i (i)}
						<span class={`disc ${color}`}></span>
					{/each}
				</div>
				<Chip {color} label={`${CHIPS[color].value}`} size={52} />
				<strong>× {stack[color]}</strong>
				<span>{CHIPS[color].label}</span>
			</div>
		{/each}
	</div>

	<p class="hint">
		Pull from the case:
		{colors
			.filter((c) => needed[c] > 0)
			.map((c) => `${needed[c]} ${CHIPS[c].label.toLowerCase()}`)
			.join(', ')}{game.rebuys ? ' (includes rebuys)' : ''}.
	</p>
	{#if short.length}
		<p class="warn">
			Count your {short.map((c) => CHIPS[c].label.toLowerCase()).join(' and ')} chips first. This needs
			more than the estimated
			{short.map((c) => `${CHIPS[c].owned} ${CHIPS[c].label.toLowerCase()}`).join(' and ')}.
		</p>
	{/if}
</section>

<style>
	.stacks {
		display: flex;
		justify-content: space-around;
		align-items: flex-end;
		gap: 0.5rem;
	}
	.column {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
	}
	.column > span {
		color: var(--muted);
		font-size: 0.8rem;
	}
	.pile {
		display: flex;
		flex-direction: column-reverse;
		margin-bottom: 0.3rem;
	}
	.disc {
		width: 52px;
		height: 9px;
		border-radius: 4px;
		border-bottom: 2px solid rgba(0, 0, 0, 0.5);
		background: repeating-linear-gradient(90deg, var(--c) 0 11px, #f4efe2 11px 16px);
	}
	.red {
		--c: #c8323c;
	}
	.green {
		--c: #1f8a55;
	}
	.black {
		--c: #1b1d22;
	}
	.gray {
		--c: #8b929c;
	}
	.warn {
		color: var(--warn);
		font-size: 0.85rem;
		margin-bottom: 0;
	}
</style>
