import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { showDate } from '../../lib/dates'
import { PRIVACY_VERSION } from './version'

const parts: [string, string[]][] = [
  [
    'What we save',
    [
      'Your email address, so you can sign in. If you sign in with Google, we also receive your name and the address of your Google picture. We don’t use either on your profile.',
      'Your answers: name, date of birth, gender, study or work, habits, languages, budget, areas, move-in date and who you are comfortable living with.',
      'Your photo and the words you write about yourself. We remove the hidden location details from the photo before saving it.',
      'The version of this page you agreed to, and when.',
      'Your matches and the messages you write to them.',
      'Whether you found a roommate, and if it was someone you matched with here.',
      'Who you save, block or report, and what you write in a report. If you matched with the person you report, also the last 50 messages of your chat.',
      'Your college or work email, if you confirm one for the badge.',
      'Who you skip or send a key to, any note you write with a super key, and the filters you choose.',
      'If you joined the waitlist: your email and city.',
    ],
  ],
  [
    'Why we save it',
    [
      'To show you people who could be a good roommate for you, and to show you to them.',
      `To make sure everyone on ${site.name} is 18 or older.`,
      'We don’t sell your information, and we don’t use it for advertising.',
    ],
  ],
  [
    'What other people see',
    [
      'Only signed-in members who could be a fit: you are both open to living with each other’s gender, and you want to move at around the same time.',
      'They see your first name, age, gender, photo, words about you, study or work, habits, languages, budget, areas, move-in date and whether you have a flat.',
      'They never see your last name, date of birth or email address. If you have the college or work badge, they see the part after the @.',
      'Nobody is told that you saved, blocked or reported them. A person you block may notice that you disappeared.',
      'Nobody is told that you skipped them. A key you send stays secret unless they send you one too. Only a super key shows the other person that it came from you, with your note.',
      'People you match with can still see your profile and photo later, see when you have the app open, and see if you found a roommate.',
      'Only you and the person you write to can read your messages in the app. They are not end-to-end encrypted, so whoever runs the database could technically open them.',
      `If someone reports you or you report someone, a person at ${site.name} reads the report and the messages saved with it.`,
    ],
  ],
  [
    'Where it is kept',
    [
      'With Supabase, the company that runs our database, on servers in Mumbai. Your photo is stored privately there too.',
    ],
  ],
  [
    'Changing or removing it',
    [
      'You can change every answer and remove your photo from your profile page at any time.',
      'You can delete your whole account in Settings. Your profile, photo, matches, chats, saved people and waitlist entry go right away.',
      'When you end a match, the chat closes for both of you at once. We delete it after 90 days, in case one of you reports the other.',
      'Reports are deleted after a year. Until then they stay even if one of the accounts is deleted, so that nobody can hide what they did.',
    ],
  ],
]

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader />
      <main className="mx-auto max-w-[760px] px-5 pb-20">
        <h1 className="text-[clamp(32px,6vw,48px)]">How we use your information</h1>
        <p className="text-soft mt-2">Version of {showDate(PRIVACY_VERSION)}</p>
        {parts.map(([title, lines]) => (
          <section key={title} className="mt-9">
            <h2 className="mb-3 text-2xl">{title}</h2>
            <ul className="grid list-disc gap-2 pl-5 text-[17px]">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}
