import { Icon } from '../../components/icon'
import { site } from '../../config/site'

const questions = [
  [
    `What is ${site.name}?`,
    'A place to find a roommate who fits your budget, area and habits. You make a profile, see people who suit you, and chat once you both say yes.',
  ],
  [
    'When does it open?',
    `We are building it now and will open in ${site.launchCity} first. Join the waitlist and we will email you when it does.`,
  ],
  [
    `I don’t live in ${site.launchCity}. Should I still join?`,
    'Yes. Pick your city when you join. The cities with the most people waiting help us decide where to go next.',
  ],
  [
    'Will I find rooms and flats here?',
    'Not at first. We start with people, because the right roommate matters more than the right room.',
  ],
  [
    'What do you do with my email?',
    'We save your email and city, and use them only to tell you about the opening in your city. We don’t sell or share them. To be removed, reply to any email we send you.',
  ],
] as const

export function Faq() {
  return (
    <section id="faq" className="bg-cream scroll-mt-6 rounded-[34px] px-5 py-12 md:px-[11%] md:py-16">
      <h2 className="mb-6 text-[clamp(28px,3.4vw,42px)]">Questions people ask</h2>
      {questions.map(([question, answer]) => (
        <details key={question} className="group border-t border-[#f3dccf]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
            {question}
            <Icon
              name="plus"
              className="text-brand-deep size-6 transition-transform duration-300 group-open:rotate-45"
            />
          </summary>
          <p className="text-soft max-w-[42em] pb-6">{answer}</p>
        </details>
      ))}
    </section>
  )
}
