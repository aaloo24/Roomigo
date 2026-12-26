import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import { site } from './src/config/site.ts'

// Fills the page title and link preview text from the one place that holds the product name.
const siteText: Plugin = {
  name: 'site-text',
  transformIndexHtml: (html) =>
    html
      .replaceAll('{{title}}', `${site.name} | ${site.tagline}`)
      .replaceAll('{{name}}', site.name)
      .replaceAll('{{description}}', site.description),
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteText],
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-journey/**'],
  },
})
