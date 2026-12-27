import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { track } from '../../analytics/analytics'
import { FieldError, TextArea } from '../../components/form'
import { Icon } from '../../components/icon'
import { bouncy } from '../../lib/motion'
import { useUser } from '../auth/session'
import { removePhoto, saveBio, savePhoto } from './api'
import { myProfileKey, PHOTO_KEY, usePhoto } from './queries'
import { bioSchema } from './schemas'
import { SectionForm, type SectionProps } from './section-form'
import { shrinkPhoto } from './shrink-photo'

class UnreadablePicture extends Error {}

function PhotoPicker({ current }: { current: string | null }) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const picker = useRef<HTMLInputElement>(null)
  const address = usePhoto(current)

  const change = useMutation({
    mutationFn: async (file: File | null) => {
      if (!file) return current ? removePhoto(userId, current) : undefined
      const photo = await shrinkPhoto(file).catch((cause: unknown) => {
        throw new UnreadablePicture('Not a usable picture', { cause })
      })
      await savePhoto(userId, current, photo)
      track('profile_picture_uploaded')
    },
    onError: (error) => console.error('Could not change the photo', error),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: myProfileKey(userId) })
      await queryClient.invalidateQueries({ queryKey: PHOTO_KEY })
    },
  })

  const pick = () => picker.current?.click()

  return (
    <div className="grid justify-items-center gap-4">
      <motion.button
        type="button"
        onClick={pick}
        disabled={change.isPending}
        aria-label={current ? 'Replace photo' : 'Add a photo'}
        whileHover={{ scale: 1.03, rotate: -1.5 }}
        whileTap={{ scale: 0.96 }}
        transition={bouncy}
        className="bg-cream text-brand-deep relative grid aspect-[4/5] w-52 cursor-pointer place-items-center overflow-hidden rounded-[30px] border-[1.5px] border-dashed border-[#e5b89f]"
      >
        {address ? (
          <motion.img
            key={address}
            src={address}
            alt="Your profile photo"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <span className="grid justify-items-center gap-2 font-bold">
            <Icon name="camera" className="size-12" />
            Add a photo
          </span>
        )}
        {change.isPending && (
          <span className="absolute inset-0 grid place-items-center bg-white/75 font-bold">Saving…</span>
        )}
      </motion.button>
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose a photo"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = '' // so the same picture can be chosen again
          if (file) change.mutate(file)
        }}
      />
      {current && (
        <p className="flex gap-6 font-bold">
          <button type="button" onClick={pick} disabled={change.isPending} className="cursor-pointer py-1 underline">
            Replace
          </button>
          <button
            type="button"
            onClick={() => change.mutate(null)}
            disabled={change.isPending}
            className="cursor-pointer py-1 underline"
          >
            Remove
          </button>
        </p>
      )}
      <div role="alert" className="text-center empty:hidden">
        <FieldError>
          {change.error &&
            (change.error instanceof UnreadablePicture
              ? 'We couldn’t read that picture. Try a JPG, PNG or WebP photo.'
              : 'We couldn’t save the photo. Check your internet connection and try again.')}
        </FieldError>
      </div>
      <p className="text-soft max-w-[26em] text-center text-[15px]">
        Use a clear photo of your face. We remove the hidden location details before it is saved.
      </p>
    </div>
  )
}

export function PhotoForm({ data: { profile }, ...form }: SectionProps) {
  const { userId } = useUser()
  const methods = useForm<z.input<typeof bioSchema>, unknown, z.output<typeof bioSchema>>({
    resolver: zodResolver(bioSchema),
    defaultValues: { bio: profile?.bio ?? '' },
  })
  const {
    register,
    control,
    formState: { errors },
  } = methods
  const bio = useWatch({ control, name: 'bio' })

  return (
    <SectionForm form={methods} save={(values) => saveBio(userId, values.bio)} {...form}>
      <PhotoPicker current={profile?.photo_path ?? null} />
      <TextArea
        {...register('bio')}
        label="A few words about you (optional)"
        placeholder="I cook on Sundays, study late and never touch the last slice."
        hint={`Leave out phone numbers and addresses. ${bio.length} of 300`}
        error={errors.bio?.message}
      />
    </SectionForm>
  )
}
