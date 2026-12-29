import { advise, draw, movesFor, openSeat, seatFor, type Placement, type Seated } from './seating';
import {
	BREAK_INDEX,
	MAX_PLAYERS,
	ONE_TABLE_SEATS,
	SCHEDULE,
	durationMs,
	payouts,
	tickClock,
	type Clock,
	type Player,
	type SplitId,
	type StackSize
} from './tournament';

const STORAGE_KEY = 'poker-night:v1';

export const THEMES = {
	electric: { label: 'Electric', swatch: ['#030716', '#22e4ff'] },
	'electric-pulse': { label: 'Pulse', swatch: ['#080a24', '#9d7bff'] },
	'electric-circuit': { label: 'Circuit', swatch: ['#01101a', '#2dffd0'] },
	'electric-arc': { label: 'Arc', swatch: ['#02040c', '#3d7bff'] },
	'electric-surge': { label: 'Surge', swatch: ['#0626a8', '#22e4ff'] },
	'electric-lime': { label: 'GitHub Green', swatch: ['#0d1117', '#39d353'] },
	'electric-emerald': { label: 'Emerald', swatch: ['#03140f', '#1fe6a0'] },
	'electric-ember': { label: 'Ember', swatch: ['#140702', '#ff8a1f'] },
	midnight: { label: 'Midnight', swatch: ['#070b1a', '#6cb2ff'] },
	glacier: { label: 'Glacier', swatch: ['#e8f2ff', '#1458d4'] },
	broadcast: { label: 'Broadcast', swatch: ['#1238c4', '#ffffff'] }
};

export type ThemeId = keyof typeof THEMES;

export type Saved = {
	players: Player[];
	out: number[];
	nextId: number;
	buyIn: number;
	split: SplitId;
	stackSize: StackSize;
	levelMinutes: number;
	maxRebuys: number;
	sound: boolean;
	theme: ThemeId;
	started: boolean;
	clock: Clock;
	multiTable: boolean;
	seatsPerTable: number;
	/** The latest seat changes, kept up so players can read where to go. */
	moves: Placement[];
	/** Whether the seating chart is up, on the tablet and the phone. */
	seatsShown: boolean;
};

function newPlayer(id: number): Player {
	return { id, name: '', rebuys: 0 };
}

function defaults(): Saved {
	return {
		players: Array.from({ length: 8 }, (_, i) => newPlayer(i + 1)),
		out: [],
		nextId: 9,
		buyIn: 20,
		split: 'top3',
		stackSize: 1500,
		levelMinutes: 20,
		maxRebuys: 1,
		sound: true,
		theme: 'midnight',
		started: false,
		multiTable: false,
		seatsPerTable: 10,
		moves: [],
		seatsShown: false,
		clock: { index: 0, remaining: 20 * 60_000, endsAt: null }
	};
}

/** Fills in settings a saved night doesn't have yet. */
function complete(saved: Partial<Saved>): Saved {
	const state = { ...defaults(), ...saved };
	// More players than one table holds can only be a multi-table night.
	if (state.players.length > ONE_TABLE_SEATS) state.multiTable = true;
	return state;
}

function restore(): Saved {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) return complete(JSON.parse(raw) as Partial<Saved>);
	} catch {
		// Storage is blocked or the saved data is damaged: start fresh.
	}
	return defaults();
}

export class Game {
	s = $state<Saved>(restore());

	/** How far this device's clock is from the computer's, in milliseconds. */
	offset = 0;
	now = $state(Date.now());

	/** The clock as it reads right now. `s.clock` only changes when someone taps a control. */
	live = $derived(tickClock(this.s.clock, this.now, this.s.levelMinutes));
	entry = $derived(SCHEDULE[this.live.index]);
	running = $derived(this.live.endsAt !== null);
	duration = $derived(durationMs(this.live.index, this.s.levelMinutes));
	entrants = $derived(this.s.players.length);
	rebuys = $derived(this.s.players.reduce((n, p) => n + p.rebuys, 0));
	pot = $derived((this.entrants + this.rebuys) * this.s.buyIn);
	prizes = $derived(payouts(this.pot, this.s.split, this.entrants));
	remainingPlayers = $derived(this.entrants - this.s.out.length);
	totalChips = $derived((this.entrants + this.rebuys) * this.s.stackSize);
	averageStack = $derived(Math.round(this.totalChips / Math.max(1, this.remainingPlayers)));
	rebuysOpen = $derived(this.live.index < BREAK_INDEX);

	/** Players still in who have been given a seat. */
	seated = $derived(
		this.s.players.flatMap((p): Seated[] =>
			p.table && p.seat && !this.s.out.includes(p.id)
				? [{ id: p.id, table: p.table, seat: p.seat }]
				: []
		)
	);
	drawn = $derived(this.s.players.some((p) => p.table));
	perTable = $derived(this.s.multiTable ? this.s.seatsPerTable : ONE_TABLE_SEATS);
	maxPlayers = $derived(this.s.multiTable ? MAX_PLAYERS : ONE_TABLE_SEATS);
	advice = $derived(advise(this.seated, this.perTable));

	/** Going back to one table is only possible once everyone fits at it. */
	setMultiTable(on: boolean) {
		if (!on && this.entrants > ONE_TABLE_SEATS) return;
		this.s.multiTable = on;
		if (!on && this.s.players.some((p) => (p.table ?? 1) > 1)) this.clearSeats();
	}

	clearSeats() {
		this.s.players.forEach((p) => {
			delete p.table;
			delete p.seat;
		});
		this.s.moves = [];
		this.s.seatsShown = false;
	}

	private assign(placements: Placement[]) {
		for (const { id, table, seat } of placements) {
			const player = this.s.players.find((p) => p.id === id);
			if (player) Object.assign(player, { table, seat });
		}
	}

	/** Random seats for everyone still in. */
	drawSeats() {
		const ids = this.s.players.filter((p) => !this.s.out.includes(p.id)).map((p) => p.id);
		this.clearSeats();
		this.assign(draw(ids, this.perTable));
		this.s.seatsShown = true;
	}

	followAdvice() {
		if (!this.advice) return;
		const moves = movesFor(this.advice, this.seated, this.perTable);
		this.assign(moves);
		this.s.moves = moves;
	}

	/** Gives a new or returning player a seat, keeping their old one if it is still free. */
	private sit(player: Player) {
		if (!this.drawn) return;
		const others = this.seated.filter((s) => s.id !== player.id);
		const { table, seat } = player;
		if (table && seat && others.some((s) => s.table === table)) {
			const free = !others.some((s) => s.table === table && s.seat === seat);
			if (free) return;
			const next = openSeat(others, table, this.perTable);
			if (next) return this.assign([{ id: player.id, table, seat: next }]);
		}
		const placed = { id: player.id, ...seatFor(others, this.perTable) };
		this.assign([placed]);
		this.s.moves = [placed];
	}

	save() {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.s));
		} catch {
			// Nothing to do: the night still works, it just won't survive a reload.
		}
	}

	load(state: Saved) {
		this.s = complete(state);
		this.tick();
	}

	private time() {
		return Date.now() + this.offset;
	}

	tick() {
		this.now = this.time();
	}

	/** Brings the stored clock up to date before changing it. */
	private rebase(): Clock {
		this.tick();
		this.s.clock = tickClock(this.s.clock, this.now, this.s.levelMinutes);
		return this.s.clock;
	}

	toggle() {
		const { index, remaining, endsAt } = this.rebase();
		if (endsAt !== null) {
			this.s.clock = { index, remaining, endsAt: null };
		} else if (remaining > 0) {
			this.s.started = true;
			this.s.clock = { index, remaining, endsAt: this.now + remaining };
		}
	}

	private setClock(index: number, remaining: number) {
		const endsAt = this.s.clock.endsAt === null ? null : this.now + remaining;
		this.s.clock = { index, remaining, endsAt };
	}

	goTo(index: number) {
		if (index < 0 || index >= SCHEDULE.length) return;
		this.rebase();
		this.setClock(index, durationMs(index, this.s.levelMinutes));
	}

	addTime(ms: number) {
		const { index, remaining } = this.rebase();
		this.setClock(index, Math.max(1000, remaining + ms));
	}

	setLevelMinutes(minutes: number) {
		const { index } = this.rebase();
		this.s.levelMinutes = minutes;
		// Before the first hand the clock resets; mid-game the new length starts next level.
		if (!this.s.started) this.goTo(index);
	}

	setPlayerCount(count: number) {
		const target = Math.min(this.maxPlayers, Math.max(2, Math.round(count) || 2));
		while (this.s.players.length < target) this.addPlayer();
		for (let i = this.s.players.length - 1; i >= 0 && this.s.players.length > target; i--) {
			const p = this.s.players[i];
			// Never silently drop someone who has a rebuy or a finishing place recorded.
			if (p.rebuys === 0 && !this.s.out.includes(p.id)) this.s.players.splice(i, 1);
		}
	}

	addPlayer() {
		if (this.s.players.length >= this.maxPlayers) return;
		this.s.players.push(newPlayer(this.s.nextId++));
		this.sit(this.s.players[this.s.players.length - 1]);
	}

	removePlayer(id: number) {
		if (this.s.players.length <= 2) return;
		this.s.players = this.s.players.filter((p) => p.id !== id);
		this.s.out = this.s.out.filter((o) => o !== id);
	}

	canRebuy(player: Player): boolean {
		return this.rebuysOpen && player.rebuys < this.s.maxRebuys;
	}

	rebuy(player: Player) {
		if (!this.canRebuy(player)) return;
		player.rebuys += 1;
		if (this.s.out.includes(player.id)) this.bringBack(player.id);
	}

	undoRebuy(player: Player) {
		if (player.rebuys > 0) player.rebuys -= 1;
	}

	knockOut(id: number) {
		if (this.remainingPlayers > 1 && !this.s.out.includes(id)) this.s.out.push(id);
	}

	bringBack(id: number) {
		this.s.out = this.s.out.filter((o) => o !== id);
		const player = this.s.players.find((p) => p.id === id);
		if (player) this.sit(player);
	}

	/** Finishing place, or null while the player is still in. */
	place(id: number): number | null {
		const i = this.s.out.indexOf(id);
		if (i >= 0) return this.entrants - i;
		return this.remainingPlayers === 1 && this.s.out.length > 0 ? 1 : null;
	}

	nameOf(player: Player): string {
		return player.name.trim() || `Player ${this.s.players.indexOf(player) + 1}`;
	}

	playerAtPlace(place: number): Player | undefined {
		return this.s.players.find((p) => this.place(p.id) === place);
	}

	/** Clears the clock, rebuys and knockouts. Names and settings stay. */
	newNight() {
		this.s.players.forEach((p) => (p.rebuys = 0));
		this.clearSeats();
		this.s.out = [];
		this.s.started = false;
		this.s.clock = { index: 0, remaining: this.s.levelMinutes * 60_000, endsAt: null };
	}
}
