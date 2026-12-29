import { DATABASE_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { fileStore } from './file';
import { postgresStore } from './postgres';
import type { TableStore } from './types';

let store: TableStore | undefined;

export function tables(): TableStore {
	if (store) return store;
	// The starter project's example address doesn't count as a database.
	const hasDatabase = Boolean(DATABASE_URL) && !DATABASE_URL.includes('@host:port/');
	if (hasDatabase) return (store = postgresStore(DATABASE_URL));
	// Fail loudly on hosting, where keeping games in memory would silently lose them.
	if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
		error(503, 'Set DATABASE_URL to run online');
	}
	return (store = fileStore());
}
