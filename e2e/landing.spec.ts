import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Never reach a real database from a test.
  await page.route('https://*.supabase.co/**', (route) => route.abort())
  // Already answered, so the question about analytics isn't in the way. analytics.spec.ts tests it.
  await page.addInitScript(() => localStorage.setItem('analytics', 'no'))
})

test('Get Started opens sign-in, and a closed page asks to sign in first', async ({ page }) => {
  await page.goto('/')
  await page.locator('.copy').getByRole('link', { name: 'Get Started' }).click()
  await expect(page.getByRole('button', { name: 'Email me a code' })).toBeVisible()
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/signin$/)
})

test('a visitor joins the waitlist', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('https://*.supabase.co/rest/v1/rpc/join_waitlist', (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().postDataJSON())
    return route.fulfill({
      status: 204,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
    })
  })
  await page.goto('/#waitlist')
  await page.getByLabel('Email').fill('Asha@example.com')
  await page.getByRole('button', { name: 'Join the waitlist' }).click()
  await expect(page.getByText('You’re on the list!')).toBeVisible()
  expect(sent).toEqual([{ p_email: 'asha@example.com', p_city: 'Delhi NCR' }])
})

test('a failed save shows an error and keeps the email', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Email').fill('asha@example.com')
  await page.getByRole('button', { name: 'Join the waitlist' }).click()
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByLabel('Email')).toHaveValue('asha@example.com')
})

test('sample cards can be thrown by hand and by button', async ({ page }) => {
  await page.goto('/#explore')
  const card = page.locator('article:not([aria-hidden=true])')
  await card.scrollIntoViewIfNeeded()
  await expect(card).toContainText('Shweta')
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 200)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + 200, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByText('You sent Shweta a key')).toBeVisible()
  await page.getByRole('button', { name: 'Skip Rohit' }).click()
  await expect(page.getByText('You skipped Rohit')).toBeVisible()
  await expect(page.locator('article')).toHaveCount(2)
})

test('nothing sticks out sideways', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    expect(await page.evaluate(() => document.body.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(width)
    await expect(page.locator('.land-nav').getByRole('link', { name: 'Get Started' })).toBeInViewport({ ratio: 1 })
  }
})

test('an unknown address shows a way home', async ({ page }) => {
  await page.goto('/nope')
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Perfect Roommate')
})

test('the landing page is readable without JavaScript', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Perfect Roommate')
  await expect(page.locator('#faq')).toContainText('What do you do with my email?')
})

test('starts from the ready-made page without a mismatch, and nothing is blocked by the security headers', async ({
  page,
}) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (/Content Security Policy|hydrat/i.test(message.text())) problems.push(message.text())
  })
  const response = await page.goto('/')
  expect(response!.headers()['content-security-policy']).toContain("default-src 'self'")
  await expect(page.locator('.art.live')).toBeVisible({ timeout: 20_000 }) // the 3D scene runs
  await page.goto('/signin')
  await expect(page.getByRole('button', { name: 'Email me a code' })).toBeVisible()
  expect(problems).toEqual([])
})

test('the terms and the privacy page open from the footer, with a title and a contact address', async ({ page }) => {
  for (const name of ['Terms of use', 'How we use your information']) {
    await page.goto('/')
    await page.locator('footer').getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page).toHaveTitle(`${name} | Roomigo`)
    await expect(page.locator('main').getByRole('link', { name: 'hello@example.com' })).toBeVisible()
  }
})

test('the app can be added to a home screen', async ({ page }) => {
  await page.goto('/')
  const address = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifest = (await (await page.request.get(address!)).json()) as { name: string; icons: { src: string }[] }
  expect(manifest.name).toBe('Roomigo')
  for (const { src } of manifest.icons) {
    expect((await page.request.get(src)).headers()['content-type']).toBe('image/png')
  }
})
