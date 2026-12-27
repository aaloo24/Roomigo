import { motion } from 'framer-motion'
import { Icon, type IconName } from '../../components/icon'
import { rise } from '../../lib/motion'
import { SampleDeck } from './sample-deck'

const features: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'user',
    title: 'People before property',
    text: 'Choose who you live with first. The flat is easier to agree on after that.',
  },
  {
    icon: 'bars',
    title: 'See why you match',
    text: 'Every score is split into budget, area, food and daily habits, so you can judge it yourself.',
  },
  {
    icon: 'key',
    title: 'Chat needs two keys',
    text: 'Nobody can message you out of nowhere. Chat opens only when you both send a key.',
  },
]

export function Features() {
  return (
    <section id="features" className="grid items-center gap-12 px-5 py-16 md:px-[6%] md:py-24 lg:grid-cols-2">
      <div>
        <motion.h2 {...rise()} className="mb-8 text-[clamp(30px,4vw,48px)]">
          Know the person before you share the flat.
        </motion.h2>
        <ul className="grid gap-7">
          {features.map(({ icon, title, text }, i) => (
            <motion.li key={title} {...rise(i * 0.09)} className="flex gap-5">
              <span className="text-brand bg-cream grid size-14 flex-none place-items-center rounded-full">
                <Icon name={icon} className="size-7" />
              </span>
              <div>
                <h3 className="mb-1 text-xl">{title}</h3>
                <p className="text-soft max-w-[30em]">{text}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
      <motion.div {...rise(0.1, 40)} viewport={{ once: true, amount: 0.15 }} id="explore" className="scroll-mt-8">
        <SampleDeck />
      </motion.div>
    </section>
  )
}
