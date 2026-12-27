import { isConfigured } from '../../analytics/analytics'
import { AnalyticsChoice } from '../../analytics/analytics-choice'
import { Contact } from '../../components/contact'
import { site } from '../../config/site'
import { LegalPage, type Part } from './legal-page'
import { PRIVACY_VERSION } from './version'

const parts: Part[] = [
  [
    'What we save',
    [
      'Your email address, so you can sign in. If you sign in with Google, we also receive your name and the address of your Google picture. We don’t use either on your profile.',
      'Your answers: name, date of birth, gender, study or work, habits, languages, budget, areas, move-in date and who you are comfortable living with.',
      'Your photo and the words you write about yourself. We remove the hidden location details from the photo before saving it.',
      'The version of this page you agreed to, and when.',
      'Your matches and the messages you write to them.',
      'Rooms you post, with their photos, the rooms you save, and what you write when you ask about one. We remove the hidden location details from the photos.',
      'If you put a pin on a room: a point rounded to about 300 metres, never the exact spot.',
      'The college, office or metro station you measure distances from, if you choose one.',
      'Your answers in the roommate quiz, if you take it.',
      'Whether you found a roommate, and if it was someone you matched with here.',
      'Who you save, block or report, and what you write in a report. If you matched with the person you report, also the last 50 messages of your chat.',
      'Your college or work email, if you confirm one for the badge.',
      'The days you open the app, but not the time or what you do. We use them to count how many people come back, and forget them after 180 days.',
      'Who you skip or send a key to, any note you write with a super key, and the filters you choose.',
      'If you joined the waitlist: your email and city. For a day we also keep a scrambled form of your network address, to stop made-up signups.',
    ],
  ],
  [
    'Why we save it',
    [
      'To show you people who could be a good roommate for you, and to show you to them.',
      `To make sure everyone on ${site.name} is 18 or older.`,
      `To count how ${site.name} is doing, such as how many people match. We look at totals.`,
      'We don’t sell your information, and we don’t use it for advertising.',
    ],
  ],
  [
    'Measuring how the app is used',
    [
      'We ask you first. Until you say yes, none of these tools is loaded and they receive nothing. If your browser tells every site not to share your data, we take that as a no.',
      'PostHog, with servers in the EU: steps you take, such as finishing your profile, swiping or sending a message, with the match score but never who it was or what you wrote. It knows your account by a random number.',
      'Google Analytics: which site brought you here, the pages you open, and whether you joined. Its advertising features are off.',
      'Microsoft Clarity: how people move and tap on the home page, the sign-in page and our two information pages, with what you type hidden. It never runs on pages behind the sign-in.',
      'These companies also receive your network address and the kind of device you use, and store a random number in your browser. Google and Microsoft may handle this outside India and the EU.',
      'None of them receives your name, email, gender, photo, answers or messages.',
      'You can change your mind at any time in Settings or at the end of this page, on each device. What was already sent stays with them for as long as they keep it.',
    ],
  ],
  [
    'What other people see',
    [
      'Only signed-in members who could be a fit: you are both open to living with each other’s gender, and you want to move at around the same time.',
      'They see your first name, age, gender, photo, words about you, study or work, habits, languages, budget, areas, move-in date and whether you have a flat.',
      'If you post a room, members who chose to live with people of your gender see it, with your first name, age and photo, and can open your profile. You choose in the post who may see it.',
      'If you put a pin on a room, they see a circle about 800 metres wide around it.',
      'If you took the roommate quiz, people who can see your profile know that you did. They see your answers once they have taken it too.',
      'Nobody sees the college, office or station you measure distances from.',
      'If you ask about a room, its owner sees your profile and your note. They can say yes, and then you match. We don’t tell you if they say no.',
      'They never see your last name, date of birth or email address. If you have the college or work badge, they see the part after the @.',
      'Nobody is told that you saved, blocked or reported them. A person you block may notice that you disappeared.',
      'Nobody is told that you skipped them. A key you send stays secret unless they send you one too. Only a super key, or asking about a room, shows the other person that it came from you, with your note.',
      'People you match with can still see your profile and photo later, see when you have the app open, and see if you found a roommate.',
      'Only you and the person you write to can read your messages in the app. They are not end-to-end encrypted, so whoever runs the database could technically open them.',
      `If someone reports you or you report someone, a person at ${site.name} reads the report and the messages and rooms saved with it.`,
    ],
  ],
  [
    'Where it is kept',
    [
      'With Supabase, the company that runs our database, on servers in Mumbai. Your photos are stored privately there too.',
      'Maps come from OpenFreeMap. When you open one, your browser asks them for the part you look at, so they receive your network address. We don’t tell them who you are.',
    ],
  ],
  [
    'Changing or removing it',
    [
      'You can change every answer and remove your photo from your profile page at any time.',
      'You can remove your quiz answers on the quiz page at any time.',
      'You can change, hide or delete a room you posted at any time. We hide it by ourselves after 45 days, unless you say that it is still true.',
      'You can delete your whole account in Settings. That also takes back your agreement to this page. Your profile, photos, rooms, matches, chats, saved people and waitlist entry go right away.',
      'When you end a match, the chat closes for both of you at once. We delete it after 90 days, in case one of you reports the other.',
      'Reports are deleted after a year. Until then they stay even if one of the accounts is deleted, so that nobody can hide what they did.',
    ],
  ],
]

export default function PrivacyPage() {
  return (
    <LegalPage title="How we use your information" version={PRIVACY_VERSION} parts={parts}>
      {isConfigured && <AnalyticsChoice />}
      <Contact before="To ask what we hold about you, have it corrected or deleted, or complain, write to" />
    </LegalPage>
  )
}
