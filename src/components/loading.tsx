import { Icon } from './icon'

export function Loading() {
  return (
    <div role="status" className="grid min-h-dvh place-content-center">
      <Icon name="key" className="text-brand size-12 motion-safe:animate-pulse" />
      <span className="sr-only">Loading</span>
    </div>
  )
}
