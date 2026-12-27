import { buttonStyles } from './button-styles'

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <main role="alert" className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
      <h1 className="text-3xl">We couldn’t load this</h1>
      <p>Check your internet connection and try again.</p>
      <button type="button" onClick={onRetry} className={buttonStyles()}>
        Try again
      </button>
    </main>
  )
}
