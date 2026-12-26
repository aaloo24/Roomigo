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
