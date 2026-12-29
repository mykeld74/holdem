export type Blind = { kind: 'level'; level: number; small: number; big: number; note?: string };
export type Break = { kind: 'break'; note: string };
export type Entry = Blind | Break;

const BLINDS: [number, number, string?][] = [
	[5, 10],
	[10, 20],
	[15, 30],
	[25, 50],
	[50, 100],
	[75, 150],
	[100, 200, 'Trade in the greens'],
	[200, 400],
	[300, 600],
	[400, 800],
	[600, 1200],
	[1000, 2000],
	// Only big fields get this far.
	[1500, 3000],
	[2000, 4000],
	[3000, 6000],
	[4000, 8000]
];

export const BREAK_AFTER = 5;
/** The last blind level a single table needs; the ones after it are for big fields. */
export const ONE_TABLE_LEVELS = 12;
export const BREAK_MINUTES = 10;

export const SCHEDULE: Entry[] = BLINDS.flatMap(([small, big, note], i): Entry[] => {
	const blind: Blind = { kind: 'level', level: i + 1, small, big, note };
	return i + 1 === BREAK_AFTER
		? [blind, { kind: 'break', note: 'Rebuys close. Trade in the reds, 5 for each green.' }]
		: [blind];
});

export const BREAK_INDEX = SCHEDULE.findIndex((e) => e.kind === 'break');

export function durationMs(index: number, levelMinutes: number): number {
	return (SCHEDULE[index].kind === 'break' ? BREAK_MINUTES : levelMinutes) * 60_000;
}

/**
 * Where a night is likely to end: the level whose big blind is closest to 1/20 of all the
 * chips in play. A rule of thumb, so treat it as an estimate. `later` means the chips
 * outgrow the schedule.
 */
export function likelyFinish(totalChips: number): { index: number; later: boolean } {
	const target = totalChips / 20;
	let index = 0;
	let closest = Infinity;
	let biggest = 0;
	SCHEDULE.forEach((entry, i) => {
		if (entry.kind !== 'level') return;
		const gap = Math.abs(entry.big - target);
		if (gap < closest) {
			closest = gap;
			index = i;
		}
		biggest = entry.big;
	});
	return { index, later: target > biggest };
}

export const MAX_PLAYERS = 60;
export const ONE_TABLE_SEATS = 10;

export type Player = { id: number; name: string; rebuys: number; table?: number; seat?: number };

export function ordinal(n: number): string {
	const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
	return `${n}${suffix}`;
}

export type SplitId = 'top3' | 'steep3' | 'top2' | 'winner' | 'top5' | 'top8';

export const SPLITS: Record<SplitId, { label: string; shares: number[] }> = {
	top3: { label: '50 / 30 / 20', shares: [50, 30, 20] },
	steep3: { label: '60 / 25 / 15', shares: [60, 25, 15] },
	top2: { label: '65 / 35', shares: [65, 35] },
	winner: { label: 'Winner takes all', shares: [100] },
	top5: { label: 'Top 5 (big fields)', shares: [40, 25, 17, 11, 7] },
	top8: { label: 'Top 8 (very big fields)', shares: [32, 21, 15, 11, 8, 6, 4, 3] }
};

/**
 * Splits the pot. Lower places round to the nearest $5 (whole dollars for small pots)
 * and first place takes what is left, so the payouts always add up to the pot.
 */
export function payouts(pot: number, split: SplitId, entrants: number): number[] {
	if (pot <= 0 || entrants <= 0) return [];
	let shares = SPLITS[split].shares;
	if (entrants < shares.length) {
		const smaller = entrants === 2 ? SPLITS.top2 : SPLITS.top3;
		shares = entrants === 1 ? [100] : smaller.shares;
	}
	const step = pot >= 30 ? 5 : 1;
	const lower = shares.slice(1).map((share) => Math.round((pot * share) / 100 / step) * step);
	return [pot - lower.reduce((a, b) => a + b, 0), ...lower];
}

export type ChipColor = 'red' | 'green' | 'black' | 'gray';

export const CHIPS: Record<ChipColor, { label: string; value: number; owned: number }> = {
	red: { label: 'Red', value: 5, owned: 130 },
	green: { label: 'Green', value: 25, owned: 95 },
	black: { label: 'Black', value: 100, owned: 60 },
	gray: { label: 'Gray', value: 500, owned: 32 }
};

export type StackSize = 1000 | 1500;
export type Stack = Record<ChipColor, number>;

/** With 9 or more players, five blacks are swapped for one gray to stretch the blacks. */
export function startingStack(size: StackSize, players: number): Stack {
	const short = players >= 9;
	const gray = size === 1500 ? 1 : 0;
	return {
		red: 10,
		green: 10,
		black: short ? 2 : 7,
		gray: short ? gray + 1 : gray
	};
}

export function rebuyChips(size: StackSize): string {
	return size === 1500 ? '3 grays' : '2 grays';
}

/** Chips to pull from the case: every starting stack plus the grays paid out as rebuys. */
export function chipsNeeded(size: StackSize, players: number, rebuys: number): Stack {
	const stack = startingStack(size, players);
	return {
		red: stack.red * players,
		green: stack.green * players,
		black: stack.black * players,
		gray: stack.gray * players + (size / 500) * rebuys
	};
}

export function formatClock(ms: number): string {
	const total = Math.max(0, Math.ceil(ms / 1000));
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export type Clock = { index: number; remaining: number; endsAt: number | null };

/** Moves a running clock forward to `now`, rolling through any levels that have ended. */
export function tickClock(clock: Clock, now: number, levelMinutes: number): Clock {
	if (clock.endsAt === null) return clock;
	let { index, endsAt } = clock;
	while (now >= endsAt) {
		if (index === SCHEDULE.length - 1) return { index, remaining: 0, endsAt: null };
		index += 1;
		endsAt += durationMs(index, levelMinutes);
	}
	return { index, remaining: endsAt - now, endsAt };
}
