# Roomigo

A web app that helps students and young professionals in India find a compatible roommate.

React, TypeScript, Vite, Tailwind CSS and Supabase. Progress is in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) and the database is described in [docs/DATABASE.md](docs/DATABASE.md).

## Run it

You need Node.js 22.22.2 or newer.

1. Install the packages: `npm ci`
2. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase dashboard, Project Settings, API Keys, publishable key).
3. Start it: `npm run dev`, then open http://localhost:5173

To open it on a phone on the same Wi-Fi, use `npm run dev:phone` and open the Network address it prints.

## Check it

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm run lint` | Code rules |
| `npm test` | Unit and form tests |
| `npm run test:e2e` | The whole page in a browser, at desktop and phone size. Run `npx playwright install chromium` once first. |
| `npm run build` | The production build |

GitHub runs all of these except the browser tests on every pull request.

## Change the name or the launch city

Both are in `src/config/site.ts`, and only there.

## Pictures

`src/assets/local-art/` is ignored by Git, because we don't have clear rights to those pictures. Without them the page shows 3D keys and initials instead of people. Put licensed pictures there under the same names to try them. To publish them, remove the folder from `.gitignore`.
