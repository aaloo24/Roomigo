import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { App } from './app'

/** The landing page as HTML. Runs only while building, see scripts/prerender.ts. */
export const landingHtml = () =>
  renderToString(<App router={(routes) => <StaticRouter location="/">{routes}</StaticRouter>} />)
