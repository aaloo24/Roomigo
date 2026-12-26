import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { bouncy } from '../../lib/motion'
import { workLine } from '../discover/explain'
import { PersonPhoto } from '../profile/person-photo'
import { VerifiedMark } from '../profile/verified'
import type { Match } from './api'
import { useMatches } from './queries'

function MatchCard({ match, index }: { match: Match; index: number }) {
  return (
    <motion.li
      initial={{ y: 40, scale: 0.9, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ ...bouncy, delay: Math.min(index, 8) * 0.05 }}
    >
      <Link
        to={`/chat/${match.id}`}
        className="btn block h-full rounded-[26px] bg-white p-2 pb-4 shadow-[0_18px_34px_-22px_rgba(120,60,30,.45)]"
      >
        <span className="relative block aspect-[.95] overflow-hidden rounded-[19px_19px_4px_4px] text-7xl font-extrabold">
          <PersonPhoto person={match} />
          {match.is_demo && (
            <span className="bg-night absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-1 text-[13px] leading-tight font-bold text-white">
              Sample
            </span>
          )}
          {match.is_new && (
            <span className="bg-brand-deep absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[13px] leading-tight font-bold text-white">
              New
            </span>
          )}
          <span className="bg-good text-good-ink absolute top-2.5 right-2.5 rounded-full px-2.5 py-1 text-[13px] leading-tight font-bold">
            {match.score}%
          </span>
        </span>
        <span className="grid gap-0.5 px-2 pt-3">
          <b className="text-lg leading-tight font-extrabold break-words">
            {match.first_name}, {match.age} <VerifiedMark kind={match.verified_kind} />
          </b>
          <span className="text-soft text-[14.5px] leading-snug break-words">
            {match.has_found ? 'Found a roommate' : workLine(match)}
          </span>
        </span>
      </Link>
    </motion.li>
  )
}

export default function MatchesPage() {
  const matches = useMatches()
  if (!matches.data) return matches.isError ? <LoadFailed onRetry={() => void matches.refetch()} /> : <Loading />

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-28 sm:px-5 md:pb-12">
        <h1 className="text-[clamp(30px,5vw,44px)]">Matches</h1>
        {matches.data.length ? (
          <>
            <p className="text-soft mt-1 mb-6">You both sent a key. Say hello.</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {matches.data.map((match, index) => (
                <MatchCard key={match.match_id} match={match} index={index} />
              ))}
            </ul>
          </>
        ) : (
          <Empty
            title="No matches yet"
            text="When you and someone else send each other a key, you meet here and can chat."
          >
            <Link to="/discover" className={buttonStyles()}>
              Discover roommates
            </Link>
          </Empty>
        )}
      </main>
      <TabBar />
    </div>
  )
}
