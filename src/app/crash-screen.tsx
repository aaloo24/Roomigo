import { Component, type ReactNode } from 'react'
import { buttonStyles } from '../components/button-styles'
import { Contact } from '../components/contact'

/** Without this, one mistake while drawing a screen would leave the whole page white. */
export class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <main role="alert" className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
        <h1 className="text-3xl">Something went wrong</h1>
        <p>
          Your answers and messages that were saved are safe. <Contact before="If this keeps happening, write to" />
        </p>
        <button type="button" onClick={() => window.location.reload()} className={buttonStyles()}>
          Load the page again
        </button>
      </main>
    )
  }
}
