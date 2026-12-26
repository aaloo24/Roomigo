const KEY = 'reloaded-at'

/**
 * A new version replaces the files of the old one, so a tab that was open during the change can't load its next screen.
 * Loading the page again fixes that. At most once a minute, so a file that is really missing can't cause a loop.
 */
export function reloadAfterDeploy() {
  window.addEventListener('vite:preloadError', (event) => {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return
    event.preventDefault()
    sessionStorage.setItem(KEY, String(Date.now()))
    window.location.reload()
  })
}
