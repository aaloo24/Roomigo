import { useState, type FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { Choice, ChoiceGroup, TextArea } from '../../components/form'
import { Sheet } from '../../components/sheet'
import { reasons, type Reason } from './api'
import { useBlock, useEndMatch, useReport } from './queries'

type Props = {
  person: { id: string; first_name: string }
  /** Only for matches: also offers to end it. */
  matchId?: string
  /** This person can't be shown any more. Says why in one sentence. */
  onBlocked: (notice: string) => void
}

/** Report, block and end match, under everything else about a person. */
export function SafetyActions({ person, matchId, onBlocked }: Props) {
  const [open, setOpen] = useState<'report' | 'block' | 'end'>()
  const close = () => setOpen(undefined)
  const link = 'text-soft min-h-11 cursor-pointer rounded-xl px-3 font-bold underline'
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-x-2 border-t border-[#f3e4dc] pt-3 text-[15px]">
      <button type="button" onClick={() => setOpen('report')} className={link}>
        Report {person.first_name}
      </button>
      <button type="button" onClick={() => setOpen('block')} className={link}>
        Block
      </button>
      {matchId && (
        <button type="button" onClick={() => setOpen('end')} className={link}>
          End match
        </button>
      )}
      {open === 'report' && <ReportSheet person={person} onBlocked={onBlocked} onClose={close} />}
      {open === 'block' && <BlockSheet person={person} onBlocked={onBlocked} onClose={close} />}
      {open === 'end' && matchId && (
        <EndSheet person={person} matchId={matchId} onBlocked={onBlocked} onClose={close} />
      )}
    </div>
  )
}

type SheetProps = Pick<Props, 'person' | 'onBlocked'> & { onClose: () => void }

const blockedNotice = (name: string) => `You blocked ${name}. You can undo that in Settings.`

function BlockSheet({ person, onBlocked, onClose }: SheetProps) {
  const block = useBlock(() => onBlocked(blockedNotice(person.first_name)))
  return (
    <Sheet title={`Block ${person.first_name}?`} onClose={onClose}>
      <div className="grid gap-5">
        <p>
          You disappear for each other everywhere: in discovery, matches and chat. We don’t tell {person.first_name}.
          You can undo this in Settings.
        </p>
        <Failed when={block.isError} />
        <button
          type="button"
          disabled={block.isPending}
          onClick={() => block.mutate(person.id)}
          className={buttonStyles()}
        >
          {block.isPending ? 'Blocking…' : `Block ${person.first_name}`}
        </button>
      </div>
    </Sheet>
  )
}

function EndSheet({ person, matchId, onBlocked, onClose }: SheetProps & { matchId: string }) {
  const end = useEndMatch(() => onBlocked(`Your match with ${person.first_name} has ended.`))
  return (
    <Sheet title="End this match?" onClose={onClose}>
      <div className="grid gap-5">
        <p>The chat closes for you and for {person.first_name}, and you won’t meet here again. This can’t be undone.</p>
        <Failed when={end.isError} />
        <button type="button" disabled={end.isPending} onClick={() => end.mutate(matchId)} className={buttonStyles()}>
          {end.isPending ? 'Ending…' : 'End match'}
        </button>
      </div>
    </Sheet>
  )
}

const limitText = 'You’ve sent many reports today, so we couldn’t save this one. Try again tomorrow.'

function ReportSheet({ person, onBlocked, onClose }: SheetProps) {
  const name = person.first_name
  const [errors, setErrors] = useState<{ reason?: string; details?: string }>({})
  const report = useReport((answer) =>
    onBlocked(
      answer === 'saved'
        ? `Thank you. We’ll read your report about ${name}, and you won’t see each other again.`
        : `You blocked ${name}. ${limitText}`,
    ),
  )

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const reason = form.get('reason') as Reason | null
    const details = (form.get('details') as string).trim()
    const problems = {
      reason: reason ? undefined : 'Choose one.',
      details: reason === 'other' && !details ? 'Tell us in a few words what happened.' : undefined,
    }
    setErrors(problems)
    if (!reason || problems.details) return
    report.mutate({ id: person.id, reason, details, block: form.has('block') })
  }

  if (report.isSuccess) {
    return (
      <Sheet title={report.data === 'saved' ? 'Thank you' : 'Not saved'} onClose={onClose}>
        <div className="grid gap-5">
          <p>{report.data === 'saved' ? `We’ll read your report about ${name}. We don’t tell them.` : limitText}</p>
          <button type="button" onClick={onClose} className={buttonStyles()}>
            Done
          </button>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title={`Report ${name}`} onClose={onClose}>
      <form noValidate onSubmit={submit} className="grid gap-5">
        <ChoiceGroup name="reason" label="What’s wrong?" error={errors.reason}>
          {Object.entries(reasons).map(([value, label]) => (
            <Choice key={value} name="reason" value={value} label={label} />
          ))}
        </ChoiceGroup>
        <TextArea
          label="What happened? (optional)"
          name="details"
          maxLength={1000}
          error={errors.details}
          hint="If you matched, we also get the last 50 messages of your chat. We never tell them who reported."
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" name="block" defaultChecked className="accent-brand-deep size-6 flex-none" />
          Also block {name}
        </label>
        <p className="text-[15px]">In danger right now? Call 112.</p>
        <Failed when={report.isError} />
        <button type="submit" disabled={report.isPending} className={buttonStyles()}>
          {report.isPending ? 'Sending…' : 'Send report'}
        </button>
      </form>
    </Sheet>
  )
}
