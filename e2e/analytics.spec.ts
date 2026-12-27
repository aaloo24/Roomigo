import { gunzipSync } from 'node:zlib'
import { expect, test, type Page } from '@playwright/test'

type Sent = { event: string; properties: Record<string, unknown> }

/** Stands in for the three services, and writes down what reaches them. */
async function watch(page: Page) {
  const seen = { events: [] as Sent[], raw: '', hosts: new Set<string>(), problems: [] as string[] }
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) seen.problems.push(message.text())
  })
  page.on('pageerror', (error) => seen.problems.push(error.message))
  // PostHog ignores browsers that say they are run by a program.
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { value: false }))
  await page.route(/^https:/, async (route) => {
    const request = route.request()
    const { hostname } = new URL(request.url())
    if (hostname.endsWith('supabase.co')) return route.abort()
    seen.hosts.add(hostname)
    seen.raw += request.url()
    const body = request.postDataBuffer()
    if (hostname.endsWith('posthog.com') && body) {
      const text = (body[0] === 0x1f ? gunzipSync(body) : body).toString()
      seen.raw += text
      const parsed = JSON.parse(text) as Sent | Sent[] | { batch: Sent[] }
      seen.events.push(...(Array.isArray(parsed) ? parsed : 'batch' in parsed ? parsed.batch : [parsed]))
    }
    return route.fulfill({
      status: 200,
      contentType: hostname.endsWith('posthog.com') ? 'application/json' : 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: hostname.endsWith('posthog.com') ? '{"status":1}' : '',
    })
  })
  return seen
}
const names = (seen: { events: Sent[] }) => seen.events.map((one) => one.event)
const question = (page: Page) => page.getByRole('region', { name: 'Analytics' })

test('nothing is measured before an answer, or after a no', async ({ page, context }) => {
  const seen = await watch(page)
  await page.goto('/')
  await expect(question(page)).toBeVisible()
  await page.waitForTimeout(1500)
  expect([...seen.hosts]).toEqual([])
  await page.getByRole('button', { name: 'No thanks' }).click()
  await expect(question(page)).toHaveCount(0)
  await page.reload()
  await page.locator('.copy').getByRole('link', { name: 'Get Started' }).click()
  await page.waitForTimeout(1500)
  await expect(question(page)).toHaveCount(0)
  expect([...seen.hosts]).toEqual([])
  expect((await context.cookies()).length).toBe(0)
})

test('after a yes, all three get their part, and no address, title or code', async ({ page }) => {
  const seen = await watch(page)
  await page.goto('/?utm_source=insta&code=one-time-secret')
  await page.getByRole('button', { name: 'Allow' }).click()
  await page.locator('.copy').getByRole('link', { name: 'Get Started' }).click()
  await expect.poll(() => names(seen), { timeout: 15_000 }).toEqual(['landing_page_viewed', 'cta_clicked'])
  expect(seen.events[1]!.properties).toMatchObject({ cta: 'hero_get_started', token: 'phc_test' })
  for (const { properties } of seen.events) {
    expect(Object.keys(properties).filter((key) => /url|path|title|referrer|screen|host/i.test(key))).toEqual([])
  }
  expect(seen.raw).not.toContain('one-time-secret')
  expect([...seen.hosts]).toContain('www.googletagmanager.com')
  const google = await page.evaluate(() => JSON.stringify(window.dataLayer!.map((one) => [...(one as unknown[])])))
  expect(google).toContain('/signin')
  expect(google).toContain('utm_source=insta')
  expect(google).not.toContain('one-time-secret')
  expect(google.match(/"page_view"/g)).toHaveLength(2)

  // The answer is remembered. Without a code in the address, the recording starts too.
  await page.goto('/')
  await expect.poll(() => [...seen.hosts]).toContain('www.clarity.ms')
  await expect(question(page)).toHaveCount(0)
  await expect.poll(() => names(seen), { timeout: 15_000 }).toHaveLength(3)
  expect(seen.problems).toEqual([])
})

test('the recording never goes past the sign-in', async ({ page }) => {
  await watch(page)
  await page.addInitScript(() => localStorage.setItem('analytics', 'yes'))
  await page.goto('/')
  await expect.poll(() => page.evaluate(() => 'clarity' in window)).toBe(true)
  await page.getByRole('link', { name: 'Terms of use' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible()
  expect(await page.evaluate(() => 'clarity' in window)).toBe(true)
  const loaded = page.waitForEvent('load')
  await page.evaluate(() => {
    history.pushState({}, '', '/goodbye')
    dispatchEvent(new PopStateEvent('popstate', { state: {} }))
  })
  await loaded
  await expect(page).toHaveURL(/\/goodbye$/)
  expect(await page.evaluate(() => 'clarity' in window)).toBe(false)
})

test('someone can change their mind, and what was stored is removed', async ({ page, context }) => {
  await watch(page)
  await page.goto('/privacy')
  const choice = page.getByRole('checkbox', { name: /Share how I use/ })
  await expect(choice).not.toBeChecked()
  await choice.check()
  await expect
    .poll(() => page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('ph_'))))
    .toBe(true)
  await context.addCookies([{ name: '_ga', value: '1', domain: 'localhost', path: '/' }])
  const loaded = page.waitForEvent('load')
  await choice.click()
  await loaded
  await expect(choice).not.toBeChecked()
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key !== 'analytics'))).toEqual([])
  expect(await context.cookies()).toEqual([])
})

test('a browser that refuses for every site is not asked', async ({ page }) => {
  const seen = await watch(page)
  await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }))
  await page.goto('/')
  await page.waitForTimeout(1000)
  await expect(question(page)).toHaveCount(0)
  expect([...seen.hosts]).toEqual([])
})
