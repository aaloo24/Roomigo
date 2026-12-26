import { defineConfig, devices } from '@playwright/test'

// The whole sign-up journey against a real copy of Supabase on this computer. Start that first: npx supabase start
export default defineConfig({
  testDir: 'e2e-journey',
  fullyParallel: true,
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:5174',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH }, // unset: Playwright's own browser
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run dev -- --port 5174',
    url: 'http://localhost:5174',
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      // The same public key on every computer that runs the local copy. It opens nothing else.
      VITE_SUPABASE_ANON_KEY: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
    },
  },
})
