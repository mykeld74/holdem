export type Table = { rev: number; state: unknown; display: boolean };

export type WriteResult = 'saved' | 'conflict' | 'forbidden';

export interface TableStore {
	get(code: string): Promise<Table>;
	/** Creates the table when `rev` is 0, otherwise replaces revision `rev`. */
	put(code: string, keyHash: string, rev: number, state: unknown): Promise<WriteResult>;
	/** Notes that a tablet is showing this table right now. */
	seeDisplay(code: string): Promise<void>;
}

/** How long after its last check-in a tablet still counts as connected. */
export const DISPLAY_TIMEOUT_MS = 6000;
