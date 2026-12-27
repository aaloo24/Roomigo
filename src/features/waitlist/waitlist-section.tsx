import { motion } from 'framer-motion'
import { site } from '../../config/site'
import { rise } from '../../lib/motion'
import { WaitlistForm } from './waitlist-form'

export function WaitlistSection() {
  return (
    <section
      id="waitlist"
      className="night mt-6 grid scroll-mt-4 items-center gap-10 rounded-[34px] px-5 py-14 md:px-[6%] md:py-20 lg:grid-cols-2"
    >
      <motion.div {...rise()}>
        <h2 className="text-[clamp(32px,4.4vw,56px)]">Get your key first.</h2>
        <p className="mt-4 max-w-[27em] text-lg text-[#f3e4dc]">
          {site.name} opens in {site.launchCity} first. Join the waitlist and we’ll email you the day your city opens.
        </p>
      </motion.div>
      <WaitlistForm />
    </section>
  )
}
