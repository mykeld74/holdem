<script lang="ts">
	import type { Game } from './game.svelte';
	import { ONE_TABLE_LEVELS, SCHEDULE, durationMs, likelyFinish } from './tournament';

	let { game }: { game: Game } = $props();

	const clockTime = (at: number) =>
		new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

	let finish = $derived.by(() => {
		const { index: last, later } = likelyFinish(game.totalChips);
		const entry = SCHEDULE[last];
		const sum = (from: number, to: number) =>
			SCHEDULE.slice(from, to + 1).reduce(
				(ms, _, i) => ms + durationMs(from + i, game.s.levelMinutes),
				0
			);
		const { index, remaining, endsAt } = game.live;
		const end = (endsAt ?? game.now + remaining) - game.offset + sum(index + 1, last);
		const minutes = Math.round(sum(0, last) / 300_000) * 5;
		const rest = minutes % 60;
		return {
			// Rounded to five minutes: anything finer would suggest more accuracy than there is.
			at: index > last ? null : clockTime(Math.round(end / 300_000) * 300_000),
			length: `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`,
			blinds: entry.kind === 'level' ? `${entry.small} / ${entry.big}` : '',
			later
		};
	});

	// One table hides the big-field levels, unless the night has actually got that far.
	const listed = (i: number) => {
		const entry = SCHEDULE[i];
		return (
			game.s.multiTable ||
			i <= game.live.index ||
			entry.kind === 'break' ||
			entry.level <= ONE_TABLE_LEVELS
		);
	};

	// Wall-clock start time of the current and every upcoming entry.
	let times = $derived.by(() => {
		const { index, remaining, endsAt } = game.live;
		let at = (endsAt ?? game.now + remaining) - game.offset;
		return SCHEDULE.map((_, i) => {
			if (i <= index) return '';
			const start = at;
			at += durationMs(i, game.s.levelMinutes);
			return clockTime(start);
		});
	});
</script>

<section class="panel">
	<header>
		<h2>Blind schedule</h2>
		<select
			value={game.s.levelMinutes}
			onchange={(e) => game.setLevelMinutes(Number(e.currentTarget.value))}
			aria-label="Level length"
		>
			<option value={15}>15-minute levels</option>
			<option value={20}>20-minute levels</option>
			<option value={30}>30-minute levels</option>
		</select>
	</header>

	<p class="finish">
		{#if finish.at}
			Likely finish around <strong>{finish.at}{finish.later ? ' or later' : ''}</strong>
		{:else}
			<strong>Could finish any time now</strong>
		{/if}
		<span>About {finish.length} in all, near blinds of {finish.blinds}. An estimate.</span>
	</p>

	<table>
		<thead>
			<tr><th>Level</th><th>Blinds</th><th>Note</th><th>Starts</th></tr>
		</thead>
		<tbody>
			{#each SCHEDULE as entry, i (i)}
				{#if listed(i)}
					<tr
						class={{
							current: i === game.live.index,
							past: i < game.live.index,
							break: entry.kind === 'break'
						}}
					>
						{#if entry.kind === 'level'}
							<td><button class="jump" onclick={() => game.goTo(i)}>{entry.level}</button></td>
							<td class="blind">{entry.small} / {entry.big}</td>
							<td class="note">{entry.note ?? ''}</td>
						{:else}
							<td><button class="jump" onclick={() => game.goTo(i)}>☕</button></td>
							<td class="blind">Break</td>
							<td class="note">10 min · trade in reds</td>
						{/if}
						<td class="at">{i === game.live.index ? 'Now' : times[i]}</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
	<p class="hint">
		Tap a level number to jump to it. New blinds start on the next hand; the dealer button moves as
		usual.
	</p>
</section>

<style>
	.finish {
		margin: 0 0 0.8rem;
	}
	.finish span {
		display: block;
		font-size: 0.82rem;
		color: var(--muted);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th {
		text-align: left;
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.12em;
		color: var(--muted);
		padding: 0.3rem 0.4rem;
	}
	td {
		padding: 0.3rem 0.4rem;
		border-top: 1px solid var(--line);
	}
	.blind {
		font-weight: 700;
		white-space: nowrap;
	}
	.note {
		color: var(--muted);
		font-size: 0.82rem;
	}
	.at {
		text-align: right;
		white-space: nowrap;
	}
	.past {
		opacity: 0.35;
	}
	.current {
		background: var(--highlight);
		box-shadow: inset 3px 0 0 var(--accent);
	}
	.break .blind {
		color: var(--break);
	}
	.jump {
		padding: 0.1rem 0;
		width: 2.2rem;
		font-size: 0.85rem;
	}
</style>
