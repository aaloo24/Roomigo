import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Never reach a real database from a test.
  await page.route('https://*.supabase.co/**', (route) => route.abort())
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
