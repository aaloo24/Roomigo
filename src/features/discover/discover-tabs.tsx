import { useLocation } from 'react-router'
import { Segments } from '../../components/segments'

export function DiscoverTabs() {
  const isRooms = useLocation().pathname === '/rooms'
  return (
    <div className="mb-5 lg:mb-3">
      <Segments
        label="Discover"
        items={[
          { to: '/discover', text: 'People', isCurrent: !isRooms },
          { to: '/rooms', text: 'Rooms', isCurrent: isRooms },
        ]}
      />
    </div>
  )
}
