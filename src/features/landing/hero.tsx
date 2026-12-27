import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { track } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import { Logo } from '../../components/logo'
import { site } from '../../config/site'
import { rise, soft } from '../../lib/motion'
import { HeroArt } from './hero-art'

const links = [
  ['Home', '#top'],
  ['How It Works', '#how'],
  ['Features', '#features'],
  ['FAQ', '#faq'],
] as const

export function Nav() {
  return (
    <header className="land-nav relative z-[3] flex items-center justify-between gap-4">
      <Logo />
      <nav aria-label="Main">
        {links.map(([label, href]) => (
          <a
            key={href}
            href={href}
            className="hover:text-brand-deep rounded-xl px-3.5 py-2.5 text-[17px] font-semibold"
          >
            {label}
          </a>
        ))}
      </nav>
      <Link
        to="/signin"
        onClick={() => track('cta_clicked', { cta: 'nav_get_started' })}
        className={buttonStyles({ size: 'nav' })}
      >
        Get Started <Icon name="right" />
      </Link>
    </header>
  )
}

export function Hero() {
  return (
    <section className="hero relative">
      <div className="copy">
        <h1>
          {['Find Your', 'Perfect Roommate.'].map((line, i) => (
            <span key={line}>
              <motion.span
                className={`inline-block origin-bottom-left ${i ? 'text-brand' : ''}`}
                initial={{ y: '110%', rotate: 3 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...soft, delay: 0.08 + i * 0.11 }}
              >
                {line}
              </motion.span>{' '}
            </span>
          ))}
        </h1>
        <motion.p {...rise(0.3)}>{site.description}</motion.p>
        <motion.div {...rise(0.39)} className="flex w-full flex-wrap gap-3 md:gap-5">
          <Link
            to="/signin"
            onClick={() => track('cta_clicked', { cta: 'hero_get_started' })}
            className={buttonStyles({ size: 'hero' })}
          >
            Get Started <Icon name="right" />
          </Link>
          <a
            href="#explore"
            onClick={() => track('cta_clicked', { cta: 'hero_explore' })}
            className={buttonStyles({ size: 'hero', tone: 'plain' })}
          >
            Explore Matches
          </a>
        </motion.div>
        <motion.p {...rise(0.48)} className="flex items-center gap-2.5 !text-base font-semibold">
          <Icon name="pin" className="text-brand size-6" />
          Opening first in {site.launchCity}
        </motion.p>
      </div>
      <HeroArt />
    </section>
  )
}
