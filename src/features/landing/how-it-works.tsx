import { motion } from 'framer-motion'
import { Fragment } from 'react'
import { Icon, type IconName } from '../../components/icon'
import { bouncy, rise } from '../../lib/motion'

const steps: { icon: IconName; title: string; text: string }[] = [
  { icon: 'user', title: 'Create Profile', text: 'Tell us about yourself, lifestyle and preferences.' },
  { icon: 'swap', title: 'Discover Roommates', text: 'Swipe through compatible people near you.' },
  {
    icon: 'chat',
    title: 'Match & Chat',
    text: 'It’s a match! Chat, get to know each other, and plan to share a home.',
  },
]

export function HowItWorks() {
  return (
    <section
      id="how"
      className="how relative z-[3] scroll-mt-6 rounded-[30px] bg-[rgba(255,248,245,.94)] text-center shadow-[0_14px_40px_-26px_rgba(170,80,30,.5)]"
    >
      <motion.h2 {...rise()} className="mb-[18px] text-[clamp(26px,2.9cqw,38px)]">
        How It Works
      </motion.h2>
      <ol>
        {steps.map(({ icon, title, text }, i) => (
          <Fragment key={title}>
            {i > 0 && (
              <li className="arrow" aria-hidden="true">
                <Icon name="right" className="mx-auto size-7 stroke-[1.7] md:size-[42px]" />
              </li>
            )}
            <motion.li {...rise(0.1 + i * 0.15, 34)}>
              <motion.span
                className="bg-blush text-brand mx-auto mb-3.5 grid size-[78px] place-items-center rounded-full"
                initial={{ scale: 0.3, rotate: -30 }}
                whileInView={{ scale: 1, rotate: 0 }}
                viewport={{ once: true }}
                transition={{ ...bouncy, delay: 0.2 + i * 0.18 }}
              >
                <Icon name={icon} className="size-11" />
              </motion.span>
              <h3 className="mb-1.5 text-[19px]">
                {i + 1}. {title}
              </h3>
              <p className="mx-auto max-w-[17em] text-[#33303a]">{text}</p>
            </motion.li>
          </Fragment>
        ))}
      </ol>
    </section>
  )
}
