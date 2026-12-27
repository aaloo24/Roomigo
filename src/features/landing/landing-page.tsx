import { useEffect } from 'react'
import { Link } from 'react-router'
import { trackOnce } from '../../analytics/analytics'
import { Contact } from '../../components/contact'
import { Logo } from '../../components/logo'
import { site } from '../../config/site'
import { WaitlistSection } from '../waitlist/waitlist-section'
import { Faq } from './faq'
import { Features } from './features'
import { Hero, Nav } from './hero'
import { HowItWorks } from './how-it-works'

export function LandingPage() {
  useEffect(() => trackOnce('visit', 'landing_page_viewed'), [])
  return (
    <div id="top" className="mx-auto max-w-[1388px] p-[clamp(10px,2.2vw,34px)]">
      <main>
        <div className="land relative overflow-hidden rounded-[34px]">
          <Nav />
          <Hero />
          <HowItWorks />
        </div>
        <Features />
        <Faq />
        <WaitlistSection />
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 px-5 pt-10 pb-6 md:px-[6%]">
        <Logo />
        <p className="text-soft text-[15px]">
          {site.tagline}. Opening first in {site.launchCity}.{' '}
          <Link to="/privacy" className="underline">
            How we use your information
          </Link>
          {' · '}
          <Link to="/terms" className="underline">
            Terms of use
          </Link>
          <Contact before=" · Write to" after="" />
        </p>
      </footer>
    </div>
  )
}
