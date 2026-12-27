import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { trackOnce } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { Sheet } from '../../components/sheet'
import { PersonDetails } from '../discover/person-details'
import { Where } from '../map/where'
import { MatchMoment } from '../matches/match-moment'
import { label, openTo } from '../profile/options'
import { Avatar } from '../profile/person-photo'
import { VerifiedMark } from '../profile/verified'
import { SafetyActions } from '../safety/safety-actions'
import type { Room } from './api'
import { AskSheet } from './ask-sheet'
import { Gallery } from './gallery'
import { amenities, kinds } from './options'
import { useRoom, useRoomPerson } from './queries'
import { Rent, SaveRoomButton } from './room-card'
import type { Me } from './use-me'
import { WithMe } from './with-me'
import { areaNames, compareWithSearch, rupees, sharing, when } from './words'

export default function RoomPage() {
  const { roomId = '' } = useParams()
  return <WithMe>{(me) => <LoadRoom key={roomId} id={roomId} {...me} />}</WithMe>
}

function LoadRoom({ id, ...me }: { id: string } & Me) {
  const room = useRoom(id)
  if (room.data) return <Details room={room.data} {...me} />
  if (room.isPending) return <Loading />
  // An address that isn't an id is refused by the database.
  if (room.isError && (room.error as { code?: string }).code !== '22P02') {
    return <LoadFailed onRetry={() => void room.refetch()} />
  }
  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)] px-4">
      <PageHeader />
      <Empty heading="h1" title="This isn’t here any more" text="It may be taken or hidden. There are more to look at.">
        <Link to="/rooms" className={buttonStyles()}>
          See rooms
        </Link>
      </Empty>
    </div>
  )
}

function Details({ room, me, mine, areas, place }: { room: Room } & Me) {
  const navigate = useNavigate()
  const [open, setOpen] = useState<'ask' | 'person'>()
  const [isMatched, setIsMatched] = useState(false)
  const [message, setMessage] = useState('')
  const { good, talk } = compareWithSearch(room, mine, areas)
  const owner = { id: room.owner_id, first_name: room.owner_name, photo_path: room.owner_photo, is_demo: room.is_demo }

  const { id, kind, is_demo: isDemo, is_mine: isMine } = room
  useEffect(() => {
    if (!isMine) trackOnce(id, 'room_opened', { kind, sample: isDemo })
  }, [id, kind, isDemo, isMine])

  const facts = [
    ['Where', areaNames(room, areas)],
    [room.kind === 'have' ? 'When' : 'Moving', when(room)],
    [room.kind === 'have' ? 'Room' : 'Looking for', sharing(room) ?? 'A room'],
    ['Open to living with', room.open_to.map((one) => label(openTo, one)).join(', ')],
    ...(room.deposit !== null ? [['Deposit', room.deposit ? rupees(room.deposit) : 'None']] : []),
  ] as [string, string][]

  const action = isMine ? (
    <Link to={`/rooms/${room.id}/edit`} className={buttonStyles({ className: 'w-full' })}>
      <Icon name="pencil" />
      Edit
    </Link>
  ) : room.is_match ? (
    <Link to={`/chat/${room.owner_id}`} className={buttonStyles({ className: 'w-full' })}>
      <Icon name="chat" />
      Chat
    </Link>
  ) : room.my_request ? (
    <p className="bg-cream rounded-[19px] px-4 py-3 text-center font-semibold">
      You asked. If {room.owner_name} says yes, you match.
    </p>
  ) : (
    <button type="button" onClick={() => setOpen('ask')} className={buttonStyles({ className: 'w-full' })}>
      <Icon name="key" />
      {room.kind === 'have' ? 'I’m interested' : 'Get in touch'}
    </button>
  )

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link
          to={isMine ? '/rooms/mine' : '/rooms'}
          // Back keeps the filters and the place in the list.
          onClick={(event) => {
            if (isMine || (history.state as { idx?: number } | null)?.idx === 0) return
            event.preventDefault()
            void navigate(-1)
          }}
          className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold"
        >
          <Icon name="left" />
          {isMine ? 'My rooms' : 'Back'}
        </Link>
      </PageHeader>
      <main className="mx-auto grid max-w-[1120px] grid-cols-1 items-start gap-5 px-4 pb-36 sm:px-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-16">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <div className="relative">
            <Gallery room={room} />
            <span className="absolute top-3 left-3 flex gap-1.5 text-[14px] leading-tight font-bold">
              <span className="rounded-full bg-white px-3 py-1.5">{kinds[room.kind].chip}</span>
              {room.is_demo && <span className="bg-night rounded-full px-3 py-1.5 text-white">Sample</span>}
            </span>
            {!isMine && (
              <span className="absolute top-3 right-3">
                <SaveRoomButton room={room} onMessage={setMessage} />
              </span>
            )}
          </div>
          <section aria-label="Details" className="grid gap-5 rounded-[30px] bg-white p-6 sm:p-7">
            <div>
              <h1 className="text-[clamp(26px,4vw,36px)] break-words">{room.title}</h1>
              <p className="mt-1.5 text-[26px] leading-tight lg:hidden">
                <Rent room={room} />
              </p>
            </div>
            {isMine && (!room.is_open || room.is_stale) && (
              <p className="bg-cream rounded-2xl px-4 py-3 font-semibold">
                Only you see this page right now. Show it again under My rooms.
              </p>
            )}
            <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-soft text-[15px]">{name}</dt>
                  <dd className="font-bold break-words">{value}</dd>
                </div>
              ))}
            </dl>
            {room.description && <p className="break-words whitespace-pre-line">{room.description}</p>}
            {room.amenities.length > 0 && (
              <div>
                <h2 className="mb-2.5 text-xl">{room.kind === 'have' ? 'What’s there' : 'Should have'}</h2>
                <ul className="flex flex-wrap gap-2">
                  {Object.entries(amenities)
                    .filter(([name]) => room.amenities.includes(name))
                    .map(([name, text]) => (
                      <li
                        key={name}
                        className="flex items-center gap-1.5 rounded-[13px] bg-[#f7efec] px-3 py-2 text-[15px] font-semibold"
                      >
                        <Icon name="check" className="text-good-ink size-4" />
                        {text}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>
          <Where room={room} areas={areas} mine={place} />
        </div>

        <div className="grid min-w-0 gap-5 lg:sticky lg:top-5">
          <section aria-label="Next step" className="hidden gap-4 rounded-[30px] bg-white p-6 lg:grid">
            <p className="text-[30px] leading-tight">
              <Rent room={room} />
            </p>
            {action}
          </section>
          <p role="status" className="px-2 text-center font-semibold empty:hidden">
            {message}
          </p>
          {!isMine && (
            <section
              aria-label={room.kind === 'have' ? 'Who lives there' : 'Who is looking'}
              className="grid gap-4 rounded-[30px] bg-white p-6"
            >
              <button
                type="button"
                onClick={() => setOpen('person')}
                className="flex cursor-pointer items-center gap-4 rounded-2xl text-left"
              >
                <Avatar person={owner} className="size-16 text-center text-3xl leading-[64px]" />
                <span className="min-w-0">
                  <b className="block text-xl leading-tight font-extrabold break-words">
                    {room.owner_name}, {room.owner_age} <VerifiedMark kind={room.owner_verified} />
                  </b>
                  <span className="font-bold underline">See profile</span>
                </span>
                <span className="bg-good text-good-ink ml-auto flex-none rounded-full px-3 py-1.5 text-[15px] leading-tight font-bold">
                  {room.score}%
                </span>
              </button>
              <ul className="grid gap-1.5 text-[15px]">
                {good.map((line) => (
                  <li key={line} className="flex gap-2">
                    <Icon name="check" className="text-good-ink mt-1 size-4" />
                    {line}
                  </li>
                ))}
                {talk.map((line) => (
                  <li key={line} className="flex gap-2">
                    <Icon name="chat" className="mt-1 size-4" />
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="flex items-start gap-2.5 rounded-[24px] bg-[#feeace] p-5 text-[15px]">
            <Icon name="shield" className="size-6" />
            <span>
              We don’t check rooms. See the place, the papers and the person before you pay anything, and never send a
              deposit to “hold” a room.
            </span>
          </p>
        </div>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#f3e4dc] bg-[#fffaf8] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto max-w-[560px]">{action}</div>
      </div>

      {open === 'ask' && (
        <AskSheet
          room={room}
          onClose={() => setOpen(undefined)}
          onMatch={() => setIsMatched(true)}
          onMessage={setMessage}
        />
      )}
      {open === 'person' && (
        <Sheet title={`You and ${room.owner_name}`} onClose={() => setOpen(undefined)}>
          <RoomPerson id={room.owner_id} mine={mine} areas={areas} />
          <SafetyActions
            person={owner}
            onBlocked={(notice) => void navigate('/rooms', { replace: true, state: { notice } })}
          />
        </Sheet>
      )}
      {isMatched && <MatchMoment me={me} person={owner} onClose={() => setIsMatched(false)} />}
    </div>
  )
}

export function RoomPerson({ id, mine, areas }: { id: string } & Pick<Me, 'mine' | 'areas'>) {
  const person = useRoomPerson(id)
  if (person.data) return <PersonDetails person={person.data} mine={mine} areas={areas} withoutSearch />
  return (
    <p role="status" className="py-10 text-center">
      {person.isPending ? 'Loading…' : 'We couldn’t load this. Close it and try again.'}
    </p>
  )
}
