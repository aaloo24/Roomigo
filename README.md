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
| `npm run test:e2e` | The finished build in a browser, with the headers it gets on Vercel, at desktop and phone size. Run `npx playwright install chromium` once first. |
| `npm run build` | The production build |
| `npm run test:db` | That people can't reach each other's data. Needs a local Supabase, see below. |
| `npm run test:journey` | Signing up, the whole profile setup and editing, discovering people, matching and live chat between two people, saving, blocking, reporting and deleting an account, with real emails and photos on a local Supabase |

The last two need [Docker](https://www.docker.com/products/docker-desktop/). Run `npx supabase start` first and `npx supabase stop` afterwards. They never touch the live project.

GitHub runs everything except `test:e2e` on every pull request.

## Measure it

The founder dashboard is at `/admin/analytics`. What is measured, what is never measured and how to set up the tools is in [docs/ANALYTICS.md](docs/ANALYTICS.md).

## Put it online

Follow [docs/LAUNCH.md](docs/LAUNCH.md). It has the steps for Vercel and the list to go through before inviting people.

## Set up sign-in

This is done once, in the dashboards. The steps are in [docs/SIGN-IN.md](docs/SIGN-IN.md).

## Change the name or the launch city

Both are in `src/config/site.ts`, and only there. `public/link-preview.jpg` shows the tagline but not the name.

## Pictures

`src/assets/local-art/` is ignored by Git, because we don't have clear rights to those pictures. Without them the page shows 3D keys and initials instead of people. Put licensed pictures there under the same names to try them. To publish them, remove the folder from `.gitignore`.

`src/assets/sample-rooms/` holds free photos for the sample rooms, credited in [docs/PHOTO-CREDITS.md](docs/PHOTO-CREDITS.md).
