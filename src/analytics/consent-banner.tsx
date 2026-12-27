import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router'
import { site } from '../config/site'
import { allow, isConfigured, refuse } from './analytics'
import { useConsent } from './consent'

const askedOn = ['/', '/signin']

/** Asks once whether we may measure. Both answers are equally easy, and nothing is measured before one is given. */
export function ConsentBanner() {
  const { answer, isReady } = useConsent()
  const { pathname } = useLocation()
  if (!isConfigured || !isReady || answer !== 'unasked' || !askedOn.includes(pathname)) return null
  const button = 'btn min-h-12 flex-1 cursor-pointer rounded-2xl border-[1.5px] border-ink bg-white px-4 font-bold'
  return (
    <motion.section
      aria-label="Analytics"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 grid gap-3 rounded-[26px] bg-white p-4 text-[15px] shadow-[0_24px_60px_-18px_rgba(90,40,15,.55)] sm:right-auto sm:left-5 sm:w-[380px] sm:p-5"
    >
      <p>
        May we measure how {site.name} is used, to make it better? We never share your name, photo or messages.{' '}
        <Link to="/privacy" className="font-bold underline">
          What we measure
        </Link>
      </p>
      <div className="flex gap-2.5">
        <button type="button" onClick={refuse} className={button}>
          No thanks
        </button>
        <button type="button" onClick={allow} className={button}>
          Allow
        </button>
      </div>
    </motion.section>
  )
}
