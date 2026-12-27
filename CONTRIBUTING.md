# Contributing

- Work on a branch and open a pull request to `main`. All checks must pass before merging.
- Write commit messages like `feat(auth): add google login` or `fix(chat): keep unread count`.
- Install packages with exact versions. Add a library only when there is a technical reason.
- Never commit `.env` files, keys, or personal data. The Supabase secret key never goes in the browser or in a `VITE_` variable.
- Change the database only through a new file in `supabase/migrations/`.
