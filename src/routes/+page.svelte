<script lang="ts">
	import { onMount } from 'svelte';
	import '#lib/poker/themes.css';
	import Clock from '#lib/poker/Clock.svelte';
	import Payouts from '#lib/poker/Payouts.svelte';
	import Players from '#lib/poker/Players.svelte';
	import Schedule from '#lib/poker/Schedule.svelte';
	import Settings from '#lib/poker/Settings.svelte';
	import Stacks from '#lib/poker/Stacks.svelte';
	import Tables from '#lib/poker/Tables.svelte';
	import { useChimes, useWakeLock } from '#lib/poker/effects.svelte.ts';
	import { Game } from '#lib/poker/game.svelte.ts';
	import { unlockAudio } from '#lib/poker/sound.ts';
	import { Sync } from '#lib/poker/sync.svelte.ts';
	import { hostTable } from '#lib/poker/table.ts';

	const game = new Game();
	const table = hostTable();
	const sync = new Sync(game, 'remote', table);
	let tabletUrl = $derived.by(() => {
		const local = ['localhost', '127.0.0.1'].includes(location.hostname);
		const host = local && sync.lan ? `${sync.lan}:${location.port}` : location.host;
		return `${location.protocol}//${host}/display?table=${table.code}`;
	});

	let cohostLink = $derived(`${new URL(tabletUrl).origin}/#table=${table.code}&key=${table.key}`);

	$effect(() => game.save());
	$effect(() => {
		document.documentElement.dataset.theme = game.s.theme;
	});
	// The tablet is the speaker. The phone only chimes when no tablet is connected.
	useChimes(game, () => game.s.sound && !sync.displayConnected);
	useWakeLock(() => game.running);

	onMount(() => {
		const stop = sync.start();
		const timer = setInterval(() => game.tick(), 250);
		return () => {
			stop();
			clearInterval(timer);
		};
	});
</script>

<svelte:head><title>Hold'em Tracker · Remote</title></svelte:head>
<svelte:window onpointerup={unlockAudio} />

<main>
	<div class="top">
		<div class="brand">
			<img class="mark" src="/icon.svg" alt="" width="36" height="36" />
			<h1>Hold'em Tracker</h1>
		</div>
		<Settings {game} {cohostLink} />
	</div>

	<div class="meta">
		<p class="code">Table <strong>{table.code}</strong></p>
		<span class={['status', { live: sync.online && sync.displayConnected }]} role="status">
			{#if !sync.online}
				{sync.ready ? 'Lost connection' : 'Connecting…'}
			{:else if sync.displayConnected}
				● Tablet connected
			{:else}
				○ No tablet yet
			{/if}
		</span>
	</div>
	{#if sync.denied}
		<p class="hint">
			This phone can watch but not control this table. Ask the host for a new link.
		</p>
	{/if}

	{#if !sync.displayConnected}
		<p class="hint">
			On the tablet, open <a href={tabletUrl} target="_blank" rel="external">{tabletUrl}</a>
		</p>
	{/if}

	<div class="grid">
		<div class="column">
			<Clock {game} />

			<Tables {game} />
			<Players {game} />
		</div>
		<div class="column">
			<Payouts {game} />
			<Stacks {game} />
			<Schedule {game} />
		</div>
	</div>
</main>

<style>
	main {
		max-width: 1000px;
		margin: 0 auto;
		padding: 1rem;
	}
	.top,
	.brand,
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.top {
		flex-wrap: nowrap;
		justify-content: space-between;
		margin-bottom: 0.8rem;
	}
	.mark {
		border-radius: 9px;
	}
	h1 {
		margin: 0 0 0 0.2rem;
		font-family: var(--display);
		font-size: 1.8rem;
		color: var(--accent);
	}
	.meta {
		justify-content: space-between;
		margin-bottom: 0.5rem;
	}
	.code {
		margin: 0;
		color: var(--muted);
	}
	.code strong {
		color: var(--text);
		font-size: 1.3rem;
		letter-spacing: 0.15em;
	}
	.status {
		font-size: 0.85rem;
		color: var(--muted);
	}
	.status.live {
		color: var(--ok);
	}
	a {
		color: var(--accent);
		overflow-wrap: anywhere;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
		align-items: start;
		margin-top: 1rem;
	}
	.column {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}
	@media (max-width: 760px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		/* One column on a phone: the schedule follows the players, ahead of the money. */
		.column {
			display: contents;
		}
		.grid :global(.payouts),
		.grid :global(.stack) {
			order: 1;
		}
	}
</style>
