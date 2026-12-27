import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Failed } from '../../components/failed'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { Sheet } from '../../components/sheet'
import { workLine } from '../discover/explain'
import { loadMatchScene } from '../matches/load-match-scene'
import { MatchMoment } from '../matches/match-moment'
import type { Area } from '../profile/api'
import { Avatar } from '../profile/person-photo'
import { VerifiedMark } from '../profile/verified'
import { SafetyActions } from '../safety/safety-actions'
import type { Room, RoomRequest } from './api'
import { kinds, MAX_ROOMS } from './options'
import { useAnswerRequest, useChangeRoom, useMyRooms, useRoomRequests } from './queries'
import { Rent } from './room-card'
import { RoomPerson } from './room-page'
import { RoomCover } from './room-photo'
import type { Me } from './use-me'
import { WithMe } from './with-me'
import { areaNames } from './words'

export default function MyRoomsPage() {
  return <WithMe>{(me) => <MyRooms {...me} />}</WithMe>
}

const link = 'min-h-11 cursor-pointer rounded-xl px-3 font-bold underline'

function MyRooms({ me, mine, areas }: Me) {
  const rooms = useMyRooms()
  const requests = useRoomRequests()
  const { state } = useLocation() as { state: { notice?: string } | null }
  const [message, setMessage] = useState(state?.notice ?? '')
  const [matched, setMatched] = useState<RoomRequest>()
  const [reading, setReading] = useState<RoomRequest>()

  if (!rooms.data || !requests.data) {
    const failed = [rooms, requests].filter((query) => query.isError)
    return failed.length ? <LoadFailed onRetry={() => failed.forEach((query) => void query.refetch())} /> : <Loading />
  }
  const canPost = rooms.data.length < MAX_ROOMS

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-[860px] flex-1 flex-col px-4 pb-28 sm:px-5 md:pb-12">
        <Link to="/rooms" className="mb-2 flex min-h-11 w-fit items-center gap-2 font-bold">
          <Icon name="left" />
          All rooms
        </Link>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[clamp(30px,5vw,44px)]">My rooms</h1>
          {canPost && rooms.data.length > 0 && (
            <Link to="/rooms/new" className={buttonStyles({ className: 'min-h-12 rounded-2xl px-4 pr-5' })}>
              <Icon name="plus" />
              Post
            </Link>
          )}
        </div>
        <p role="status" className="mb-4 font-semibold empty:hidden">
          {message}
        </p>
        {requests.data.length > 0 && (
          <section aria-labelledby="requests" className="mb-9">
            <h2 id="requests" className="mb-3 text-2xl">
              Interested in you
            </h2>
            <ul className="grid grid-cols-1 gap-4">
              {requests.data.map((request) => (
                <RequestCard
                  key={`${request.room_id} ${request.id}`}
                  request={request}
                  onOpen={() => setReading(request)}
                  onAnswer={(answer) => {
                    if (answer === 'matched') setMatched(request)
                    setMessage(
                      {
                        matched: '',
                        declined: `${request.first_name} isn’t told that you said no.`,
                        unavailable: `${request.first_name} isn’t available any more.`,
                      }[answer],
                    )
                  }}
                />
              ))}
            </ul>
          </section>
        )}
        {rooms.data.length ? (
          <ul className="grid grid-cols-1 gap-4">
            {rooms.data.map((room) => (
              <MyRoom key={room.id} room={room} areas={areas} onMessage={setMessage} />
            ))}
          </ul>
        ) : (
          <Empty title="Nothing posted yet" text="Offer a room, say that you need one, or find people to rent with.">
            <Link to="/rooms/new" className={buttonStyles()}>
              Post
            </Link>
          </Empty>
        )}
        {!canPost && (
          <p className="text-soft mt-6 text-center text-[15px]">
            You can have up to {MAX_ROOMS} at a time. Delete one to post another.
          </p>
        )}
      </main>
      <TabBar />
      {reading && (
        <Sheet title={`You and ${reading.first_name}`} onClose={() => setReading(undefined)}>
          <RoomPerson id={reading.id} mine={mine} areas={areas} />
          <SafetyActions
            person={reading}
            onBlocked={(notice) => {
              setReading(undefined)
              setMessage(notice)
            }}
          />
        </Sheet>
      )}
      {matched && <MatchMoment me={me} person={matched} onClose={() => setMatched(undefined)} />}
    </div>
  )
}

type RequestProps = {
  request: RoomRequest
  onOpen: () => void
  onAnswer: (answer: 'matched' | 'declined' | 'unavailable') => void
}

function RequestCard({ request, onOpen, onAnswer }: RequestProps) {
  const name = request.first_name
  const answer = useAnswerRequest(onAnswer)
  return (
    <li className="grid grid-cols-1 gap-4 rounded-[28px] bg-white p-5 sm:p-6">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 cursor-pointer items-center gap-4 rounded-2xl text-left"
      >
        <Avatar person={request} className="size-16 text-center text-3xl leading-[64px]" />
        <span className="min-w-0">
          <b className="block text-xl leading-tight font-extrabold break-words">
            {name}, {request.age} <VerifiedMark kind={request.verified_kind} />
          </b>
          <span className="text-soft block text-[15px] break-words">
            {workLine(request)}
            {request.is_demo && ' (sample)'}
          </span>
          <span className="text-[15px] font-bold underline">See profile</span>
        </span>
        <span className="bg-good text-good-ink ml-auto flex-none self-start rounded-full px-3 py-1.5 text-[15px] leading-tight font-bold">
          {request.score}%
        </span>
      </button>
      <p className="text-soft text-[15px] break-words">
        About <b className="text-ink">{request.room_title}</b>
      </p>
      {request.note && <p className="bg-cream rounded-2xl px-4 py-3 break-words">“{request.note}”</p>}
      <Failed when={answer.isError} />
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={answer.isPending}
          onClick={() => {
            void loadMatchScene().catch(() => {})
            answer.mutate({ request, accept: true })
          }}
          className={buttonStyles({ className: 'flex-1' })}
        >
          <Icon name="key" />
          Say yes and chat
        </button>
        <button
          type="button"
          disabled={answer.isPending}
          onClick={() => answer.mutate({ request, accept: false })}
          className="min-h-14 cursor-pointer rounded-[19px] px-5 font-bold underline"
        >
          Not now
        </button>
      </div>
    </li>
  )
}

function MyRoom({ room, areas, onMessage }: { room: Room; areas: Area[]; onMessage: (message: string) => void }) {
  const change = useChangeRoom()
  const [isDeleting, setIsDeleting] = useState(false)
  const isShown = room.is_open && !room.is_stale
  const to = (next: 'open' | 'hidden' | 'deleted', notice: string) =>
    change.mutate({ room, to: next }, { onSuccess: () => onMessage(notice) })
  return (
    <li className="rounded-[28px] bg-white p-3 sm:flex sm:gap-4">
      <Link
        to={`/rooms/${room.id}`}
        aria-label={`Open ${room.title}`}
        className="relative block aspect-[1.6] flex-none overflow-hidden rounded-[20px] text-center text-7xl leading-none font-extrabold sm:aspect-[1.2] sm:w-52"
      >
        <RoomCover room={room} />
      </Link>
      <div className="grid min-w-0 flex-1 content-start gap-1 px-2 pt-3 sm:pt-1">
        <p className="text-soft text-[15px] font-semibold">
          {kinds[room.kind].chip}
          {' · '}
          <span className={isShown ? 'text-good-ink' : 'text-brand-deep'}>
            {isShown ? 'Live' : room.is_open ? 'Hidden, because it’s been a while' : 'Hidden'}
          </span>
        </p>
        <h2 className="text-xl break-words">{room.title}</h2>
        <p className="text-lg">
          <Rent room={room} />
        </p>
        <p className="text-soft text-[15px]">{areaNames(room, areas)}</p>
        <div className="-ml-3 flex flex-wrap">
          <Link to={`/rooms/${room.id}/edit`} aria-label={`Edit ${room.title}`} className={`${link} py-2.5`}>
            Edit
          </Link>
          {isShown ? (
            <button
              type="button"
              disabled={change.isPending}
              onClick={() => to('hidden', 'Hidden. Nobody new can find it. Your chats stay open.')}
              className={link}
            >
              Hide
            </button>
          ) : (
            <button
              type="button"
              disabled={change.isPending}
              onClick={() => to('open', 'It’s live again.')}
              className={link}
            >
              Show again
            </button>
          )}
          <button type="button" onClick={() => setIsDeleting(true)} className={`${link} text-[#b91c1c]`}>
            Delete
          </button>
        </div>
        <Failed when={change.isError} />
      </div>
      {isDeleting && (
        <Sheet title="Delete this?" onClose={() => setIsDeleting(false)}>
          <div className="grid gap-5">
            <p>
              “{room.title}” goes away with its photos and everyone who is still waiting for an answer. Your chats stay
              open. This can’t be undone.
            </p>
            <Failed when={change.isError} />
            <button
              type="button"
              disabled={change.isPending}
              onClick={() => to('deleted', 'Deleted.')}
              className={buttonStyles({ className: '!bg-[#b91c1c] !shadow-none' })}
            >
              {change.isPending ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Sheet>
      )}
    </li>
  )
}
