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

## Step 5: saved profiles, settings and safety (done)

- Save people with the bookmark on their card. The Saved screen keeps them, and a key can still be sent to someone who was skipped.
- Block, report and end a match, from a person's details in the deck, the Saved screen and the chat. Chats close at once on both devices.
- A page for reading reports, only for accounts in `private.admins`. They can pause an account and lift the pause.
- A blue tick for people who confirm a college or work email. Codes reach other people only once an email service is connected (docs/SIGN-IN.md, step 3).
- Settings: the badge, blocked people, sign out on every device, and deleting the account with everything in it.
- Every night the database removes ended matches after 90 days and reports after a year.

Known limit: a paused person can delete their account and sign up again.

## Step 6: ready for real users (done)

- The waitlist refuses more than 30 new emails an hour from one network and 1,000 in all.
- Terms of use, and members are asked to agree again when the terms or the privacy page change.
- A contact address on the site and for paused people, once `VITE_CONTACT_EMAIL` is set.
- A screen with a way on when something breaks, and a tab that is still open during a new release loads itself again.
- The landing page is in the HTML, so search engines can read it. Page titles, app icon, link preview, and it can be added to a home screen.
- Settings for Vercel, with security headers. The browser tests run on the finished build with those headers.
- The deck is almost three times faster with 10,000 members, measured on a local copy.
- An automatic accessibility check of 14 screens at two sizes, with its few findings fixed.

## Stage 1.5: analytics (done)

- A founder dashboard at `/admin/analytics`, open only to accounts in `private.admins`: users, profiles, swipes, matches, messages, who comes back, and how far new people get. By period, and for students, professionals and each city.
- Alerts when too few people finish their profile, match or chat. The limits and the smallest group can be changed on the page.
- PostHog, Google Analytics and Microsoft Clarity, each switched on by its ID. Nothing is loaded before someone says yes, and they can change their mind in Settings or on the privacy page.
- The database remembers on which days someone opened the app, for 180 days.

Not done on purpose: alerts by email (needs the email service), and feature flags. Flags in PostHog would be missing for everyone who says no to analytics, so they should live in our own database, together with the first feature that needs one.

## Stage 2, step 1: rooms (ready for testing)

- Post a room, say you need one, or find people to rent with. Up to three each, with six photos, amenities, rent, deposit and date. Hidden details such as the location are removed from photos.
- Discover has People and Rooms side by side. Rooms can be filtered and sorted, and show how well you fit the person.
- A room page with a photo gallery, and saved rooms on the Saved screen.
- "I'm interested" sends the owner a request with an optional note. A yes makes a match and opens the chat. Nobody is told about a no.
- A listing hides itself after 45 days unless its owner says it is still current. Block, report, pause and account deletion cover rooms too.
- Sample rooms for testers. See `supabase/demo/rooms.sql`.

## Stage 2, step 2: map and compatibility (ready for testing)

- Rooms on a map, with rents as labels, beside the list. A room page shows the nearest metro stations, colleges, offices and areas.
- Choose a college, office or metro station once, and every room shows how far it is and can be sorted by distance.
- Owners can add a pin to their room. It is rounded to about 300 metres and shown as a circle, never as an exact address.
- A roommate quiz of nine questions. It changes a score only when both people have taken it.
- The compatibility view has seven parts, what fits, what is worth talking about, and both people's quiz answers side by side.
- Sample answers and pins for testers. See `supabase/demo/map-and-quiz.sql`.

Known limits: distances are in a straight line, not travel time. Places cover Delhi NCR only, and the list is not complete.

Stage 2 continues in two more steps: chat and notifications, then trust.

## Before the public launch

Everything left is in [docs/LAUNCH.md](docs/LAUNCH.md). Most of it needs an account, a decision or a person, not code. Not done by code yet: an email about unread messages, which needs the email service first.

## Next

Stage 2, step 3 (chat and notifications) starts when the owner has tested step 2 and asks for it.
