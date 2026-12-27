import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '../styles/index.css'
import { App } from './app'
import { reloadAfterDeploy } from './reload-after-deploy'

reloadAfterDeploy()

const root = document.getElementById('root')!
const app = <App router={(routes) => <BrowserRouter>{routes}</BrowserRouter>} />

// The build puts the landing page into index.html (scripts/prerender.ts). Everywhere else the page starts empty.
if (root.hasChildNodes() && window.location.pathname === '/') {
  hydrateRoot(root, app)
} else {
  root.replaceChildren()
  createRoot(root).render(app)
}
