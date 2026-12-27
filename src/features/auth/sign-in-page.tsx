import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router'
import { track } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { FieldError, TextField } from '../../components/form'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { bouncy, soft } from '../../lib/motion'
import { checkCode, goToGoogle, isGoogleReady, isInAppBrowser, sendCode } from './auth-api'
import { explain } from './messages'
import { codeSchema, emailSchema } from './schemas'
import { useSession } from './session'

const RESEND_SECONDS = 60 // Supabase refuses a second email to the same person sooner than this

function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const [leaving, setLeaving] = useState(false)
  const start = async () => {
    setLeaving(true)
    track('google_login_started')
    try {
      await goToGoogle()
    } catch (error) {
      setLeaving(false)
      track('google_login_failed')
      onError(explain(error))
    }
  }
  return (
    <button
      type="button"
      onClick={start}
      disabled={leaving}
      className="btn flex min-h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-[19px] border-[1.5px] border-[#ecd8cc] bg-white px-5 text-[17px] font-bold"
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="size-6">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19z" />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      {leaving ? 'Opening Google…' : 'Continue with Google'}
    </button>
  )
}

function EmailForm({ email, onSent }: { email: string; onSent: (email: string) => void }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email } })

  const submit = handleSubmit(async (values) => {
    try {
      await sendCode(values.email)
      track('email_login_started')
      onSent(values.email)
    } catch (error) {
      console.error('Could not send the code', error)
      setError('root', { message: explain(error) })
    }
  })

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        error={errors.email?.message}
      />
      <button type="submit" disabled={isSubmitting} className={buttonStyles()}>
        {isSubmitting ? 'Sending…' : 'Email me a code'}
      </button>
      <div role="alert" className="empty:hidden">
        <FieldError>{errors.root?.message}</FieldError>
      </div>
    </form>
  )
}

function CodeForm({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const [wait, setWait] = useState(RESEND_SECONDS)
  const [note, setNote] = useState('')
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } })

  useEffect(() => setFocus('code'), [setFocus])
  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const submit = handleSubmit(async ({ code }) => {
    try {
      await checkCode(email, code) // the session listener then moves on to the next screen
      track('email_login_success')
    } catch (error) {
      setError('code', { message: explain(error) }, { shouldFocus: true })
    }
  })

  const resend = async () => {
    setWait(RESEND_SECONDS)
    try {
      await sendCode(email)
      setNote('We sent a new email. Only the newest one works.')
    } catch (error) {
      setNote(explain(error))
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p>
        We sent an email to{' '}
        <b data-clarity-mask="true" className="break-all">
          {email}
        </b>
        . Type the code from it, or open its link in this browser.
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
      <button type="submit" disabled={isSubmitting} className={buttonStyles()}>
        {isSubmitting ? 'Checking…' : 'Sign in'}
      </button>
      <p className="flex flex-wrap justify-between gap-x-6 gap-y-2 text-[15px] font-bold">
        <button type="button" onClick={onChangeEmail} className="cursor-pointer py-1 underline">
          Use another email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0}
          className="disabled:text-soft cursor-pointer py-1 underline disabled:cursor-default disabled:no-underline"
        >
          {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
        </button>
      </p>
      <p role="status" className="text-[15px] font-semibold">
        {note || <span className="text-soft font-medium">No email? Look in your spam folder.</span>}
      </p>
    </form>
  )
}

export default function SignInPage() {
  const session = useSession()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [googleProblem, setGoogleProblem] = useState('')
  const inApp = isInAppBrowser()
  const google = useQuery({ queryKey: ['google-ready'], queryFn: isGoogleReady, enabled: !inApp, staleTime: Infinity })

  if (session.status === 'loading') return <Loading />
  if (session.status === 'failed') return <LoadFailed onRetry={() => window.location.reload()} />
  if (session.status === 'in') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? '/discover'} replace />
  }

  const problem = googleProblem || session.problem

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader />
      <main className="mx-auto grid w-full max-w-[460px] flex-1 content-center gap-6 px-5 pt-2 pb-14">
        <motion.span
          className="bg-brand grid size-16 place-items-center rounded-full text-white shadow-[0_14px_26px_-8px_rgba(254,92,6,.7)]"
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: codeSent ? 90 : 0 }}
          transition={bouncy}
        >
          <Icon name="key" className="size-9" />
        </motion.span>
        <div>
          <h1 className="text-[clamp(32px,8vw,42px)]">{codeSent ? 'Check your email' : `Come on in`}</h1>
          {!codeSent && (
            <p className="text-soft mt-2 text-lg">
              Sign in or create your {site.name} profile. There’s no password to remember.
            </p>
          )}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={codeSent ? 'code' : 'email'}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40, transition: { duration: 0.15 } }}
            transition={{ ...soft, stiffness: 160, damping: 20 }}
            className="grid gap-5 rounded-[30px] bg-white p-6 shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)] md:p-8"
          >
            {codeSent ? (
              <CodeForm email={email} onChangeEmail={() => setCodeSent(false)} />
            ) : (
              <>
                {problem && (
                  <div role="alert" className="empty:hidden">
                    <FieldError>{problem}</FieldError>
                  </div>
                )}
                {!inApp && google.data !== false && (
                  <>
                    <GoogleButton onError={setGoogleProblem} />
                    <p className="text-soft flex items-center gap-3 text-[15px] before:h-px before:flex-1 before:bg-[#ecd8cc] after:h-px after:flex-1 after:bg-[#ecd8cc]">
                      or use your email
                    </p>
                  </>
                )}
                <EmailForm
                  email={email}
                  onSent={(sentTo) => {
                    setEmail(sentTo)
                    setCodeSent(true)
                  }}
                />
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <p className="text-soft text-[15px]">
          {site.name} is for people aged 18 and over. Read the{' '}
          <Link to="/terms" className="underline">
            terms of use
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline">
            how we use your information
          </Link>
          .
        </p>
      </main>
    </div>
  )
}
