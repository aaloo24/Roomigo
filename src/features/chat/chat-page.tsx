import { Link, Navigate, useLocation, useParams } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import type { Match } from '../matches/api'
import { useMatches } from '../matches/queries'
import { Avatar } from '../profile/person-photo'
import { useAreas, useMyProfile } from '../profile/queries'
import { Conversation } from './conversation'
import { showWhen } from './times'

/** All chats, and the open one: side by side on a large screen, one at a time on a phone. */
export default function ChatPage() {
  const { personId } = useParams()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const matches = useMatches()
  const profile = useMyProfile()
  const areas = useAreas()

  if (!matches.data || !profile.data) {
    const failed = [matches, profile].filter((query) => query.isError)
    return failed.length ? <LoadFailed onRetry={() => failed.forEach((query) => void query.refetch())} /> : <Loading />
  }
  const { profile: me, preferences, lifestyle } = profile.data
  if (!me?.completed_at || !preferences || !lifestyle) return <Navigate to="/welcome" replace />

  const open = matches.data.find((match) => match.id === personId)
  // Just matched: the list may be a moment behind.
  if (personId && !open && matches.isFetching) return <Loading />

  return (
    <div className="flex h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <div className={personId ? 'hidden lg:block' : undefined}>
        <AppHeader />
      </div>
      {notice && (
        <p role="status" className="mx-auto mb-3 px-5 text-center font-semibold">
          {notice}
        </p>
      )}
      <main
        className={`mx-auto flex min-h-0 w-full max-w-[1120px] flex-1 gap-5 lg:px-5 lg:pb-6 ${personId ? '' : 'pb-[76px] md:pb-0'}`}
      >
        {matches.data.length > 0 && (
          <ChatList
            matches={matches.data}
            openId={personId}
            className={personId ? 'hidden lg:block lg:w-[360px]' : 'w-full lg:w-[360px]'}
          />
        )}
        {open ? (
          <div className="flex min-w-0 flex-1 lg:overflow-hidden lg:rounded-[30px] lg:bg-white/60 lg:shadow-[0_18px_40px_-26px_rgba(120,60,30,.5)]">
            <Conversation
              key={open.match_id}
              match={open}
              mine={{ occupation: me.occupation, preferences, lifestyle }}
              areas={areas.data ?? []}
            />
          </div>
        ) : personId ? (
          <Empty
            title="This chat isn’t here"
            text="You can chat with people while you’re matched. This match may have ended."
          >
            <Link to="/chat" replace className={buttonStyles()}>
              See your chats
            </Link>
          </Empty>
        ) : matches.data.length ? (
          <div className="hidden flex-1 place-content-center justify-items-center gap-4 rounded-[30px] bg-white/60 lg:grid">
            <Icon name="chat" className="text-brand size-14" />
            <p className="font-semibold">Choose a chat to read it here.</p>
          </div>
        ) : (
          <Empty title="No chats yet" text="When you and someone else send each other a key, you can chat here.">
            <Link to="/discover" className={buttonStyles()}>
              Discover roommates
            </Link>
          </Empty>
        )}
      </main>
      {!personId && <TabBar />}
    </div>
  )
}

function ChatList({ matches, openId, className }: { matches: Match[]; openId?: string; className: string }) {
  const quiet = matches.filter((match) => !match.last_at)
  const chats = matches.filter((match) => match.last_at)
  const Title = openId ? 'h2' : 'h1'
  return (
    <nav aria-label="Chats" className={`flex-none overflow-y-auto px-4 pb-4 sm:px-5 lg:px-0 ${className}`}>
      <Title className="mb-4 text-3xl">Chat</Title>
      {quiet.length > 0 && (
        <>
          <h2 className="mb-2.5 text-base">Say hello</h2>
          <ul className="-mx-1 mb-5 flex gap-3 overflow-x-auto px-1 pt-1 pb-2">
            {quiet.map((match) => (
              <li key={match.match_id}>
                <Link
                  to={`/chat/${match.id}`}
                  aria-current={match.id === openId ? 'page' : undefined}
                  className="aria-[current=page]:text-brand-deep grid w-[72px] justify-items-center gap-1.5 rounded-2xl text-center text-sm font-bold"
                >
                  <span className={`rounded-full p-[3px] ${match.is_new ? 'bg-brand' : 'bg-[#f3ddd0]'}`}>
                    <Avatar person={match} className="size-14 border-2 border-white text-2xl" />
                  </span>
                  <span className="w-full truncate">{match.first_name}</span>
                  {match.is_new && <span className="sr-only">, new match</span>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {chats.length > 0 && (
        <ul className="grid gap-1.5">
          {chats.map((match) => {
            const unread = match.id === openId ? 0 : match.unread
            return (
              <li key={match.match_id}>
                <Link
                  to={`/chat/${match.id}`}
                  aria-current={match.id === openId ? 'page' : undefined}
                  className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-3xl p-2.5 hover:bg-white/70 aria-[current=page]:bg-white"
                >
                  <Avatar person={match} />
                  <span className="grid">
                    <b className="truncate text-[17px]">{match.first_name}</b>
                    <span className={`truncate text-[15px] ${unread ? 'font-bold' : 'text-soft'}`}>
                      {match.last_is_mine && 'You: '}
                      {match.last_body}
                    </span>
                  </span>
                  <span className="text-soft grid justify-items-end gap-1 self-start pt-1 text-[13px] font-semibold">
                    {showWhen(match.last_at!)}
                    {unread > 0 && (
                      <span className="bg-brand-deep grid h-[22px] min-w-[22px] place-items-center rounded-full px-1.5 text-[12.5px] font-bold text-white">
                        {unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </nav>
  )
}
