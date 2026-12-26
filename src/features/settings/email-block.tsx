import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { FieldError, TextField } from '../../components/form'
import { explain } from '../auth/messages'
import { codeSchema, emailSchema } from '../auth/schemas'
import { useUser } from '../auth/session'
import { VerifiedMark } from '../profile/verified'
import { finishEmailCheck, removeVerification, startEmailCheck, type EmailCheck } from './api'
import { VERIFICATION_KEY, useVerification } from './queries'

const problems = {
  open: 'Anyone can get an address like this, so it can’t show where you study or work. Use the one from your college or company.',
  taken: 'This address already belongs to another member.',
  limit: 'That’s five tries today. Try again tomorrow.',
  expired: 'That took too long. Start again with your address.',
}

const whyNot = (error: unknown) =>
  (error as { code?: string }).code === 'email_address_not_authorized'
    ? 'We can’t send codes to this address yet, because our email service isn’t connected. Try again later.'
    : explain(error)

/** The college or work badge: how to get it, or how it looks. */
export function EmailBlock() {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const verification = useVerification()
  const [check, setCheck] = useState<EmailCheck>()
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: VERIFICATION_KEY })
    setCheck(undefined)
  }
  const remove = useMutation({
    mutationFn: () => removeVerification(userId),
    onSuccess: done,
    onError: (error) => console.error('Could not remove the badge', error),
  })

  if (verification.isError) return <p>We couldn’t load this. Check your internet connection.</p>
  if (verification.data === undefined) return <p role="status">Loading…</p>
  if (verification.data) {
    const { email, domain, kind } = verification.data
    return (
      <div className="grid gap-3">
        <p className="flex items-start gap-2 font-bold">
          <span className="text-2xl leading-none">
            <VerifiedMark kind={kind} />
          </span>
          <span className="min-w-0 break-words">You have the badge for {domain}</span>
        </p>
        <p className="text-soft break-words">
          Others see the blue tick and “{domain}”. They never see {email}.
        </p>
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          className="min-h-11 w-fit cursor-pointer font-bold underline"
        >
          Remove the badge
        </button>
        <Failed when={remove.isError} />
      </div>
    )
  }
  return (
    <div className="grid gap-4">
      <p>
        Confirm an email address from your college or company, and a blue tick shows beside your name. Others see the
        part after the @, for example “du.ac.in”, but never your address.
      </p>
      {check ? (
        <CodeForm check={check} onDone={done} onBack={() => setCheck(undefined)} />
      ) : (
        <AddressForm onSent={setCheck} onDone={done} />
      )}
    </div>
  )
}

function AddressForm({ onSent, onDone }: { onSent: (check: EmailCheck) => void; onDone: () => Promise<void> }) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  })
  const { errors, isSubmitting } = formState
  const submit = handleSubmit(async ({ email }) => {
    try {
      const started = await startEmailCheck(email)
      if (started.answer === 'send') onSent(started.check)
      else if (started.answer === 'verified') await onDone()
      else setError('email', { message: problems[started.answer] })
    } catch (error) {
      console.error('Could not start the email check', error)
      setError('email', { message: whyNot(error) })
    }
  })
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <TextField
        {...register('email')}
        label="College or work email"
        type="email"
        inputMode="email"
        autoComplete="off"
        error={errors.email?.message}
      />
      <button type="submit" disabled={isSubmitting} className={buttonStyles({ tone: 'plain' })}>
        {isSubmitting ? 'Sending…' : 'Send me a code'}
      </button>
    </form>
  )
}

type CodeProps = { check: EmailCheck; onDone: () => Promise<void>; onBack: () => void }

function CodeForm({ check, onDone, onBack }: CodeProps) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  })
  const { errors, isSubmitting } = formState
  const submit = handleSubmit(async ({ code }) => {
    try {
      const answer = await finishEmailCheck(check, code)
      if (answer === 'verified') await onDone()
      else setError('root', { message: problems[answer] })
    } catch (error) {
      setError('code', { message: explain(error) }, { shouldFocus: true })
    }
  })
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p>
        We sent a code to <b className="break-all">{check.email}</b>. Type it here. Don’t open the link in that email.
      </p>
      <TextField
        {...register('code')}
        label="Code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={12}
        error={errors.code?.message}
        className="text-center !text-[26px] font-bold tracking-[.3em]"
      />
      <div role="alert" className="empty:hidden">
        <FieldError>{errors.root?.message}</FieldError>
      </div>
      <button type="submit" disabled={isSubmitting} className={buttonStyles()}>
        {isSubmitting ? 'Checking…' : 'Confirm'}
      </button>
      <button type="button" onClick={onBack} className="min-h-11 w-fit cursor-pointer font-bold underline">
        Use another address
      </button>
    </form>
  )
}
