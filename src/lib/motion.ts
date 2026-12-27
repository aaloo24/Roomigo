import type { Transition } from 'framer-motion'

export const soft: Transition = { type: 'spring', stiffness: 56, damping: 13 }
export const bouncy: Transition = { type: 'spring', stiffness: 100, damping: 11.5 }

export const rise = (delay = 0, y = 26) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { ...soft, delay },
})
