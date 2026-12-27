import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import type { HtmlTagDescriptor, Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import { site } from './src/config/site.ts'

// Fills the page title, link preview and app name from the one place that holds the product name.
const siteText: Plugin = {
  name: 'site-text',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { server }) => ({
      html: html
        .replaceAll('{{title}}', `${site.name} | ${site.tagline}`)
        .replaceAll('{{name}}', site.name)
        .replaceAll('{{description}}', site.description),
      tags: server ? [] : headTags().map((tag) => ({ ...tag, injectTo: 'head' as const })),
    }),
  },
  generateBundle() {
    if (this.environment.name !== 'client') return
    this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifest) })
  },
}

// Lets people add the app to their home screen.
const manifest = {
  name: site.name,
  short_name: site.name,
  description: site.description,
  start_url: '/discover',
  scope: '/',
  display: 'standalone',
  background_color: '#fff9f8',
  theme_color: '#fddccb',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}

function headTags(): HtmlTagDescriptor[] {
  const tags: HtmlTagDescriptor[] = [{ tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' } }]
  // Link previews need a full address. Vercel sets this one while it builds.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (host) {
    const image = `https://${host}/link-preview.jpg`
    tags.push(
      { tag: 'meta', attrs: { property: 'og:url', content: `https://${host}/` } },
      { tag: 'meta', attrs: { property: 'og:image', content: image } },
      { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
      { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    )
  }
  return tags
}

// The same headers as on Vercel, so "npm run preview" shows what they block.
const [everywhere] = (JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig).headers
type VercelConfig = { headers: [{ headers: { key: string; value: string }[] }] }

export default defineConfig({
  plugins: [react(), tailwindcss(), siteText],
  server: { port: 5173, strictPort: true },
  preview: {
    port: 4173,
    strictPort: true,
    headers: Object.fromEntries(everywhere.headers.map(({ key, value }) => [key, value])),
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-journey/**'],
  },
})
