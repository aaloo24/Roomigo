import { z } from 'zod'
import { addYears, todayInIndia } from '../../lib/dates'
import { MAX_AREAS, openTo } from '../profile/options'
import { rupees } from '../profile/schemas'
import { amenities, kinds, roomTypes, type Amenity, type Kind } from './options'

// The same limits are enforced in the database (supabase/migrations).

const keys = <T extends string>(options: Record<T, unknown>) => Object.keys(options) as [T, ...T[]]

/** An empty deposit means the owner didn't say. 0 means there is none. */
const deposit = z
  .string()
  .transform((value) => value.replace(/[₹,\s]/g, ''))
  .pipe(z.string().regex(/^\d{0,8}$/, 'Enter an amount in rupees, like 20000'))
  .transform((value) => (value ? Number(value) : null))
  .pipe(z.number().max(1_000_000, 'Enter ₹10,00,000 or less').nullable())

/** "earlier" is the date of a room that is being changed. It may have passed in the meantime. */
export const roomSchema = (earlier?: string) =>
  z
    .object({
      kind: z.enum(keys(kinds), 'Choose one'),
      title: z.string().trim().min(5, 'Use at least 5 characters').max(80, 'Use 80 characters or fewer'),
      description: z
        .string()
        .trim()
        .max(1000, 'Use 1,000 characters or fewer')
        .transform((value) => value || null),
      rent: rupees,
      deposit,
      area: z.string().nullish(),
      areas: z.array(z.string()).max(MAX_AREAS, `Choose up to ${MAX_AREAS} areas`),
      roomType: z.enum(keys(roomTypes)).nullish(),
      occupancy: z.string().nullish(),
      openTo: z.array(z.enum(keys(openTo))).min(1, 'Choose at least one'),
      moveIn: z
        .string()
        .min(1, 'Choose a date')
        .refine((date) => date === earlier || date >= todayInIndia(), 'Choose today or a later date')
        .refine((date) => date <= addYears(todayInIndia(), 1), 'Choose a date within a year'),
      amenities: z.array(z.enum(keys(amenities))),
    })
    .superRefine((values, context) => {
      const missing = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message })
      if (values.kind === 'have') {
        if (!values.area) missing('area', 'Choose an area')
        if (!values.roomType) missing('roomType', 'Choose one')
      } else if (!values.areas.length) missing('areas', 'Choose an area')
      if (values.kind !== 'need' && !values.occupancy) missing('occupancy', 'Choose one')
    })
    // Answers for another kind may still be in the form, so they are dropped here.
    .transform((values): RoomValues => {
      const { kind } = values
      return {
        kind,
        title: values.title,
        description: values.description,
        rent: values.rent,
        deposit: kind === 'have' ? values.deposit : null,
        areaIds: kind === 'have' ? [Number(values.area)] : values.areas.map(Number),
        roomType: (kind === 'have' && values.roomType) || null,
        occupancy: kind === 'need' ? null : Number(values.occupancy),
        openTo: values.openTo,
        moveIn: values.moveIn,
        amenities: values.amenities,
      }
    })

export type RoomValues = {
  kind: Kind
  title: string
  description: string | null
  rent: number
  deposit: number | null
  areaIds: number[]
  roomType: keyof typeof roomTypes | null
  occupancy: number | null
  openTo: string[]
  moveIn: string
  amenities: Amenity[]
}
