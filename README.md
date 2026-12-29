# Hold'em Tracker

A Texas hold'em tournament clock. The phone (`/`) runs the game; a tablet (`/display?table=CODE`) shows it.

## Run at home

```sh
pnpm party
```

Games are kept in `.data/` on this computer. Phones and tablets on the same Wi-Fi use the printed Network address.

## Run online (Netlify)

Set `DATABASE_URL` to a Neon Postgres connection string in the site's environment variables. The app creates its
own table on first use. The starter's login demo pages are switched off outside development.

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.
