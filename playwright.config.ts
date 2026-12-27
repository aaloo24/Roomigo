import { defineConfig, devices } from '@playwright/test'

// Tests the production build with the headers it gets on Vercel.
export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH }, // unset: Playwright's own browser
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: 'https://test.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'test-key',
      VITE_CONTACT_EMAIL: 'hello@example.com',
      VITE_POSTHOG_KEY: 'phc_test',
      VITE_GA_ID: 'G-TEST',
      VITE_CLARITY_ID: 'claritytest',
    },
  },
})
