import { Link } from 'react-router'
import { buttonStyles } from '../components/button-styles'

export function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
      <h1 className="text-4xl">Nobody lives here</h1>
      <p>This page doesn’t exist, or it has moved.</p>
      <Link to="/" className={buttonStyles()}>
        Go to the home page
      </Link>
    </main>
  )
}
