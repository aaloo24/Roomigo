import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Icon } from './icon'

type Props = { title: string; text: string; heading?: 'h1' | 'h2'; children?: ReactNode }

/** A friendly message where a screen has nothing to show. Use an h1 when it is the whole screen. */
export function Empty({ title, text, heading: Heading = 'h2', children }: Props) {
  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="m-auto grid max-w-[26em] justify-items-center gap-5 py-10 text-center"
    >
      <span className="text-brand grid size-24 place-items-center rounded-full bg-white shadow-[0_18px_36px_-18px_rgba(150,70,30,.5)]">
        <Icon name="key" className="size-12 rotate-[24deg]" />
      </span>
      <Heading className="text-3xl">{title}</Heading>
      <p>{text}</p>
      {children}
    </motion.div>
  )
}
