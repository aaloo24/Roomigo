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

Everyone can read and change only their own rows, enforced by row level security. Showing profiles to other people comes with discovery.

| Table | Holds | Who sees it |
| --- | --- | --- |
| `profiles` | First name, gender, study or work, bio, photo, when it was finished | Owner now, other members later |
| `profile_private` | Last name and date of birth | Owner only, always |
| `lifestyle` | Sleep, food, smoking, drinking, cleanliness, guests, languages | Owner now, other members later |
| `preferences` | Flat status, areas, budget, move-in date, who they are open to living with | Owner now, chosen fields later |
| `consents` | Which privacy text was agreed to, and when. Rows can't be changed or deleted from the browser. | Owner only |
| `localities` | Areas by city. `zone` groups areas that are close together. | Everyone signed in |

- `profile_private` refuses anyone under 18, counted by the date in India.
- `completed_at` can only be set by `complete_profile()`, which checks that every part is filled in. Supabase's advisor warns that signed-in people can call it. That is intended: it only touches the caller's own row.
- Deleting a user in Supabase deletes all their rows, but not their photo files. Account deletion in step 5 must do both.

## Photos

The private bucket `profile-photos` takes JPEG files up to 1 MB. Each person can only use two names, `<user id>/1.jpg` and `<user id>/2.jpg`: a new photo goes beside the current one and then replaces it. The app redraws every photo before upload, which removes hidden details such as the GPS position.
