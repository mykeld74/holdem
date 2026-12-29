// Used on your own computer: tables live in memory with a copy on disk. Web hosting needs the
// database store instead, because each request there may run on a different machine.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DISPLAY_TIMEOUT_MS, type TableStore } from './types';

const FILE = '.data/tables.json';

type Row = { keyHash: string; rev: number; state: unknown };

export function fileStore(): TableStore {
	const rows = new Map<string, Row>(read());
	const seen = new Map<string, number>();

	return {
		get(code) {
			const row = rows.get(code);
			return Promise.resolve({
				rev: row?.rev ?? 0,
				state: row?.state ?? null,
				display: Date.now() - (seen.get(code) ?? 0) < DISPLAY_TIMEOUT_MS
			});
		},
		put(code, keyHash, rev, state) {
			const row = rows.get(code);
			if (row && row.keyHash !== keyHash) return Promise.resolve('forbidden');
			if (rev !== (row?.rev ?? 0)) return Promise.resolve('conflict');
			rows.set(code, { keyHash, rev: rev + 1, state });
			try {
				mkdirSync('.data', { recursive: true });
				writeFileSync(FILE, JSON.stringify([...rows]));
			} catch {
				// Read-only disk: tables still work until the server stops.
			}
			return Promise.resolve('saved');
		},
		seeDisplay(code) {
			seen.set(code, Date.now());
			return Promise.resolve();
		}
	};
}

function read(): [string, Row][] {
	try {
		return JSON.parse(readFileSync(FILE, 'utf8')) as [string, Row][];
	} catch {
		return [];
	}
}
