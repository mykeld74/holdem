// Who sits where. Pure functions, so the rules can be tested without a screen.

export type Seat = { table: number; seat: number };
export type Seated = Seat & { id: number };
export type Placement = Seated;

/** What the host should do next to keep the tables even, if anything. */
export type Advice =
	{ kind: 'final' } | { kind: 'break'; table: number } | { kind: 'move'; from: number; to: number };

type Random = () => number;

function shuffle<T>(items: T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

export function tablesNeeded(players: number, perTable: number): number {
	return Math.max(1, Math.ceil(players / perTable));
}

/** Random seats at as few tables as will hold everyone, no two tables more than one apart. */
export function draw(ids: number[], perTable: number, random: Random = Math.random): Placement[] {
	const count = tablesNeeded(ids.length, perTable);
	// A single table needs no empty chairs between players.
	const chairs = count === 1 ? ids.length : perTable;
	// Seat 1 is always filled first, so every table's dealer starts in the same spot.
	const seats = Array.from({ length: count }, () => [
		1,
		...shuffle(
			Array.from({ length: chairs - 1 }, (_, i) => i + 2),
			random
		)
	]);
	return shuffle(ids, random).map((id, i) => ({
		id,
		table: (i % count) + 1,
		seat: seats[i % count][Math.floor(i / count)]
	}));
}

/** Tables with anyone still playing, lowest number first. */
export function tableSizes(seated: Seated[]): [table: number, size: number][] {
	const sizes: Record<number, number> = {};
	for (const s of seated) sizes[s.table] = (sizes[s.table] ?? 0) + 1;
	return Object.entries(sizes).map(([table, size]) => [Number(table), size]);
}

/** A random empty seat at the table, or null if it is full. */
export function openSeat(
	seated: Seated[],
	table: number,
	perTable: number,
	random: Random = Math.random
): number | null {
	const taken = new Set(seated.filter((s) => s.table === table).map((s) => s.seat));
	const free = Array.from({ length: perTable }, (_, i) => i + 1).filter((n) => !taken.has(n));
	return free.length ? free[Math.floor(random() * free.length)] : null;
}

/** A seat for a late arrival: the emptiest table with room, otherwise a new table. */
export function seatFor(seated: Seated[], perTable: number, random: Random = Math.random): Seat {
	const roomy = tableSizes(seated)
		.filter(([, size]) => size < perTable)
		.sort((a, b) => a[1] - b[1]);
	const used = new Set(seated.map((s) => s.table));
	let table = roomy[0]?.[0] ?? 1;
	if (!roomy.length) while (used.has(table)) table++;
	return { table, seat: openSeat(seated, table, perTable, random) ?? 1 };
}

export function advise(seated: Seated[], perTable: number): Advice | null {
	const sizes = tableSizes(seated);
	if (sizes.length < 2) return null;
	// Smallest first; between equals, the higher table number goes first.
	const bySize = [...sizes].sort((a, b) => a[1] - b[1] || b[0] - a[0]);
	const needed = tablesNeeded(seated.length, perTable);
	if (needed === 1) return { kind: 'final' };
	if (sizes.length > needed) return { kind: 'break', table: bySize[0][0] };
	const [from, biggest] = bySize[bySize.length - 1];
	const [to, smallest] = bySize[0];
	return biggest - smallest >= 2 ? { kind: 'move', from, to } : null;
}

/** The players who have to change seats to follow the advice, with where they go. */
export function movesFor(
	advice: Advice,
	seated: Seated[],
	perTable: number,
	random: Random = Math.random
): Placement[] {
	if (advice.kind === 'final') {
		return draw(
			seated.map((s) => s.id),
			perTable,
			random
		);
	}
	const from = advice.kind === 'break' ? advice.table : advice.from;
	const movers = shuffle(
		seated.filter((s) => s.table === from),
		random
	);
	let rest = seated.filter((s) => s.table !== from);
	if (advice.kind === 'move') {
		const seat = openSeat(seated, advice.to, perTable, random);
		return seat === null ? [] : [{ id: movers[0].id, table: advice.to, seat }];
	}
	return movers.map(({ id }) => {
		const placed = { id, ...seatFor(rest, perTable, random) };
		rest = [...rest, placed];
		return placed;
	});
}

/**
 * Who starts with the button and the blinds. The lowest occupied seat deals, and the
 * blinds are the next two to the dealer's left. Heads up, the dealer is the small blind.
 */
export function blindSeats(seats: number[]): Record<number, string> {
	const [first, second, third] = [...seats].sort((a, b) => a - b);
	if (second === undefined) return {};
	if (third === undefined) return { [first]: 'D · SB', [second]: 'BB' };
	return { [first]: 'D', [second]: 'SB', [third]: 'BB' };
}

/**
 * A point on a pill-shaped track, as percentages of its box. `share` runs from 0 to 1,
 * clockwise from the top centre. `aspect` is the box's width divided by its height.
 */
export function pillPoint(share: number, aspect: number): { x: number; y: number } {
	const wide = aspect >= 1;
	const width = wide ? aspect : 1;
	const height = wide ? 1 : 1 / aspect;
	const [a, b] = [width * 0.4, height * 0.4];
	const radius = Math.min(a, b);
	const [across, down] = [2 * (a - radius), 2 * (b - radius)];
	const arc = (Math.PI / 2) * radius;
	// Straight runs and quarter turns, in order. Turns are [centre x, centre y, start angle].
	const [cx, cy] = [across / 2, down / 2];
	const path: [number, (d: number) => [number, number]][] = [
		[across / 2, (d) => [d, -b]],
		[arc, (d) => turn(cx, -cy, -Math.PI / 2, d)],
		[down, (d) => [a, -cy + d]],
		[arc, (d) => turn(cx, cy, 0, d)],
		[across, (d) => [cx - d, b]],
		[arc, (d) => turn(-cx, cy, Math.PI / 2, d)],
		[down, (d) => [-a, cy - d]],
		[arc, (d) => turn(-cx, -cy, Math.PI, d)],
		[across / 2, (d) => [-cx + d, -b]]
	];
	function turn(x: number, y: number, start: number, d: number): [number, number] {
		const angle = start + d / radius;
		return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
	}

	let left = share * path.reduce((sum, [length]) => sum + length, 0);
	for (const [length, at] of path) {
		if (left <= length) {
			const [x, y] = at(left);
			return { x: 50 + (x / width) * 100, y: 50 + (y / height) * 100 };
		}
		left -= length;
	}
	return { x: 50, y: 10 };
}
