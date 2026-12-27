import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import type { z } from 'zod'
import { track } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Choice, ChoiceGroup, FieldError, TextArea, TextField } from '../../components/form'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { addYears, todayInIndia } from '../../lib/dates'
import { newId } from '../../lib/id'
import { useUser } from '../auth/session'
import type { Mine } from '../discover/explain'
import type { Spot } from '../map/geo'
import { PinField } from '../map/pin-field'
import type { Area } from '../profile/api'
import { AreaPicker, WithAreas } from '../profile/area-picker'
import { openTo } from '../profile/options'
import { deleteRoomPhotos, postRoom, tidyRoomPhotos, type Room } from './api'
import { amenities, kinds, MAX_ROOMS, roomTypes, type Kind } from './options'
import { PhotosField } from './photos-field'
import { ROOMS_KEY, useMyRooms } from './queries'
import { roomSchema, type RoomValues } from './schemas'
import { WithMe } from './with-me'

type Input = z.input<ReturnType<typeof roomSchema>>

/** Publishes a room, or changes one when the address has its id. */
export default function PostPage() {
  const { roomId } = useParams()
  const rooms = useMyRooms()
  const room = rooms.data?.find((one) => one.id === roomId)
  if (!rooms.data) return rooms.isError ? <LoadFailed onRetry={() => void rooms.refetch()} /> : <Loading />
  if (roomId && !room) return <Navigate to="/rooms/mine" replace />
  return (
    <WithMe>
      {({ mine }) => (
        <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
          <PageHeader>
            <Link to="/rooms/mine" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
              <Icon name="left" />
              My rooms
            </Link>
          </PageHeader>
          <main className="mx-auto max-w-[720px] px-4 pb-16 sm:px-5">
            <div className="grid gap-7 rounded-[34px] bg-white p-6 shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)] sm:p-9">
              <h1 className="text-[clamp(28px,4.4vw,40px)]">{room ? 'Edit' : 'What’s it about?'}</h1>
              <WithAreas>
                {(areas) => <PostForm key={room?.id ?? 'new'} room={room} mine={mine} areas={areas} />}
              </WithAreas>
            </div>
          </main>
        </div>
      )}
    </WithMe>
  )
}

const usualKind = { have: 'have', need: 'need', either: 'together' } as const

/** Starts with what the person already said about their search, so there is less to fill in. */
function startValues(room: Room | undefined, { preferences }: Mine): Input {
  const today = todayInIndia()
  const areas = (room?.area_ids ?? preferences.area_ids).map(String)
  return {
    kind: room?.kind ?? usualKind[preferences.flat_status as keyof typeof usualKind],
    title: room?.title ?? '',
    description: room?.description ?? '',
    rent: `${room?.rent ?? preferences.budget_max}`,
    deposit: `${room?.deposit ?? ''}`,
    area: areas.length === 1 ? areas[0] : null,
    areas,
    roomType: room?.room_type as Input['roomType'],
    occupancy: room?.occupancy ? `${room.occupancy}` : null,
    openTo: (room?.open_to ?? preferences.open_to) as Input['openTo'],
    moveIn: room?.move_in ?? (preferences.move_in > today ? preferences.move_in : today),
    amenities: (room?.amenities ?? []) as Input['amenities'],
  }
}

const words: Record<Kind, Record<'title' | 'where' | 'rent' | 'people' | 'date' | 'amenities' | 'about', string>> = {
  have: {
    title: 'Sunny room near the metro',
    where: 'Where is your flat?',
    rent: 'Rent each month, for one person',
    people: 'How many people live there when it’s full?',
    date: 'When is it free?',
    amenities: 'What’s there?',
    about: 'What the flat is like, who lives there and what you’re looking for.',
  },
  need: {
    title: 'Student looking for a quiet room',
    where: `Where in ${site.launchCity} do you want to live?`,
    rent: 'The most you can pay each month',
    people: '',
    date: 'When do you want to move?',
    amenities: 'What should it have?',
    about: 'What you do, how you live and what matters to you.',
  },
  together: {
    title: 'Let’s share a 3 BHK from February',
    where: `Where in ${site.launchCity} do you want to live?`,
    rent: 'The most you can pay each month',
    people: 'How many of you will there be?',
    date: 'When do you want to move?',
    amenities: 'What should it have?',
    about: 'What kind of flat you have in mind and who you’d like to share it with.',
  },
}

function PostForm({ room, mine, areas }: { room?: Room; mine: Mine; areas: Area[] }) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [id] = useState(() => room?.id ?? newId())
  const [photos, setPhotos] = useState(room?.photos ?? [])
  const [isUploading, setIsUploading] = useState(false)
  // A pin belongs to the area it was put in. Choosing another area leaves it behind.
  const [pinned, setPinned] = useState<{ area: string; spot: Spot } | null>(() =>
    room?.lat && room.lng ? { area: `${room.area_ids[0]}`, spot: { lat: room.lat, lng: room.lng } } : null,
  )
  const [start] = useState(() => startValues(room, mine))
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, RoomValues>({ resolver: zodResolver(roomSchema(room?.move_in)), defaultValues: start })
  const [kind, chosen = [], areaId] = useWatch({ control, name: ['kind', 'areas', 'area'] })
  const area = areas.find((one) => `${one.id}` === areaId)
  const pin = kind === 'have' && pinned && pinned.area === areaId ? pinned.spot : null
  const text = words[kind]
  const counts = kind === 'together' ? [2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 7, 8, 9, 10]

  const remove = (path: string) => {
    setPhotos((all) => all.filter((one) => one !== path))
    // A photo of a published room stays until the change is saved.
    if (!room?.photos.includes(path)) void deleteRoomPhotos([path])
  }

  const submit = handleSubmit(async (values) => {
    const kept = values.kind === 'have' ? photos : []
    try {
      const answer = await postRoom(id, values, kept, pin)
      if (answer === 'full') {
        setError('root', { message: `You can have up to ${MAX_ROOMS} at a time. Delete one first.` })
        return
      }
      if (answer === 'far') {
        setError('root', { message: 'The pin is too far from the area you chose. Move it or remove it.' })
        return
      }
    } catch (error) {
      console.error('Could not save the room', error)
      setError('root', { message: 'We couldn’t save that. Check your internet connection and try again.' })
      return
    }
    if (!room) track('room_posted', { kind: values.kind })
    const unused = [...new Set([...photos, ...(room?.photos ?? [])])].filter((path) => !kept.includes(path))
    void deleteRoomPhotos(unused)
      .then(() => tidyRoomPhotos(userId))
      .catch((error: unknown) => console.error('Could not remove old photos', error))
    await queryClient.invalidateQueries({ queryKey: ROOMS_KEY })
    void navigate('/rooms/mine', {
      state: { notice: room ? 'Saved.' : 'It’s live. People who could be a fit can see it now.' },
    })
  })

  return (
    <form noValidate onSubmit={submit} className="grid gap-7">
      {!room && (
        <ChoiceGroup name="kind" label="Which one is you?" error={errors.kind?.message}>
          {Object.entries(kinds).map(([value, { choice }]) => (
            <Choice key={value} value={value} label={choice} {...register('kind')} />
          ))}
        </ChoiceGroup>
      )}
      <TextField
        {...register('title')}
        label="Title"
        placeholder={text.title}
        maxLength={80}
        autoComplete="off"
        error={errors.title?.message}
      />
      {kind === 'have' && (
        <PhotosField
          photos={photos}
          onAdd={(path) => setPhotos((all) => [...all, path])}
          onRemove={remove}
          onFirst={(path) => setPhotos((all) => [path, ...all.filter((one) => one !== path)])}
          onBusy={setIsUploading}
        />
      )}
      <AreaPicker
        areas={areas}
        single={kind === 'have' ? register('area') : undefined}
        many={register('areas')}
        chosen={chosen}
        saved={start.areas}
        legend={text.where}
        error={(errors.area ?? errors.areas)?.message}
      />
      {kind === 'have' && (
        <PinField
          area={area}
          pin={pin}
          onChange={(spot) => setPinned(spot && areaId ? { area: areaId, spot } : null)}
        />
      )}
      <TextField
        {...register('rent')}
        label={text.rent}
        prefix="₹"
        inputMode="numeric"
        autoComplete="off"
        error={errors.rent?.message}
      />
      {kind === 'have' && (
        <>
          <TextField
            {...register('deposit')}
            label="Deposit (optional)"
            hint="Write 0 if there is none."
            prefix="₹"
            inputMode="numeric"
            autoComplete="off"
            error={errors.deposit?.message}
          />
          <ChoiceGroup name="roomType" label="What do they get?" error={errors.roomType?.message}>
            {Object.entries(roomTypes).map(([value, label]) => (
              <Choice key={value} value={value} label={label} {...register('roomType')} />
            ))}
          </ChoiceGroup>
        </>
      )}
      {kind !== 'need' && (
        <ChoiceGroup key={kind} name="occupancy" label={text.people} error={errors.occupancy?.message}>
          {counts.map((count) => (
            <Choice key={count} value={count} label={`${count}`} {...register('occupancy')} />
          ))}
        </ChoiceGroup>
      )}
      <TextField
        {...register('moveIn')}
        label={text.date}
        type="date"
        min={todayInIndia()}
        max={addYears(todayInIndia(), 1)}
        error={errors.moveIn?.message}
      />
      <ChoiceGroup name="amenities" label={`${text.amenities} (optional)`}>
        {Object.entries(amenities).map(([value, label]) => (
          <Choice key={value} type="checkbox" value={value} label={label} {...register('amenities')} />
        ))}
      </ChoiceGroup>
      <ChoiceGroup
        name="openTo"
        label="Who are you open to living with?"
        hint="Only they can see this."
        error={errors.openTo?.message}
      >
        {Object.entries(openTo).map(([value, label]) => (
          <Choice key={value} type="checkbox" value={value} label={label} {...register('openTo')} />
        ))}
      </ChoiceGroup>
      <TextArea
        {...register('description')}
        label="Tell people more (optional)"
        placeholder={text.about}
        hint="Leave out phone numbers and the full address."
        maxLength={1000}
        error={errors.description?.message}
      />
      <div className="grid gap-3">
        <button type="submit" disabled={isSubmitting || isUploading} className={buttonStyles()}>
          {isSubmitting ? 'Saving…' : isUploading ? 'Adding photos…' : room ? 'Save' : 'Publish'}
        </button>
        <div role="alert" className="empty:hidden">
          <FieldError>{errors.root?.message}</FieldError>
        </div>
      </div>
    </form>
  )
}
