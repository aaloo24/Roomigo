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

## Step 4: matches and chat (ready for testing)

- Two keys make a match, with the 3D match moment. People who had already sent each other a key are matched too.
- Matches screen, and live chat with emoji, times, unread counts, earlier messages and "Online".
- Messages written without internet are kept while the app is open and sent when it is back, once each and in order.
- "I found my roommate" on the profile and in every chat. It hides the person from discovery until they look again.
- Sample people answer messages, so one tester can try the chat. See `supabase/demo/`.

Left for later steps on purpose: block, report and ending a match (step 5), and an email about unread messages (needs an email service).

## Before the public launch

- Take out the sample people with `supabase/demo/remove.sql`.
- Ask existing members to agree again when the privacy page changes.
- Block and report working, because messages and super key notes reach strangers.
- An email service for sign-in codes. Until then Supabase sends only to the owner's address, a few emails an hour, and with a link instead of a code.
- Google sign-in published, not in testing.
- The privacy page checked by a lawyer.

- Hero and profile pictures with clear rights.
- Bot protection on the waitlist form. Anyone can currently send made-up emails to it.
- A contact address and a full privacy page.
- Pre-render the landing page, so search engines get its text without running JavaScript.
- Measure the 3D on a real mid-range phone.
- Separate Supabase projects for development and production.

## Next: step 5, save, safety and settings

Not started. It begins when step 4 has been tested.
