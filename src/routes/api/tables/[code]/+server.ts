import { createHash } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { dev } from '$app/env';
import { error, json } from '@sveltejs/kit';
import { tables } from '#lib/server/tables/index.ts';
import { TABLE_CODE } from '#lib/poker/table.ts';
import type { RequestHandler } from './$types';

function checkCode(code: string) {
	if (!TABLE_CODE.test(code)) error(404, 'No such table');
	return code;
}

/** This computer's Wi-Fi address, so a phone on localhost can tell the tablet where to go. */
function lanAddress(host: string): string | null {
	if (!dev && host !== 'localhost' && host !== '127.0.0.1') return null;
	const all = Object.values(networkInterfaces()).flat();
	return all.find((a) => a?.family === 'IPv4' && !a.internal)?.address ?? null;
}

async function reply(code: string, url: URL, status = 200) {
	const table = await tables().get(code);
	return json(
		{ ...table, now: Date.now(), lan: lanAddress(url.hostname) },
		{ status, headers: { 'cache-control': 'no-store' } }
	);
}

export const GET: RequestHandler = async ({ params, url }) => {
	const code = checkCode(params.code);
	if (url.searchParams.has('display')) await tables().seeDisplay(code);
	return reply(code, url);
};

type Body = { rev?: unknown; state?: { players?: unknown; clock?: unknown } };

export const PUT: RequestHandler = async ({ params, request, url }) => {
	const code = checkCode(params.code);
	const key = request.headers.get('x-table-key') ?? '';
	if (!/^[0-9a-f]{32}$/.test(key)) error(403, 'Only the host can change this table');

	const text = await request.text();
	if (text.length > 20_000) error(413, 'Too large');
	let body: Body;
	try {
		body = JSON.parse(text) as Body;
	} catch {
		error(400, 'Not JSON');
	}
	const { rev, state } = body ?? {};
	if (!Number.isInteger(rev) || !Array.isArray(state?.players) || !state.clock) {
		error(400, 'Not a tournament');
	}

	const keyHash = createHash('sha256').update(key).digest('hex');
	const result = await tables().put(code, keyHash, rev as number, state);
	if (result === 'forbidden') error(403, 'Only the host can change this table');
	return reply(code, url, result === 'saved' ? 200 : 409);
};
