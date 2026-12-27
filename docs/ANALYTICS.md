# Analytics

Two parts that don't depend on each other:

- **The founder dashboard**, at `/admin/analytics`, counts in our own database. It includes everyone, and works without any outside service.
- **PostHog, Google Analytics and Microsoft Clarity** see only people who said yes. Expect lower numbers there than on the dashboard.

## Set up the tools

Put the IDs in `.env.local` on your computer and in Vercel's Environment Variables. They are public. A tool without an ID is off, and while all are empty nobody is asked anything.

| Name | Where to find it |
| --- | --- |
| `VITE_POSTHOG_KEY` | PostHog, project settings, project API key (`phc_`) |
| `VITE_POSTHOG_HOST` | `https://eu.i.posthog.com` for the EU region, `https://us.i.posthog.com` for the US. The privacy page says EU. |
| `VITE_GA_ID` | Google Analytics, the web stream's Measurement ID (`G-`) |
| `VITE_CLARITY_ID` | Clarity, the project ID |

With the IDs on your computer, your own testing is counted too. Leave them out there once real people use the site.

Then change these in the tools. The code can't do it:

- **PostHog**, project settings: turn on discarding client IP data.
- **Google Analytics**, the web stream, Enhanced measurement: turn it off. The app reports pages itself, without the ids in addresses. Google's own page reports could include them.
- **Clarity**, Settings, Masking: choose Strict.

## What people are asked

A small question on the home and sign-in pages, with "Allow" and "No thanks" of the same size. Before a yes, nothing outside our own server is loaded. What happened on the page until then is kept in memory, and sent only after a yes. A browser with Global Privacy Control counts as a no. The answer is kept on the device and can be changed in Settings and on the privacy page. Changing it to no also removes what the tools stored.

## What each tool gets

| Tool | Gets | Never gets |
| --- | --- | --- |
| PostHog | The events below, with the account's random id | Addresses, page titles, recordings, automatic clicks |
| Google Analytics | Pages without ids, the campaign words of a link (`utm_`), and the acquisition and onboarding start and finish events | The account's id, anything about swipes, matches or chats |
| Clarity | Recordings of the home, sign-in, terms and privacy pages | Every page behind the sign-in. Going there loads the page again without Clarity. |

No tool gets names, emails, gender, photos, answers or messages. `src/analytics/events.ts` holds the list of details that may pass to PostHog, and drops everything else.

## Events

| Event | When | Details |
| --- | --- | --- |
| `landing_page_viewed` | The home page opened | |
| `cta_clicked` | A main button on the home page | `cta` |
| `waitlist_joined` | Someone joined the waitlist | |
| `google_login_started`, `_success`, `_failed` | Google sign-in | |
| `email_login_started`, `_success` | Sign-in by email | |
| `onboarding_started` | The first setup step, for new people | |
| `profile_created` | The first step was saved | |
| `onboarding_step_completed` | A step was saved, once each | `step`, `number` |
| `onboarding_completed` | The profile is finished | |
| `profile_updated` | A later change | `section` |
| `profile_picture_uploaded` | A photo was saved | |
| `discover_screen_opened` | Discover opened | |
| `compatibility_calculated` | A new set of people arrived with scores | `people`, `best_score` |
| `profile_card_viewed` | A person came to the front, once each until the app is opened again | `score`, `sample` |
| `swipe_left`, `swipe_right`, `super_like` | A decision was saved | `score`, `sample` |
| `match_created` | A swipe made a match. Sent by the second person only, so each match counts once. | `score`, `sample` |
| `match_viewed` | The match screen showed | `sample` |
| `match_opened` | A new match was opened for the first time | `sample` |
| `chat_opened` | A chat was opened | `sample` |
| `conversation_started` | The first message in a chat | `sample` |
| `message_sent` | A message reached the server | `sample` |
| `profile_saved`, `profile_unsaved` | The Saved list changed | |
| `rooms_opened` | The room feed opened | |
| `room_opened`, `room_posted` | A room page opened, or a new listing went live | `kind` |
| `room_saved`, `room_unsaved` | The saved rooms changed | |
| `room_request_sent` | Someone asked about a room | `kind` |
| `rooms_map_opened` | The rooms were shown on the map | |
| `place_chosen` | Someone chose the place that distances start from. Never which one | `kind` |
| `quiz_started`, `quiz_completed` | The roommate quiz. Never the answers | |
| `room_request_answered` | The owner said yes or no | `accepted` |

`sample` is true for the made-up people that only testers see. Filter them out in PostHog with `sample` is not `true`.

## Funnels to make in PostHog

Product analytics, New insight, Funnel:

1. `landing_page_viewed`, then `google_login_success` or `email_login_success`, then `onboarding_completed`
2. `profile_created`, `discover_screen_opened`, `swipe_right`, `match_created`
3. `match_created`, `chat_opened`, `message_sent`. Only the second person of a match sends `match_created`, so this follows that person.
4. `onboarding_started`, then any swipe, `match_viewed`, `conversation_started`

## What the dashboard's numbers mean

"The period" is the last 7, 30 or 90 days including today, by the clock in India.

| Number | Counted as |
| --- | --- |
| From joining to chatting | Of people who joined in the period, how many reached each step so far |
| Finished profiles | Finished their profile, of those who joined in the period |
| Swipe activation | Swiped at least once, of those who finished their profile in the period |
| Match rate | Got a match in the period, of those who sent a key in the period |
| Chat rate | Have at least one message, of the matches made in the period |
| Back after 1, 7, 30 days | Opened the app on exactly that day after joining. Only people for whom that day is over. Visits count from the first profile step, where people confirm their age. |
| Messages in a chat | Average over the period's matches that have a message |
| Time to first match, first chat | Median time after finishing the profile, for firsts in the period |

Asking about a room counts as sending a key, and so does the owner's yes.

Alerts always look at the last 30 days. By default they warn when fewer than 50% finish their profile, 10% match or 20% chat, from 20 people or matches.

Deleted accounts disappear from every number. Ended matches disappear 90 days after they end. Whether people came back is known from 27 December 2026; before that, only from their swipes and messages.
