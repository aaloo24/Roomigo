# Development status

Roomigo is built in small steps. Each step is tested by the owner before the next one starts.

## Step 1: landing page and waitlist (done)

- Landing page with live 3D, how it works, features with a sample card deck, questions, and the waitlist.
- Waitlist saved in Supabase with the visitor's city.
- Checks on GitHub for every pull request.

## Step 2: sign-in and profiles (done)

- Sign-in with Google or an emailed code. Sessions survive a refresh.
- Five setup steps that save as you go and can be finished on another device. Only for people aged 18 and over, with recorded consent.
- Profile page where every answer and the photo can be changed.

Left for later steps on purpose: account deletion, block and report, and the college or work email check (step 5), and "I found my roommate" (step 4).

## Step 3: discover roommates (done)

- A deck of people who fit in both directions: gender choice, move-in dates within 60 days, and not two people who each have a flat.
- A compatibility score from 0 to 100 worked out in the database by fixed rules, with the reasons in plain words.
- Skip, send a key, or send one super key a day with an optional note. By swiping, buttons or arrow keys.
- Nobody comes twice. Someone skipped can return after 30 days if they changed their profile.
- Filters that are remembered on every device.
- Sample people for testing, labelled "Sample" and shown only to listed testers. See `supabase/demo/`.

Left for later steps on purpose: a match when two people send each other a key (step 4; keys sent now are kept and count then), saving people, the verified badge, block and report (step 5).

## Step 4: matches and chat (done)

- Two keys make a match, with the 3D match moment. People who had already sent each other a key are matched too.
- Matches screen, and live chat with emoji, times, unread counts, earlier messages and "Online".
- Messages written without internet are kept while the app is open and sent when it is back, once each and in order.
- "I found my roommate" on the profile and in every chat. It hides the person from discovery until they look again.
- Sample people answer messages, so one tester can try the chat. See `supabase/demo/`.

Left for later on purpose: an email about unread messages (needs an email service).

## Step 5: saved profiles, settings and safety (ready for testing)

- Save people with the bookmark on their card. The Saved screen keeps them, and a key can still be sent to someone who was skipped.
- Block, report and end a match, from a person's details in the deck, the Saved screen and the chat. Chats close at once on both devices.
- A page for reading reports, only for accounts in `private.admins`. They can pause an account and lift the pause.
- A blue tick for people who confirm a college or work email. Codes reach other people only once an email service is connected (docs/SIGN-IN.md, step 3).
- Settings: the badge, blocked people, sign out on every device, and deleting the account with everything in it.
- Every night the database removes ended matches after 90 days and reports after a year.

Known limits: a paused person can delete their account and sign up again, and there is no way yet to answer a pause.

## Before the public launch

- Take out the sample people with `supabase/demo/remove.sql`.
- Ask existing members to agree again when the privacy page changes.
- Decide who reads reports, how fast, and where a paused person can ask for another look.
- An email service for sign-in codes and the college or work badge. Until then Supabase sends only to the owner's address, a few emails an hour, and with a link instead of a code.
- Google sign-in published, not in testing.
- The privacy page checked by a lawyer.

- Hero and profile pictures with clear rights.
- Bot protection on the waitlist form. Anyone can currently send made-up emails to it.
- A contact address and a full privacy page.
- Pre-render the landing page, so search engines get its text without running JavaScript.
- Measure the 3D on a real mid-range phone.
- Separate Supabase projects for development and production.

## Next: step 6, ready for real users

Not started. It begins when step 5 has been tested.
