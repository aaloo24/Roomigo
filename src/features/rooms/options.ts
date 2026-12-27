// The words people see for each saved value. The values must match the checks in supabase/migrations.
export const kinds = {
  have: { choice: 'I have a flat and need a roommate', chip: 'Room', filter: 'Rooms' },
  need: { choice: 'I need a room', chip: 'Needs a room', filter: 'People who need one' },
  together: { choice: 'Let’s find a flat together', chip: 'Find a flat together', filter: 'Find one together' },
} as const
export type Kind = keyof typeof kinds

export const roomTypes = { private: 'Own room', shared: 'Shared room' } as const

export const amenities = {
  furnished: 'Furnished',
  wifi: 'Wi-Fi',
  ac: 'AC',
  bathroom: 'Own bathroom',
  kitchen: 'Kitchen',
  fridge: 'Fridge',
  washing: 'Washing machine',
  geyser: 'Geyser',
  water: 'RO water',
  power: 'Power backup',
  lift: 'Lift',
  parking: 'Parking',
  balcony: 'Balcony',
  cook: 'Cook',
  cleaning: 'Cleaning help',
  security: 'Security guard',
} as const
export type Amenity = keyof typeof amenities

export const sorts = { best: 'Best match', near: 'Closest', new: 'Newest', cheap: 'Lowest rent' } as const

export const MAX_PHOTOS = 6
export const MAX_ROOMS = 3 // private.scoring.rooms_a_person decides
