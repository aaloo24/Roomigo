# Database

Supabase PostgreSQL. Every change is a numbered file in `supabase/migrations/`, and those files are the full history.

## waitlist

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `email` | text | Lower case, unique, at most 254 characters |
| `city` | text | 2 to 60 characters |
| `created_at` | timestamptz | When they joined |
| `source` | text | The visitor's network, scrambled with a secret in `private.waitlist_salt`. Removed after a day. |

The browser can't read or write this table. It can only call `join_waitlist(p_email, p_city)`, which adds a row and returns nothing. A repeated email is ignored and gets the same answer as a new one, so the form doesn't reveal who has joined.

One network can add 30 new emails an hour, and everyone together 1,000. Over that it answers 429 and the form says to try later. To change the numbers, replace `join_waitlist` in a new migration. This slows made-up signups down. Someone with many networks can still add some, so confirm addresses by email before relying on the list.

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
| `consents` | Which privacy text and terms were agreed to, and when. Rows can't be changed or deleted from the browser. | Owner only |
| `localities` | Areas by city. `zone` groups areas that are close together. | Everyone signed in |

- `profile_private` refuses anyone under 18, counted by the date in India.
- `completed_at` can only be set by `complete_profile()`, which checks that every part is filled in. Supabase's advisor warns that signed-in people can call it. That is intended: it only touches the caller's own row.
- Deleting a user in Supabase deletes all their rows, but not their photo files. `delete_account()` therefore refuses until the app has deleted the photos.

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

The score is lifestyle 21, cleanliness 7, daily rhythm 7, budget 25, location 20, food 15, study or work 5. Cleanliness and rhythm were inside lifestyle (35) before and weigh the same as then. When both people have taken the roommate quiz, `quiz_share` is how much of the lifestyle part comes from it. The weights are a starting judgement, not research.

- Lifestyle: average of sleep, cleanliness, guests, smoking and drinking. Same answer 1, neighbouring 0.5, opposite 0.
- Budget: the shared part of both ranges divided by the narrower one.
- Location: same area 1, same part of the city 0.7, otherwise 0.3.
- Food: same 1, workable 0.5, clash 0.
- Study or work: same 1, otherwise 0.5.

Measured on a local copy with 10,000 made-up members who nearly all fit each other: the deck takes 0.27 seconds, 180 matches 0.013. Supabase's advisor warns that `closeness`, `food_fit` and `budget_fit` have no fixed `search_path`. That is intended: setting it made the deck almost three times slower, and they use only built-in functions.

Supabase's advisor warns that signed-in people can call `discover`, `swipe`, `count_sample_swipes` and `restart_samples` with their owner's rights. That is intended: each one works only for the caller.

## Matches and chat

| Part | What it does |
| --- | --- |
| `matches` | One row per pair, made only by the `match_keys` trigger when both have sent a key. A lock on the pair makes sure two keys at the same instant can't miss each other. The two people can read it. |
| `conversations` | How far each person has read. Closed to the browser, so nobody sees whether a message was read. |
| `messages` | Text, sender and time. `seq` gives the order. Only the two people can read them, and nobody can change them. |
| `found_roommates` | Who found a roommate, and through which match. Owner only; matches are told that they found one, not who. |
| `my_matches()` | The caller's matches with the last message and unread count |
| `matched_person(match)` | The full profile of a match, also after either person changes their search |
| `send_message(match, id, text)` | At most 30 a minute (`private.scoring`) and 1,000 characters. The device picks the id, so a retry can't add a message twice. |
| `read_chat`, `found_roommate`, `look_again` | Each changes only the caller's own state |
| `private.compare(me, people)` | The scores and the shared parts of a profile, for the deck and for matches |

Live updates use private Supabase Realtime channels, with rules on `realtime.messages`:

- `user:<id>` tells that person which chat has news. It never carries the message itself. Only the database can send on it.
- `online:<id>` shows that person's matches that the app is open. Only that person can appear in it.

If live updates are down, the app looks for news every 20 seconds.

Supabase's advisor warns about these functions as it does for `discover`. That is intended. It also notes that `conversations` has security on and no rules, which is what keeps it closed.

## Saved, safety and account

| Part | What it does |
| --- | --- |
| `favorites` | Who someone saved. Owner only. `my_saved()` shows only those the owner may still see. |
| `blocks` | Who blocked whom. Closed to the browser; the blocker sees their own list through `my_blocks()`. |
| `matches.ended_at` | Set by `end_match()`. The chat closes for both, and is deleted 90 days later. |
| `private.is_open(match)` | Whether a match can still be opened: not ended, no block, nobody paused. Every match and chat function and the rules on `matches` and `messages` use it. |
| `reports` | Reason, words, and a copy of what the reporter could see, with the last 50 messages. Stays when an account is deleted, for up to a year. |
| `suspensions` | Paused accounts. Only a person who reads reports can add or lift one. |
| `private.admins` | Who may read reports, at `/reports` in the app, and open the founder dashboard |
| `verifications` | The confirmed college or work address. Others see only the kind and the domain. |
| `delete_account()` | Deletes the caller's account, everything that hangs on it and their waitlist entry |
| `private.clean_up()` | Runs every night at 3:00 in India through `pg_cron` |

To let someone read reports and open the founder dashboard, run this in the SQL editor:

```sql
insert into private.admins (user_id) select id from auth.users where email = 'name@example.com';
```

The email check uses Supabase Auth to send the code, so one email service covers it and signing in. The code opens a second sign-in, in memory only, that proves who owns the address. `finish_email_check()` is called with that second sign-in, gives the badge to the person who asked, and removes the empty account Auth made for the address. Domains that anyone can use, such as gmail.com, are listed in `private.open_mail_domains`. The badge shows that someone can read mail at that domain. It does not prove who they are.

A blocked person whose app is already listening can still see whether the other is online until their live connection renews. The app itself stops listening at once.

## Rooms

| Part | What it does |
| --- | --- |
| `room_listings` | A room on offer (`have`), someone who needs one (`need`), or people looking for a flat together (`together`) |
| `room_images`, `room_amenities` | What belongs to a listing |
| `saved_rooms` | Who saved which room. `my_saved_rooms()` shows only those the owner may still see. |
| `room_requests` | Who asked about which room, with the note and the answer |
| `find_rooms()`, `room()` | The feed and one room. Both leave out blocked, paused and hidden people, and anyone the gender choices rule out in either direction. |
| `post_room()`, `set_room_open()`, `my_rooms()` | Post, change, hide and list your own |
| `ask_about_room()`, `my_room_requests()`, `answer_room_request()` | Asking is a key to the owner, and a yes is a key back, so it makes a match. The person who asked is never told about a no. |
| `room-photos` | Private storage for photos. A photo can be read only by people who can see its room. |

The limits (3 rooms, 6 photos, 20 requests a day, 45 days until a listing hides) are in `private.scoring`.

## Map and quiz

| What | For |
| --- | --- |
| `places` | Metro stations, colleges and offices with their position. Any member can read them. |
| `localities.lat`, `lng` | The middle of each area |
| `room_listings.lat`, `lng` | The owner's optional pin, rounded to a grid of about 300 metres before it is saved. The exact spot is never stored. |
| `preferences.place_id` | Where someone goes most days. Only they can read it. Distances are measured from there, or else from their areas. |
| `quiz_answers` | The nine answers of the roommate quiz. Others see them through `discover()` and the like, and only if they took the quiz too. |
| `private.km()`, `private.pets_fit()` | Distance in a straight line, and whether two people's wishes about pets go together |

Positions come from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, Open Database License), and a few were placed by hand. To add a place, insert it in a new migration. The map itself is drawn by MapLibre with free tiles from [OpenFreeMap](https://openfreemap.org), which needs no account or key. Its address is in the Content-Security-Policy in `vercel.json`.

## Sample people

`supabase/demo/add.sql` adds made-up people (`profiles.is_demo`), and `remove.sql` takes them out. Only accounts in `private.testers` ever see them. They have no password or real address, so nobody can sign in as them. `keys.sql` makes some of them send every tester a key, so that a key back is a match. `rooms.sql` gives some of them rooms, and two of them ask about any room a tester posts. `map-and-quiz.sql` adds their quiz answers and room pins. They answer messages through `sample_reply()`, which works only for sample people.

## Founder dashboard

| Part | What it does |
| --- | --- |
| `private.activity` | One row for each person and day they opened the app, by the clock in India. No time and no page. Removed after 180 days. |
| `mark_active()` | Adds today for the caller |
| `private.alert_rules` | For each alert: the lowest rate that is fine, and the smallest group it is judged on |
| `private.members` | Everyone who has signed in at least once, plus sample people |
| `private.group_counts(days, samples)` | Counts for everyone, students, professionals and each city |
| `founder_stats(days, samples)` | Everything on the dashboard in one answer. Refuses everyone who is not in `private.admins`. |
| `set_alert_rule(metric, lowest, few)` | Changes one alert. Admins only. |

What each number means is in [ANALYTICS.md](ANALYTICS.md). Measured on a local copy with 10,000 made-up members, 160,000 swipes and 80,000 messages: 0.8 seconds for 30 days and 1.5 for 90.

Supabase's advisor warns that signed-in people can call these functions with their owner's rights. That is intended: `mark_active` touches only the caller, and the other two check for an admin first.
