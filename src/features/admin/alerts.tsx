import { useState, type FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { TextField } from '../../components/form'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'
import type { Alert, Metric } from './api'
import { count, judge, percent } from './numbers'
import { useSaveRules } from './queries'

const names: Record<Metric, { title: string; low: string; whole: string }> = {
  onboarding: {
    title: 'Finished profiles',
    low: 'Many people stop before their profile is finished.',
    whole: 'people who joined',
  },
  match: { title: 'Match rate', low: 'Few people who send a key get a match.', whole: 'people who sent a key' },
  chat: { title: 'Chat rate', low: 'Many matches never say hello.', whole: 'matches' },
}

/** Warns when a rate is below its limit. Always about the last 30 days. */
export function Alerts({ alerts }: { alerts: Alert[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const low = alerts.filter((alert) => judge(alert) === 'low')
  const few = alerts.filter((alert) => judge(alert) === 'few')
  return (
    <section aria-label="Alerts" className="grid gap-3">
      {low.map((alert) => (
        <p key={alert.metric} className="flex items-start gap-3 rounded-[22px] bg-[#fde8e8] p-5 text-[#7f1d1d]">
          <Icon name="flag" className="mt-0.5 size-5" />
          <span>
            <b>
              {names[alert.metric].title}: {percent(alert.part ?? 0, alert.whole ?? 0)}, below {alert.lowest}%.
            </b>{' '}
            {names[alert.metric].low} {count(alert.part ?? 0)} of {count(alert.whole ?? 0)} {names[alert.metric].whole}{' '}
            in the last 30 days.
          </span>
        </p>
      ))}
      <p className="text-soft flex flex-wrap items-center gap-x-3 text-[15px]">
        <span>
          {!low.length && (few.length ? 'No alerts.' : 'No alerts. Every rate is above its limit.')}
          {few.length > 0 &&
            ` Not enough people yet to judge: ${few.map((alert) => names[alert.metric].title.toLowerCase()).join(', ')}.`}
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="text-ink min-h-11 cursor-pointer font-bold underline"
        >
          Change alert limits
        </button>
      </p>
      {isOpen && <LimitsSheet alerts={alerts} onClose={() => setIsOpen(false)} />}
    </section>
  )
}

const isWhole = (text: string, from: number, to: number) =>
  /^\d+$/.test(text) && Number(text) >= from && Number(text) <= to

function LimitsSheet({ alerts, onClose }: { alerts: Alert[]; onClose: () => void }) {
  const save = useSaveRules(onClose)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (name: string) => (form.get(name) as string).trim()
    const problems = Object.fromEntries(
      alerts.flatMap(({ metric }) => [
        [`${metric}-lowest`, isWhole(read(`${metric}-lowest`), 0, 100) ? undefined : 'Enter 0 to 100'],
        [`${metric}-few`, isWhole(read(`${metric}-few`), 1, 100_000) ? undefined : 'Enter 1 or more'],
      ]),
    )
    setErrors(problems)
    if (Object.values(problems).some(Boolean)) return
    save.mutate(
      alerts.map(({ metric }) => ({
        metric,
        lowest: Number(read(`${metric}-lowest`)),
        few: Number(read(`${metric}-few`)),
      })),
    )
  }

  return (
    <Sheet title="Alert limits" onClose={onClose}>
      <form noValidate onSubmit={submit} className="grid gap-6">
        <p>
          An alert shows when a rate falls below its limit. Small groups are left out, because two people say little
          about everyone.
        </p>
        {alerts.map(({ metric, lowest, few }) => (
          <fieldset key={metric} className="min-w-0">
            <legend className="mb-2 text-lg font-extrabold">{names[metric].title}</legend>
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Warn below (%)"
                name={`${metric}-lowest`}
                inputMode="numeric"
                defaultValue={lowest}
                error={errors[`${metric}-lowest`]}
              />
              <TextField
                label={metric === 'chat' ? 'From (matches)' : 'From (people)'}
                name={`${metric}-few`}
                inputMode="numeric"
                defaultValue={few}
                error={errors[`${metric}-few`]}
              />
            </div>
          </fieldset>
        ))}
        <Failed when={save.isError} />
        <button type="submit" disabled={save.isPending} className={buttonStyles()}>
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Sheet>
  )
}
