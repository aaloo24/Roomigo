# Database

Supabase PostgreSQL. Every change is a numbered file in `supabase/migrations/`, and those files are the full history.

## waitlist

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `email` | text | Lower case, unique, at most 254 characters |
| `city` | text | 2 to 60 characters |
| `created_at` | timestamptz | When they joined |

The browser can't read or write this table. It can only call `join_waitlist(p_email, p_city)`, which adds a row and returns nothing. A repeated email is ignored and gets the same answer as a new one, so the form doesn't reveal who has joined.

Supabase's security advisor warns that `join_waitlist` runs with its owner's rights and is open to visitors. That is intended: it is the only way in, and it can only add one checked row.

To see signups, open the Supabase dashboard, then Table Editor, then `waitlist`.

## Profiles

Everyone can read and change only their own rows, enforced by row level security. Other people's details arrive only through `discover()`, described below.

| Table | Holds | Who sees it |
| --- | --- | --- |
| `profiles` | First name, gender, study or work, bio, photo, when it was finished | Owner; others through `discover()` |
| `profile_private` | Last name and date of birth | Owner only, always |
| `lifestyle` | Sleep, food, smoking, drinking, cleanliness, guests, languages | Owner; others through `discover()` |
| `preferences` | Flat status, areas, budget, move-in date, who they are open to living with | Owner; others through `discover()`, except who they are open to |
| `consents` | Which privacy text was agreed to, and when. Rows can't be changed or deleted from the browser. | Owner only |
| `localities` | Areas by city. `zone` groups areas that are close together. | Everyone signed in |

- `profile_private` refuses anyone under 18, counted by the date in India.
- `completed_at` can only be set by `complete_profile()`, which checks that every part is filled in. Supabase's advisor warns that signed-in people can call it. That is intended: it only touches the caller's own row.
- Deleting a user in Supabase deletes all their rows, but not their photo files. Account deletion in step 5 must do both.

## Photos

The private bucket `profile-photos` takes JPEG files up to 1 MB. Each person can only use two names, `<user id>/1.jpg` and `<user id>/2.jpg`: a new photo goes beside the current one and then replaces it. The app redraws every photo before upload, which removes hidden details such as the GPS position.

Someone else's current photo can be opened only by people who may meet them (`private.can_see_photo`).

## Discovery

| Part | What it does |
| --- | --- |
| `private.can_meet(me)` | The rules nobody can switch off, in both directions: same city, gender choice, not two flats, move-in dates close enough, finished profiles |
| `discover(limit)` | The next people for the caller with scores, after their filters, without anyone already decided about |
| `swipe(target, action, note)` | Saves `pass`, `key` or `super`. The person swiping is always taken from the session. |
| `swipes` | One row per pair and direction. People can read only their own, so nobody can look up who skipped them. |
| `filters` | Each person's filters. Owner only. |
| `private.scoring` | Weights and limits by version. To change them, add a row in a new migration. |

The `private` schema can't be reached through the API.

The score is lifestyle 35, budget 25, location 20, food 15, study or work 5. The weights are a starting judgement, not research.

- Lifestyle: average of sleep, cleanliness, guests, smoking and drinking. Same answer 1, neighbouring 0.5, opposite 0.
- Budget: the shared part of both ranges divided by the narrower one.
- Location: same area 1, same part of the city 0.7, otherwise 0.3.
- Food: same 1, workable 0.5, clash 0.
- Study or work: same 1, otherwise 0.5.

Supabase's advisor warns that signed-in people can call `discover`, `swipe`, `count_sample_swipes` and `restart_samples` with their owner's rights. That is intended: each one works only for the caller.

## Sample people

`supabase/demo/add.sql` adds made-up people (`profiles.is_demo`), and `remove.sql` takes them out. Only accounts in `private.testers` ever see them. They have no password or real address, so nobody can sign in as them.
