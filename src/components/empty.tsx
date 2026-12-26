import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Icon } from './icon'

/** A friendly message where a screen has nothing to show. */
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="m-auto grid max-w-[26em] justify-items-center gap-5 py-10 text-center"
    >
      <span className="text-brand grid size-24 place-items-center rounded-full bg-white shadow-[0_18px_36px_-18px_rgba(150,70,30,.5)]">
        <Icon name="key" className="size-12 rotate-[24deg]" />
      </span>
      <h2 className="text-3xl">{title}</h2>
      <p>{text}</p>
      {children}
    </motion.div>
  )
}
