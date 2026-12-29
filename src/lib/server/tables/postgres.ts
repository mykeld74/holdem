// Used on the web: one row per game in Postgres (Neon).
import { neon } from '@neondatabase/serverless';
import { DISPLAY_TIMEOUT_MS, type TableStore } from './types';

export function postgresStore(url: string): TableStore {
	const sql = neon(url);
	let ready: Promise<unknown> | undefined;

	// Creates the table on first use, so there is no separate setup step. Matches db/schema.ts.
	const setUp = () =>
		(ready ??= sql`
			create table if not exists poker_table (
				code text primary key,
				key_hash text not null,
				rev integer not null,
				state jsonb not null,
				display_seen timestamptz,
				updated_at timestamptz not null default now()
			)`.catch((error: unknown) => {
			ready = undefined;
			throw error;
		}));

	return {
		async get(code) {
			await setUp();
			const [row] = await sql`
				select rev, state,
					coalesce(display_seen > now() - make_interval(secs => ${DISPLAY_TIMEOUT_MS / 1000}), false)
						as display
				from poker_table where code = ${code}`;
			return row
				? { rev: row.rev as number, state: row.state as unknown, display: row.display as boolean }
				: { rev: 0, state: null, display: false };
		},
		async put(code, keyHash, rev, state) {
			await setUp();
			const json = JSON.stringify(state);
			if (rev === 0)
				await sql`delete from poker_table where updated_at < now() - interval '30 days'`;
			const written =
				rev === 0
					? await sql`
							insert into poker_table (code, key_hash, rev, state)
							values (${code}, ${keyHash}, 1, ${json}::jsonb)
							on conflict (code) do nothing returning rev`
					: await sql`
							update poker_table
							set state = ${json}::jsonb, rev = rev + 1, updated_at = now()
							where code = ${code} and key_hash = ${keyHash} and rev = ${rev}
							returning rev`;
			if (written.length) return 'saved';
			const [row] = await sql`select key_hash from poker_table where code = ${code}`;
			return row && row.key_hash !== keyHash ? 'forbidden' : 'conflict';
		},
		async seeDisplay(code) {
			await setUp();
			await sql`
				update poker_table set display_seen = now()
				where code = ${code}
					and (display_seen is null or display_seen < now() - interval '2 seconds')`;
		}
	};
}
