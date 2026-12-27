import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { FieldError } from '../../components/form'
import { Icon } from '../../components/icon'
import { useUser } from '../auth/session'
import { shrinkRoomPhoto, uploadRoomPhoto } from './api'
import { MAX_PHOTOS } from './options'
import { RoomPhoto } from './room-photo'

class UnreadablePicture extends Error {}

type Props = {
  photos: string[]
  onAdd: (path: string) => void
  onRemove: (path: string) => void
  onFirst: (path: string) => void
  onBusy: (isBusy: boolean) => void
}

/** Uploads each photo as soon as it is chosen, so publishing is quick. */
export function PhotosField({ photos, onAdd, onRemove, onFirst, onBusy }: Props) {
  const { userId } = useUser()
  const picker = useRef<HTMLInputElement>(null)
  const room = MAX_PHOTOS - photos.length

  const add = useMutation({
    mutationFn: async (files: File[]) => {
      let unreadable = 0
      for (const file of files) {
        const photo = await shrinkRoomPhoto(file).catch((error: unknown) => {
          console.error('Not a usable picture', error)
          unreadable++
        })
        if (photo) onAdd(await uploadRoomPhoto(userId, photo))
      }
      if (unreadable) throw new UnreadablePicture()
    },
    onMutate: () => onBusy(true),
    onSettled: () => onBusy(false),
    onError: (error) => console.error('Could not add every photo', error),
  })

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-bold">Photos (optional)</legend>
      <p className="text-soft mb-3 text-[15px]">
        Up to {MAX_PHOTOS}. The first one is the cover. Leave out faces and house numbers. We remove hidden location
        details.
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((path, index) => (
          <li key={path} className="grid gap-1">
            <span className="relative block aspect-[1.33] overflow-hidden rounded-[20px]">
              <RoomPhoto path={path} alt={`Photo ${index + 1}`} />
              <button
                type="button"
                onClick={() => onRemove(path)}
                aria-label={`Remove photo ${index + 1}`}
                className="btn absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-white"
              >
                <Icon name="x" className="size-5" />
              </button>
            </span>
            {index === 0 ? (
              <span className="grid min-h-11 place-items-center text-[15px] font-semibold">Cover</span>
            ) : (
              <button
                type="button"
                onClick={() => onFirst(path)}
                aria-label={`Use photo ${index + 1} as cover`}
                className="min-h-11 cursor-pointer rounded-xl text-[15px] font-bold underline"
              >
                Use as cover
              </button>
            )}
          </li>
        ))}
        {room > 0 && (
          <li>
            <button
              type="button"
              disabled={add.isPending}
              onClick={() => picker.current?.click()}
              className="btn bg-cream text-brand-deep grid aspect-[1.33] w-full cursor-pointer place-content-center justify-items-center gap-1 rounded-[20px] border-[1.5px] border-dashed border-[#e5b89f] font-bold"
            >
              <Icon name="camera" className="size-9" />
              {add.isPending ? 'Adding…' : 'Add photos'}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={picker}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose photos of the room"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])].slice(0, room)
          event.target.value = '' // so the same picture can be chosen again
          if (files.length) add.mutate(files)
        }}
      />
      <div role="alert" className="mt-2 empty:hidden">
        <FieldError>
          {add.error &&
            (add.error instanceof UnreadablePicture
              ? 'We couldn’t read one of those pictures. Try a JPG, PNG or WebP photo.'
              : 'We couldn’t add every photo. Check your internet connection and try again.')}
        </FieldError>
      </div>
    </fieldset>
  )
}
