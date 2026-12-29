import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit refuses to start when a setting is missing unless it is marked optional.
const optional = (value: string | undefined) => value ?? '';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'The database connection string.', schema: optional },
	ORIGIN: {
		description:
			'The app origin (base URL), e.g. `http://localhost:5173`. Only the login demo uses it.',
		schema: optional
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens, only for the login demo. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).',
		schema: optional
	}
});
