<script lang="ts">
	import type { Game } from './game.svelte';
	import { blindSeats, pillPoint } from './seating';

	let { game }: { game: Game } = $props();

	let numbers = $derived([...new Set(game.seated.map((s) => s.table))].sort((a, b) => a - b));

	// A single table is seated 1 to n; with several, every table has the chosen number of chairs.
	let chairs = $derived(
		Math.max(
			game.s.multiTable ? game.s.seatsPerTable : 2,
			...game.s.players.map((p) => p.seat ?? 0)
		)
	);

	// Evenly round the table, clockwise, with seat 1 (the dealer at the start) along the bottom,
	// just right of the middle. The second pair
	// of values is for a screen held upright, where the table stands on its end.
	const spot = (seat: number) => {
		const share = ((seat - 1.5 + chairs / 2) / chairs) % 1;
		const flat = pillPoint(share, 17 / 10);
		const tall = pillPoint(share, 4 / 5);
		return `--x: ${flat.x}%; --y: ${flat.y}%; --tall-x: ${tall.x}%; --tall-y: ${tall.y}%`;
	};

	let tables = $derived(
		numbers.map((table) => {
			const here = game.seated.filter((s) => s.table === table);
			const roles = blindSeats(here.map((s) => s.seat));
			return {
				table,
				count: here.length,
				seats: Array.from({ length: chairs }, (_, i) => {
					const taken = here.find((s) => s.seat === i + 1);
					const player = game.s.players.find((p) => p.id === taken?.id);
					const role = roles[i + 1];
					return { seat: i + 1, name: player ? game.nameOf(player) : null, role };
				})
			};
		})
	);
</script>

<div class={['room', { one: tables.length === 1, many: tables.length > 4 }]}>
	{#each tables as { table, count, seats } (table)}
		<section aria-label={`Table ${table}`}>
			<div class="felt">
				{#if game.s.multiTable}
					<span class="title">Table {table}</span>
				{/if}
				<strong>{count}</strong>
				<span>players</span>
			</div>
			<ul>
				{#each seats as s (s.seat)}
					<li class={{ empty: !s.name }} style={spot(s.seat)}>
						<!-- The dealer and the blinds are marked in place of their seat numbers. -->
						{#if s.role}
							<span class={['number', s.role.startsWith('D') ? 'dealer' : 'blind']}>{s.role}</span>
						{:else}
							<span class="number">{s.seat}</span>
						{/if}
						<span class="name">{s.name ?? 'Open'}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.room {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2vmin;
	}
	.room.many {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.room.one {
		grid-template-columns: minmax(0, 1fr);
		/* As wide as the screen allows without the oval running off the bottom. */
		width: min(100%, 150dvh);
		margin: 0 auto;
	}
	section {
		position: relative;
		container-type: inline-size;
		aspect-ratio: 17 / 10;
	}
	.felt {
		position: absolute;
		inset: 17% 15%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		/* Straight sides and round ends, with a padded rail round the felt. */
		border-radius: 999px;
		border: 3.2cqw solid #14161d;
		background: radial-gradient(
			ellipse at center,
			color-mix(in srgb, var(--accent) 34%, #101218),
			color-mix(in srgb, var(--accent) 14%, #101218)
		);
		box-shadow:
			0 0 0 0.3cqw var(--accent),
			inset 0 0 0 0.3cqw color-mix(in srgb, var(--accent) 60%, transparent);
		color: #c3c9d8;
		font-size: 2.6cqw;
	}
	.title {
		color: #fff;
		font-weight: 800;
		font-size: 3.6cqw;
	}
	strong {
		font-family: var(--display);
		font-size: 9cqw;
		line-height: 1;
		color: #fff;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		position: absolute;
		left: var(--x);
		top: var(--y);
		transform: translate(-50%, -50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 18cqw;
	}
	.number {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		min-width: 5.6cqw;
		height: 5.6cqw;
		padding: 0 1cqw;
		white-space: nowrap;
		border-radius: 50%;
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 800;
		font-size: 2.8cqw;
	}
	.number.blind {
		background: #ffcf4a;
		color: #20170a;
	}
	.number.dealer {
		background: #fff;
		color: #20170a;
	}
	.name {
		box-sizing: border-box;
		max-width: 100%;
		margin-top: -0.6cqw;
		padding: 0.5cqw 1.4cqw;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		border: 1px solid var(--line);
		border-radius: 99px;
		background: var(--field);
		backdrop-filter: blur(6px);
		font-weight: 700;
		font-size: 2.7cqw;
	}
	.empty {
		opacity: 0.4;
	}
	/* A tablet held upright gets one table standing on its end. */
	@media (orientation: portrait) {
		.room,
		.room.many {
			grid-template-columns: minmax(0, 1fr);
		}
		/* Narrow enough that the whole table fits without scrolling. */
		.room.one {
			width: min(100%, 70dvh);
		}
		.room.one section {
			aspect-ratio: 4 / 5;
		}
		.room.one li {
			left: var(--tall-x);
			top: var(--tall-y);
			width: 26cqw;
		}
		.room.one .number {
			min-width: 8cqw;
			height: 8cqw;
			font-size: 4cqw;
		}
		.room.one .name {
			font-size: 4cqw;
		}
	}
</style>
