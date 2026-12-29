import type { Handle } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';

// Login is only used by the starter project's demo pages, which stay off outside development
// so that a published app has no open sign-up. The poker screens don't need an account.
export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (!path.startsWith('/demo') && !path.startsWith('/api/auth')) return resolve(event);
	if (!dev) return new Response('Not found', { status: 404 });

	const { auth } = await import('#lib/server/auth.ts');
	const { svelteKitHandler } = await import('better-auth/svelte-kit');
	const session = await auth.api.getSession({ headers: event.request.headers });
	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}
	return svelteKitHandler({ event, resolve, auth, building });
};
