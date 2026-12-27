import { site } from '../config/site'
import { allow, refuse } from './analytics'
import { useConsent } from './consent'

/** The answer from the banner, to change at any time. */
export function AnalyticsChoice() {
  const isOn = useConsent((state) => state.answer === 'yes')
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={isOn}
        onChange={(event) => (event.target.checked ? allow() : refuse())}
        className="accent-brand-deep mt-0.5 size-6 flex-none"
      />
      <span>
        <b>Share how I use {site.name} on this device</b>
        <span className="text-soft block text-[15px]">
          It helps us make the app better. Never your name, photo, answers or messages.
        </span>
      </span>
    </label>
  )
}
