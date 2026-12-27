# Launch

## 1. Put it on Vercel

1. In [Vercel](https://vercel.com/new), import the GitHub repository. `vercel.json` already holds the build settings, the security headers and the rule that sends every address to the app.
2. Add these under Environment Variables, then deploy. They can all be read by visitors, so never put a secret here.

   | Name                     | Value                                                     |
   | ------------------------ | --------------------------------------------------------- |
   | `VITE_SUPABASE_URL`      | `https://zzcjpdbnsnnqbtcabadz.supabase.co`                |
   | `VITE_SUPABASE_ANON_KEY` | The publishable key: Supabase, Project Settings, API Keys |
   | `VITE_CONTACT_EMAIL`     | The address people can write to. It is shown on the site. |
   | `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST`, `VITE_GA_ID`, `VITE_CLARITY_ID` | Optional, see [ANALYTICS.md](ANALYTICS.md) |

3. Tell Supabase and Google the new address: [SIGN-IN.md](SIGN-IN.md), steps 1 and 2.
4. Changing a variable takes effect only after a new deployment.

A later custom domain is added in Vercel under Settings, Domains, which shows the DNS records to create. Then repeat step 3 with it.

## 2. Before inviting friends

- [ ] Codes arrive at an address that isn't yours ([SIGN-IN.md](SIGN-IN.md), step 3), or Google sign-in works for someone else.
- [ ] `VITE_CONTACT_EMAIL` is set, and someone reads it.
- [ ] You know who reads reports, and how often. Settings, Reports in the app.
- [ ] One full round on a real phone: sign up, photo, match, chat, block, delete the account.

The sample people can stay for this. Only accounts in `private.testers` see them.

## 3. Before telling the public

- [ ] The sample people are gone: run `supabase/demo/remove.sql` in the SQL editor.
- [ ] The settings in [ANALYTICS.md](ANALYTICS.md) are done in PostHog, Google Analytics and Clarity.
- [ ] A lawyer in India has read the terms and the privacy page, including the part about analytics. Then change the dates in `src/features/legal/version.ts`, and members are asked to agree again.
- [ ] The pictures on the landing page have clear rights. The ones in `src/assets/local-art/` don't, and never leave the computer. Without them the page shows a 3D key.
- [ ] The product name is final (`src/config/site.ts`), and so are the domain and the Google app name.
- [ ] There is a plan for backups. Supabase's free plan makes none, and pauses a project that nobody uses for a week.
- [ ] Cloudflare Turnstile protects sign-in, if made-up accounts become a problem. Supabase supports it, and it needs a small change in the sign-in form.
- [ ] There is a separate Supabase project for development. Until then, test only on the local copy (README) and never on live data.
- [ ] Enough people in one city are waiting, so nobody opens an empty deck. See the `waitlist` table.

If Supabase or an analytics tool moves to another address, add that address to `Content-Security-Policy` in `vercel.json`. Otherwise browsers block it.
