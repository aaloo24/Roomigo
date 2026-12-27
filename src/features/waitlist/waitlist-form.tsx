import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { track } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import { site } from '../../config/site'
import { bouncy } from '../../lib/motion'
import { joinWaitlist } from './join-waitlist'
import { cityOptions, OTHER_CITY, waitlistSchema, type WaitlistEntry, type WaitlistInput } from './schema'

const fieldStyles =
  'h-14 w-full rounded-2xl border-[1.5px] border-[#ecd8cc] bg-white px-4 text-[17px] text-ink aria-invalid:border-[#c81e1e]'

export function WaitlistForm() {
  const [joinedCity, setJoinedCity] = useState<string>()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistInput, unknown, WaitlistEntry>({
    resolver: zodResolver(waitlistSchema),
    defaultValues: { email: '', city: site.launchCity, otherCity: '' },
  })
  const city = useWatch({ control, name: 'city' })

  const submit = handleSubmit(async (entry) => {
    try {
      await joinWaitlist(entry)
      setJoinedCity(entry.city)
      track('waitlist_joined')
    } catch (error) {
      console.error('Could not join the waitlist', error)
      const isBusy = (error as { code?: string }).code === 'PT429' // the limit in the database
      setError('root', {
        message: isBusy
          ? 'Many people are joining from your network right now. Please try again in an hour.'
          : 'We couldn’t save that. Check your internet connection and try again.',
      })
    }
  })

  if (joinedCity) {
    return (
      <div
        role="status"
        className="bg-cream text-ink grid justify-items-center gap-3 rounded-[30px] px-6 py-12 text-center"
      >
        <motion.span
          className="bg-brand grid size-20 place-items-center rounded-full text-white"
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={bouncy}
        >
          <Icon name="key" className="size-11" />
        </motion.span>
        <h3 className="text-[28px]">You’re on the list!</h3>
        <p className="text-soft max-w-[24em]">
          We’ll email you when {site.name} opens in {joinedCity}.
        </p>
      </div>
    )
  }

  const message = (name: 'email' | 'city' | 'otherCity') =>
    errors[name] && (
      <p id={`${name}-error`} className="mt-1.5 text-[15px] font-semibold text-[#b91c1c]">
        {errors[name].message}
      </p>
    )
  const describe = (name: 'email' | 'city' | 'otherCity') => ({
    id: name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  })

  return (
    <form noValidate onSubmit={submit} className="bg-cream text-ink grid gap-4 rounded-[30px] p-6 md:p-8">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-bold">
          Email
        </label>
        <input
          {...register('email')}
          {...describe('email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          className={fieldStyles}
        />
        {message('email')}
      </div>
      <div>
        <label htmlFor="city" className="mb-1.5 block font-bold">
          Where do you need a roommate?
        </label>
        <select {...register('city')} {...describe('city')} className={fieldStyles}>
          {cityOptions.map((name) => (
            <option key={name}>{name}</option>
          ))}
          <option value={OTHER_CITY}>Another city</option>
        </select>
        {message('city')}
      </div>
      {city === OTHER_CITY && (
        <div>
          <label htmlFor="otherCity" className="mb-1.5 block font-bold">
            Which city?
          </label>
          <input
            {...register('otherCity')}
            {...describe('otherCity')}
            autoComplete="address-level2"
            className={fieldStyles}
          />
          {message('otherCity')}
        </div>
      )}
      <button type="submit" disabled={isSubmitting} className={buttonStyles()}>
        {isSubmitting ? 'Saving…' : 'Join the waitlist'}
      </button>
      {errors.root && (
        <p role="alert" className="font-semibold text-[#b91c1c]">
          {errors.root.message}
        </p>
      )}
      <p className="text-soft text-[15px]">
        We only use your email to tell you when we open in your city.{' '}
        <a href="#faq" className="underline">
          What we do with it
        </a>
      </p>
    </form>
  )
}
