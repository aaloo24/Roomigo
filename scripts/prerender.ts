// Runs after the build. Puts the landing page's text into index.html, so search engines and link previews can read it
// without running JavaScript. All other addresses get app.html, which starts empty (vercel.json).
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const server = 'dist/server'
const { landingHtml } = (await import(pathToFileURL(`${server}/prerender.js`).href)) as { landingHtml: () => string }
const empty = '<div id="root"></div>'
const page = readFileSync('dist/index.html', 'utf8')
if (!page.includes(empty)) throw new Error('dist/index.html has no empty root to fill')

copyFileSync('dist/index.html', 'dist/app.html')
writeFileSync(
  'dist/index.html',
  page.replace(empty, () => `<div id="root">${landingHtml()}</div>`),
)
rmSync(server, { recursive: true })
