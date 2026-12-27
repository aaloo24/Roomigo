import { Contact } from '../../components/contact'
import { site } from '../../config/site'
import { LegalPage, type Part } from './legal-page'
import { TERMS_VERSION } from './version'

const parts: Part[] = [
  [
    `What ${site.name} is`,
    [
      `${site.name} helps people find a room and someone to share a home with. We introduce people. We don’t rent out homes, and we are not part of any agreement you make with another member or a landlord.`,
      'Using it is free.',
    ],
  ],
  [
    'Who can join',
    [
      'You must be 18 or older.',
      'One account for each person, about yourself, with true answers and a photo of you.',
      'It is for finding a roommate or a room to share. It is not for dating, selling or advertising.',
      'Only post a room that is real, that you may share, and at its true rent. Use your own photos of that room.',
    ],
  ],
  [
    'How to treat people',
    [
      'Don’t harass, threaten, insult or trick anyone, and don’t send sexual messages.',
      'Don’t treat people badly because of their religion, caste, gender, sexuality, disability or where they are from.',
      'Don’t ask members for money, passwords or codes.',
      'Don’t share someone else’s photo, messages or details without their permission.',
      'Don’t collect profiles, use bots or try to get around the limits in the app.',
    ],
  ],
  [
    'Stay safe',
    [
      'We don’t check who people are or look into their past. The badge only shows that someone could read email at a college or work address.',
      'We don’t check rooms, rents or papers.',
      'The match score compares your answers. It is not a promise that you will get along.',
      'Meet in a public place first, and tell a friend. See the home and the papers before you pay anything.',
      'If something feels wrong, block and report the person. If you are in danger, call 112.',
    ],
  ],
  [
    'If someone breaks these rules',
    [
      'You can report anyone from their profile or your chat. A person reads each report.',
      'We can pause an account that breaks these rules. A report alone never does that.',
    ],
  ],
  [
    'Your words and photos',
    [
      'They stay yours. You let us store them and show them to other members, as the page about your information describes, until you delete them.',
      'You can delete your account in Settings at any time.',
    ],
  ],
  [
    'What we can’t promise',
    [
      'You may not find a roommate here, and the app may sometimes be down or have mistakes.',
      'You decide who you meet and live with. As far as the law allows, we are not responsible for what members do.',
      'If we change these terms in a way that matters, we ask you to agree again.',
      'The law of India applies.',
    ],
  ],
]

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" version={TERMS_VERSION} parts={parts}>
      <Contact before="Questions, complaints, or a paused account you think is a mistake? Write to" />
    </LegalPage>
  )
}
