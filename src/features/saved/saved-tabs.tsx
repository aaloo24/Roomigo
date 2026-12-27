import { useSearchParams } from 'react-router'
import { Segments } from '../../components/segments'

/** The heading of both Saved lists, with the switch between them. */
export function SavedTabs() {
  const isRooms = useSearchParams()[0].get('show') === 'rooms'
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[clamp(30px,5vw,44px)]">Saved</h1>
      <div>
        <Segments
          label="Saved"
          items={[
            { to: '/saved', text: 'People', isCurrent: !isRooms },
            { to: '/saved?show=rooms', text: 'Rooms', isCurrent: isRooms },
          ]}
        />
      </div>
    </div>
  )
}
