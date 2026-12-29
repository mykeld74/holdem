<script lang="ts">
	import type { Game } from './game.svelte';
	import { SCHEDULE, formatClock, type Blind } from './tournament';

	let { game }: { game: Game } = $props();

	const R = 172;
	const CIRCUMFERENCE = 2 * Math.PI * R;

	let clock = $derived(game.live);
	let progress = $derived(Math.min(1, clock.remaining / game.duration));
	let closing = $derived(game.entry.kind === 'level' && clock.remaining <= 60_000);
	let next = $derived(SCHEDULE[clock.index + 1]);
	let nextBlind = $derived(
		SCHEDULE.slice(clock.index + 1).find((e): e is Blind => e.kind === 'level')
	);
	// Broadcast and Surge swap the ring for giant numbers over a progress bar.
	let bar = $derived(['broadcast', 'electric-surge'].includes(game.s.theme));
</script>

<div class={['face', { bar, closing, onbreak: game.entry.kind === 'break' }]}>
	<div class="dial">
		{#if !bar}
			<svg viewBox="0 0 400 400" aria-hidden="true">
				<!-- Designs without --arc-a/--arc-b get a solid ring. -->
				<linearGradient id="arc-fill" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" style="stop-color: var(--arc-a, var(--arc))" />
					<stop offset="1" style="stop-color: var(--arc-b, var(--arc))" />
				</linearGradient>
				<circle class="track" cx="200" cy="200" r={R} />
				<circle
					class="arc"
					cx="200"
					cy="200"
					r={R}
					stroke-dasharray={CIRCUMFERENCE}
					stroke-dashoffset={CIRCUMFERENCE * (1 - progress)}
				/>
			</svg>
		{/if}
		<div class="readout">
			<div class="eyebrow">
				{game.entry.kind === 'level' ? `Level ${game.entry.level}` : 'Break'}
			</div>
			<div class="time" role="timer" aria-label={formatClock(clock.remaining)}>
				{#each formatClock(clock.remaining) as char, i (i)}<span class={{ digit: char !== ':' }}>
						{char}
					</span>{/each}
			</div>
			<div class="state">
				{#if closing}
					Last hand at these blinds
				{:else if game.running}
					{game.entry.kind === 'break' ? 'Stretch your legs' : 'Shuffle up'}
				{:else if game.s.started}
					Paused
				{:else}
					Ready when you are
				{/if}
			</div>
		</div>
		{#if bar}
			<div class="progress" aria-hidden="true">
				<span style:width={`${progress * 100}%`}></span>
			</div>
		{/if}
	</div>

	<div class="blinds">
		{#if game.entry.kind === 'level'}
			<div><span class="eyebrow">Small blind</span><strong>{game.entry.small}</strong></div>
			<span class="slash">/</span>
			<div><span class="eyebrow">Big blind</span><strong>{game.entry.big}</strong></div>
		{:else}
			<p class="breaknote">{game.entry.note}</p>
		{/if}
	</div>

	<p class="next">
		{#if !next}
			Final level
		{:else if next.kind === 'break'}
			Next: break, then {nextBlind?.small} / {nextBlind?.big}
		{:else}
			Next: {next.small} / {next.big}{next.note ? ` · ${next.note}` : ''}
		{/if}
	</p>
</div>

<style>
	/* The parent sets --dial (ring size) and, optionally, --blind (blind number size). */
	.face {
		text-align: center;
		--arc: var(--accent);
	}
	.closing {
		--arc: var(--danger);
	}
	.onbreak {
		--arc: var(--break);
	}
	.dial {
		position: relative;
		width: min(100%, var(--dial, 320px));
		margin: 0 auto;
		container-type: inline-size;
	}
	svg {
		display: block;
		width: 100%;
		transform: rotate(-90deg);
	}
	circle {
		fill: none;
		stroke-width: var(--ring, 14);
	}
	.track {
		stroke: var(--track);
	}
	.arc {
		stroke: url(#arc-fill);
		stroke-linecap: round;
		filter: drop-shadow(0 0 var(--ring-glow) var(--arc));
		transition: stroke-dashoffset 0.25s linear;
	}
	.readout {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}
	.time {
		font-family: var(--numbers);
		font-size: 24cqw;
		font-weight: 700;
		line-height: 1.05;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.03em;
	}
	/* Some display fonts have uneven digits; a fixed width stops the countdown wobbling. */
	.digit {
		display: inline-block;
		width: var(--digit, auto);
		text-align: center;
	}
	.state {
		color: var(--arc);
		font-size: max(0.9rem, 3.2cqw);
		font-weight: 600;
	}
	.bar .readout {
		position: static;
	}
	.bar .time {
		font-size: 37cqw;
		line-height: 0.95;
	}
	.progress {
		height: max(10px, 2.4cqw);
		margin-top: 2cqw;
		background: var(--track);
	}
	.progress span {
		display: block;
		height: 100%;
		background: var(--arc);
		transition: width 0.25s linear;
	}
	.closing .time {
		color: var(--arc);
		animation: pulse 1s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.55;
		}
	}
	.blinds {
		display: flex;
		justify-content: center;
		align-items: flex-end;
		gap: 1.5rem;
		margin-top: 0.8rem;
		min-height: calc(var(--blind, 3.4rem) + 1.5rem);
	}
	.blinds div {
		display: flex;
		flex-direction: column;
		min-width: 4ch;
	}
	.blinds strong {
		font-family: var(--display);
		font-size: var(--blind, 3.4rem);
		line-height: 1;
		font-variant-numeric: lining-nums tabular-nums;
	}
	.slash {
		font-size: calc(var(--blind, 3.4rem) * 0.7);
		color: var(--accent);
		opacity: 0.6;
	}
	.bar .blinds {
		margin-top: 1rem;
		padding: 0.6rem 0;
		background: var(--band);
		color: var(--band-text);
		align-items: center;
	}
	.bar .blinds .eyebrow,
	.bar .slash {
		color: var(--band-text);
	}
	.breaknote {
		align-self: center;
		max-width: 30ch;
		font-size: calc(var(--blind, 3.4rem) * 0.36);
		margin: 0;
	}
	.next {
		color: var(--muted);
		font-size: var(--next, 1rem);
		margin-bottom: 0.6rem;
	}
	@media (prefers-reduced-motion: reduce) {
		.closing .time {
			animation: none;
		}
	}
</style>
