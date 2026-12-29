<script lang="ts">
	import { onMount } from 'svelte';
	import '#lib/poker/themes.css';
	import ClockFace from '#lib/poker/ClockFace.svelte';
	import OvalTables from '#lib/poker/OvalTables.svelte';
	import SeatChart from '#lib/poker/SeatChart.svelte';
	import { useChimes, useWakeLock } from '#lib/poker/effects.svelte.ts';
	import { Game } from '#lib/poker/game.svelte.ts';
	import { unlockAudio } from '#lib/poker/sound.ts';
	import { Sync } from '#lib/poker/sync.svelte.ts';
	import { watchedTable } from '#lib/poker/table.ts';
	import { ordinal } from '#lib/poker/tournament.ts';

	const game = new Game();
	const table = watchedTable();
	const sync = new Sync(game, 'display', table ?? { code: '' });
	let typed = $state('');
	// Browsers stay silent until the screen has been tapped once.
	let started = $state(false);
	let tip = $state(false);
	// The host decides when the seating chart is up.
	let seatsOpen = $derived(game.drawn && game.s.seatsShown);

	// New seats are announced for a while, then the prizes get their space back.
	let movesKey = $derived(JSON.stringify(game.s.moves));
	let announce = $state(false);
	$effect(() => {
		announce = movesKey !== '[]';
		const timer = setTimeout(() => (announce = false), 90_000);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		document.documentElement.dataset.theme = game.s.theme;
	});
	useChimes(game, () => started && sync.ready && game.s.sound);
	useWakeLock(() => true);

	onMount(() => {
		if (!table) return;
		const stop = sync.start();
		const timer = setInterval(() => game.tick(), 250);
		return () => {
			stop();
			clearInterval(timer);
		};
	});

	// iPads only allow sound and full screen when the finger lifts, not when it first touches.
	async function begin() {
		if (!table) return;
		unlockAudio();
		started = true;
		// Already opened from the Home Screen, which has no browser bars to hide.
		if (matchMedia('(display-mode: standalone)').matches || document.fullscreenElement) return;
		const root = document.documentElement as HTMLElement & {
			webkitRequestFullscreen?: () => void;
		};
		try {
			if (root.requestFullscreen) await root.requestFullscreen();
			else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
			else showHomeScreenTip();
		} catch {
			showHomeScreenTip();
		}
	}

	function join(event: SubmitEvent) {
		event.preventDefault();
		location.assign(`/display?table=${encodeURIComponent(typed.trim().toUpperCase())}`);
	}

	function showHomeScreenTip() {
		tip = true;
		setTimeout(() => (tip = false), 10_000);
	}
</script>

<svelte:head>
	<title>Hold'em Tracker · Table Display</title>
</svelte:head>
<svelte:window onpointerup={begin} />

{#if !table}
	<form class="join" onsubmit={join}>
		<label for="code">Enter the table code shown on the host’s phone</label>
		<input
			id="code"
			bind:value={typed}
			maxlength="6"
			autocapitalize="characters"
			autocomplete="off"
		/>
		<button class="primary" disabled={typed.trim().length !== 6}>Show table</button>
	</form>
{:else if sync.missing}
	<div class="join">
		<p>Waiting for the host to start table <strong>{table.code}</strong>…</p>
		<a href="/display?table=" rel="external">Use a different code</a>
	</div>
{:else if !sync.ready}
	<p class="waiting">Connecting to the table…</p>
{:else}
	{#if announce && !seatsOpen}
		<div class="moves panel" role="status">
			<SeatChart {game} movesOnly />
		</div>
	{/if}
	{#if seatsOpen}
		<div class="seating">
			{#if game.s.moves.length}
				<SeatChart {game} movesOnly />
			{/if}
			<OvalTables {game} />
		</div>
	{/if}
	<main class={{ hidden: seatsOpen }}>
		<section class="timer">
			<ClockFace {game} />
		</section>

		<aside class="panel">
			<div class="pot">
				<span class="eyebrow">Prize pool</span>
				<strong>${game.pot.toLocaleString()}</strong>
			</div>
			<ol class={{ many: game.prizes.length > 3 }}>
				{#each game.prizes as prize, i (i)}
					{const winner = $derived(game.playerAtPlace(i + 1))}
					<li>
						<span class="place">{ordinal(i + 1)}</span>
						<span class="who">{winner ? game.nameOf(winner) : ''}</span>
						<strong>${prize.toLocaleString()}</strong>
					</li>
				{/each}
			</ol>
			<dl>
				<div>
					<dt>Players</dt>
					<dd>{game.remainingPlayers} / {game.entrants}</dd>
				</div>
				<div>
					<dt>Avg stack</dt>
					<dd>{game.averageStack.toLocaleString()}</dd>
				</div>
			</dl>
			<p class="rebuys">{game.rebuysOpen ? 'Rebuys are open' : 'Rebuys are closed'}</p>
		</aside>
	</main>
{/if}

{#if !table || sync.missing}
	<!-- Nothing to show yet. -->
{:else if !started}
	<div class="toast">Tap anywhere for sound and full screen</div>
{:else if tip}
	<div class="toast">For full screen: tap Share, then Add to Home Screen</div>
{:else if sync.ready && !sync.online}
	<div class="toast">Lost the connection. The clock keeps counting.</div>
{/if}

<style>
	main {
		box-sizing: border-box;
		height: 100dvh;
		display: grid;
		grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
		gap: 2vw;
		padding: 2vmin;
		align-items: center;
	}
	.timer {
		--dial: min(62dvh, 56vw);
		--blind: min(14dvh, 9vw);
		--next: min(3.2dvh, 2.2vw);
		min-width: 0;
	}
	/* Two matching boxes, spaced and labelled to be read from across the room.
	   The long selectors outrank the themes' own box rules. */
	main .timer :global(.face .blinds) {
		gap: 4vw;
	}
	main .timer :global(.face .blinds > div) {
		flex: 1 1 0;
		max-width: calc(var(--blind) * 3.2);
	}
	main .timer :global(.face .blinds .eyebrow) {
		font-size: calc(var(--blind) * 0.22);
	}
	aside {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2.5dvh;
		height: 100%;
		box-sizing: border-box;
		min-height: 0;
	}
	.pot {
		text-align: center;
	}
	.pot strong {
		display: block;
		font-family: var(--display);
		font-size: min(15dvh, 9vw);
		line-height: 1.05;
		color: var(--accent);
		text-shadow: var(--glow);
		font-variant-numeric: lining-nums;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1.2dvh;
	}
	li {
		display: flex;
		align-items: center;
		gap: 1vw;
		padding: 1.4dvh 1.2vw;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--field);
		font-size: min(4.6dvh, 3vw);
	}
	.place {
		color: var(--muted);
		font-weight: 700;
	}
	.who {
		flex: 1;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 0.75em;
	}
	dl {
		display: flex;
		justify-content: space-around;
		margin: 0;
		text-align: center;
	}
	dt {
		font-size: min(2dvh, 1.5vw);
		text-transform: uppercase;
		letter-spacing: 0.18em;
		color: var(--muted);
	}
	dd {
		margin: 0;
		font-size: min(5dvh, 3.4vw);
		font-weight: 700;
	}
	.rebuys {
		margin: 0;
		text-align: center;
		color: var(--muted);
		font-size: min(2.4dvh, 1.8vw);
	}
	main.hidden {
		display: none;
	}
	.many {
		gap: 0.5dvh;
	}
	.many li {
		padding: 0.5dvh 1.2vw;
		font-size: min(2.8dvh, 2.4vw);
	}
	.seating {
		box-sizing: border-box;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 2vmin 2vmin 5rem;
	}
	.seating :global(ul.moves) {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem 1.5rem;
	}
	.seating :global(.eyebrow) {
		display: block;
		text-align: center;
	}
	.moves {
		position: fixed;
		right: 2vmin;
		top: 2vmin;
		z-index: 2;
		width: 34vw;
		max-height: 80dvh;
		overflow: auto;
		background: var(--bg);
		border: 2px solid var(--accent);
		font-size: min(3.4dvh, 2.2vw);
	}
	.join {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 30dvh 1rem 0;
		text-align: center;
	}
	.join input {
		width: 9ch;
		font-size: 2rem;
		text-align: center;
		text-transform: uppercase;
		letter-spacing: 0.2em;
	}
	.join a {
		color: var(--accent);
	}
	.waiting {
		text-align: center;
		margin-top: 40dvh;
		color: var(--muted);
	}
	.toast {
		position: fixed;
		left: 50%;
		bottom: 1rem;
		transform: translateX(-50%);
		width: max-content;
		max-width: 90vw;
		padding: 0.5rem 1.2rem;
		border-radius: 99px;
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 700;
	}
	@media (orientation: portrait) {
		main {
			grid-template-columns: minmax(0, 1fr);
			height: auto;
			min-height: 100dvh;
		}
		/* Upright, the clock is on top, so the announcement goes along the bottom. */
		.moves {
			top: auto;
			bottom: 4rem;
			left: 2vmin;
			width: auto;
			max-height: 40dvh;
		}
		.timer {
			--dial: min(80vw, 52dvh);
			--blind: 11vw;
			--next: 2.6vw;
		}
		li {
			font-size: 4vw;
		}
		.pot strong {
			font-size: 13vw;
		}
		dt,
		.rebuys {
			font-size: 2vw;
		}
		dd {
			font-size: 4.5vw;
		}
	}
</style>
