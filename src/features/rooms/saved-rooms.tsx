import { useState } from 'react'
import { Link } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { SavedTabs } from '../saved/saved-tabs'
import { useSavedRooms } from './queries'
import { RoomGrid } from './room-card'
import { WithMe } from './with-me'

export function SavedRooms() {
  const saved = useSavedRooms()
  const [message, setMessage] = useState('')
  if (!saved.data) return saved.isError ? <LoadFailed onRetry={() => void saved.refetch()} /> : <Loading />
  const { rooms, hidden } = saved.data
  return (
    <WithMe>
      {({ areas, place }) => (
        <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
          <AppHeader />
          <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-28 sm:px-5 md:pb-12">
            <SavedTabs />
            <p role="status" className="mt-1 font-semibold empty:hidden">
              {message}
            </p>
            {rooms.length ? (
              <>
                <p className="text-soft mt-1 mb-6">Only you can see this list.</p>
                <RoomGrid rooms={rooms} areas={areas} place={place} onMessage={setMessage} />
              </>
            ) : (
              <Empty
                title="No rooms saved yet"
                text="Tap the bookmark on a room to keep it here while you think about it."
              >
                <Link to="/rooms" className={buttonStyles()}>
                  See rooms
                </Link>
              </Empty>
            )}
            {hidden > 0 && (
              <p className="text-soft mt-7 text-center text-[15px]">
                {hidden === 1 ? '1 room you saved isn’t' : `${hidden} rooms you saved aren’t`} available right now. They
                come back here if that changes.
              </p>
            )}
          </main>
          <TabBar />
        </div>
      )}
    </WithMe>
  )
}
