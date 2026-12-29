/** Which game a screen belongs to. The code lets you watch it; the key lets you control it. */
export type Table = { code: string; key?: string };

// No 0/O or 1/I, so a code read across the room can't be mistyped.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TABLE_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

const HOST = 'poker-night:table';
const WATCH = 'poker-night:watching';

function random(length: number) {
	return crypto.getRandomValues(new Uint8Array(length));
}

function read(name: string): string | null {
	try {
		return localStorage.getItem(name);
	} catch {
		return null;
	}
}

function write(name: string, value: string) {
	try {
		localStorage.setItem(name, value);
	} catch {
		// Private browsing: the table only lasts until the page is closed.
	}
}

/** The phone's table: from a co-host link, else the one it already runs, else a new one. */
export function hostTable(): Required<Table> {
	const link = new URLSearchParams(location.hash.slice(1));
	const shared = { code: link.get('table') ?? '', key: link.get('key') ?? '' };
	if (TABLE_CODE.test(shared.code) && shared.key) {
		write(HOST, JSON.stringify(shared));
		history.replaceState(history.state, '', location.pathname);
		return shared;
	}
	try {
		const saved = JSON.parse(read(HOST) ?? '') as Required<Table>;
		if (TABLE_CODE.test(saved.code) && saved.key) return saved;
	} catch {
		// Nothing saved yet.
	}
	const table = {
		code: Array.from(random(6), (n) => ALPHABET[n % ALPHABET.length]).join(''),
		key: Array.from(random(16), (n) => n.toString(16).padStart(2, '0')).join('')
	};
	write(HOST, JSON.stringify(table));
	return table;
}

/** The tablet's table: from the link, else the one it showed last time. */
export function watchedTable(): Table | null {
	const code = (new URLSearchParams(location.search).get('table') ?? read(WATCH) ?? '')
		.trim()
		.toUpperCase();
	if (!TABLE_CODE.test(code)) return null;
	write(WATCH, code);
	return { code };
}
