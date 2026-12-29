import type { Game, Saved } from './game.svelte';
import type { Table } from './table';

export type Role = 'remote' | 'display';

type Reply = {
	rev: number;
	state: Saved | null;
	now: number;
	display: boolean;
	lan: string | null;
};

/** Keeps one screen in step with the shared table. The remote writes; the display only reads. */
export class Sync {
	online = $state(false);
	/** True once this screen has heard from the table at least once. */
	ready = $state(false);
	displayConnected = $state(false);
	lan = $state<string | null>(null);
	/** Set on a tablet when no phone has started the table with this code. */
	missing = $state(false);
	/** Set on a phone that has the table's code but not its key. */
	denied = $state(false);

	private rev = 0;
	private synced = '';
	private lastPull = 0;
	private busy = false;

	constructor(
		private game: Game,
		private role: Role,
		private table: Table
	) {}

	start(): () => void {
		const timer = setInterval(() => void this.step(), 250);
		void this.step();
		return () => clearInterval(timer);
	}

	private get dirty() {
		return (
			this.role === 'remote' &&
			this.ready &&
			!this.denied &&
			JSON.stringify(this.game.s) !== this.synced
		);
	}

	private async step() {
		if (this.busy) return;
		const push = this.dirty;
		if (!push && Date.now() - this.lastPull < 1500) return;
		this.busy = true;
		try {
			if (push) await this.push();
			else await this.pull();
			this.online = true;
		} catch {
			this.online = false;
		} finally {
			this.lastPull = Date.now();
			this.busy = false;
		}
	}

	private async request(init?: RequestInit) {
		const sent = Date.now();
		const query = this.role === 'display' ? '?display' : '';
		const response = await fetch(`/api/tables/${this.table.code}${query}`, {
			...init,
			cache: 'no-store',
			signal: AbortSignal.timeout(4000)
		});
		if (response.status === 403) this.denied = true;
		if (!response.ok && response.status !== 409) throw new Error(`Sync ${response.status}`);
		const reply = (await response.json()) as Reply;
		// Both screens count down against the computer's clock, not their own.
		this.game.offset = reply.now - (sent + Date.now()) / 2;
		this.displayConnected = reply.display;
		this.lan = reply.lan;
		return { reply, conflict: response.status === 409 };
	}

	private async pull() {
		const { reply } = await this.request();
		if (!reply.state) {
			// A brand new table: the remote fills it on the next step.
			this.rev = reply.rev;
			this.synced = '';
			this.missing = this.role === 'display';
			if (this.missing) return;
		} else if (reply.rev !== this.rev && !this.dirty) {
			this.adopt(reply.rev, reply.state);
		}
		this.missing = false;
		this.ready = true;
	}

	private async push() {
		const body = JSON.stringify(this.game.s);
		const { reply, conflict } = await this.request({
			method: 'PUT',
			headers: { 'content-type': 'application/json', 'x-table-key': this.table.key ?? '' },
			body: `{"rev":${this.rev},"state":${body}}`
		});
		if (conflict) {
			if (reply.state) this.adopt(reply.rev, reply.state);
			else this.rev = reply.rev;
		} else {
			this.rev = reply.rev;
			this.synced = body;
		}
	}

	private adopt(rev: number, state: Saved) {
		this.game.load(state);
		this.rev = rev;
		this.synced = JSON.stringify(this.game.s);
	}
}
