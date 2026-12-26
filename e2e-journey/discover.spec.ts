import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { newEmail, photoWithLocation, signIn, sql } from './helpers'

type Options = { name?: string; gender?: string; openTo?: string; flat?: string; tester?: boolean }

/** Signs in through the page, then fills in the profile directly, because journey.spec.ts already tests the forms. */
async function join(
  page: Page,
  {
    name = `Real${Math.floor(Math.random() * 1e9)}`,
    gender = 'man',
    openTo = 'man',
    flat = 'have',
    tester,
  }: Options = {},
) {
  const email = newEmail()
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Let’s start with you' })).toBeVisible()
  sql(`
    create temporary table me as select id from auth.users where email = '${email}';
    insert into public.profiles (id, first_name, gender, occupation, college, completed_at)
      select id, '${name}', '${gender}', 'student', 'Hindu College', now() from me;
    insert into public.profile_private (id, date_of_birth) select id, '2004-03-09' from me;
    insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
      select id, 'late', 'veg', 'no', 'no', 'tidy', 'sometimes', '{Hindi}' from me;
    insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
      select me.id, '${flat}', 'Delhi NCR', array[l.id], 15000, 20000, current_date + 30, '{${openTo}}'
      from me, public.localities l where l.name = 'Sector 62';
    ${tester ? 'insert into private.testers select id from me;' : ''}
  `)
  await page.goto('/discover')
  return email
}

const topCard = (page: Page) => page.locator('[data-top] article')
const topName = async (page: Page) => (await topCard(page).getByRole('heading').innerText()).split(',')[0]!
const button = (page: Page, name: RegExp) => page.getByRole('button', { name })
const nobody = (page: Page) => page.getByRole('heading', { name: 'You’ve met everyone for now' })

test.beforeAll(() => {
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
})

test('goes through everyone once, and nobody comes back', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  await join(page, { tester: true })
  await expect(topCard(page)).toBeVisible()

  const met: string[] = []
  while (!(await nobody(page).isVisible())) {
    const name = await topName(page)
    // Tests running at the same time add real members, so only samples are counted.
    if (await topCard(page).getByText('Sample').isVisible()) met.push(name)
    await button(page, met.length % 2 ? /^Send .* a key$/ : /^Skip /).click()
    await expect(page.getByRole('status')).toContainText(name)
    await expect(topCard(page).getByRole('heading', { name: new RegExp(`^${name},`) })).toHaveCount(0)
    await expect(topCard(page).or(nobody(page))).toBeVisible()
    if (met.length === 3) {
      // A refresh in the middle keeps every decision.
      await page.waitForLoadState('networkidle')
      await page.reload()
      await expect(topCard(page)).toBeVisible()
    }
  }
  expect(met.length).toBe(14)
  expect(new Set(met).size).toBe(14)
  await page.reload()
  await expect(nobody(page)).toBeVisible()

  await button(page, /bring the sample people back/).click()
  await expect(topCard(page)).toBeVisible()
  expect(problems).toEqual([])
})

test('swiping by hand: right sends a key, left skips, a small pull does nothing', async ({ page }) => {
  await join(page, { tester: true })
  const pull = async (distance: number) => {
    await topCard(page).hover()
    const box = (await topCard(page).boundingBox())!
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + distance, y, { steps: 12 })
    await page.waitForTimeout(120)
    await page.mouse.up()
  }
  await expect(topCard(page)).toBeVisible()
  await page.waitForTimeout(900) // the deck is still arriving
  const first = await topName(page)
  await pull(50)
  await page.waitForTimeout(400)
  expect(await topName(page)).toBe(first)
  await pull(180)
  await expect(page.getByRole('status')).toContainText(`Key sent to ${first}`)
  await page.waitForTimeout(900)
  const second = await topName(page)
  expect(second).not.toBe(first)
  await pull(-180)
  await expect(page.getByRole('status')).toContainText(`You skipped ${second}`)
  await page.waitForTimeout(600)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('status')).toContainText('Key sent to')
})

test('filters change who shows up and are remembered', async ({ page }) => {
  await join(page, { tester: true, flat: 'need' })
  await button(page, /^Filters/).click()
  await page.getByLabel('Working').check()
  await page.getByLabel('Vegetarian, Jain or vegan').check()
  await page.getByLabel('Age up to').fill('24')
  await button(page, /Show people/).click()
  // Kabir (24) and Pranav (23) are the only working vegetarians up to 24.
  await expect(button(page, /^Filters, 3 on/)).toBeVisible()
  const names = [await topName(page)]
  await button(page, /^Skip /).click()
  await expect(topCard(page).getByRole('heading', { name: new RegExp(names[0]!) })).toHaveCount(0)
  names.push(await topName(page))
  expect(names.sort()).toEqual(['Kabir', 'Pranav'])
  await button(page, /^Skip /).click()
  await expect(page.getByRole('heading', { name: 'Nobody left with these filters' })).toBeVisible()
  await page.reload()
  await expect(button(page, /^Filters, 3 on/)).toBeVisible()
  await button(page, /Clear all filters/).click()
  await expect(topCard(page)).toBeVisible()
  await expect(button(page, /^Filters$/)).toBeVisible()
})

test('a super key arrives with its note, and there is one a day', async ({ page, browser }) => {
  const sender = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await sender.newPage()
  // Nobody else in this test database is non-binary, so these two only see each other.
  const name = `Kiran${Date.now() % 100000}`
  await join(page, { name, gender: 'other', openTo: 'woman' })
  await join(other, { name: `Tara${Date.now() % 100000}`, gender: 'woman', openTo: 'other', flat: 'need' })
  await button(other, /a super key$/).waitFor()
  while ((await topName(other)) !== name) {
    await button(other, /^Skip /).click()
    await other.waitForTimeout(500)
  }
  await button(other, /a super key$/).click()
  await other.getByLabel('Add a note').fill('Same college! Chai?')
  await button(other, /Send super key/).click()
  await expect(other.getByRole('status')).toContainText('Super key sent to')

  await page.reload()
  await expect(topCard(page)).toContainText('sent you a super key')
  await expect(topCard(page)).toContainText('Same college! Chai?')
  await sender.close()
})

test('the second super key of the day is refused', async ({ page }) => {
  await join(page, { tester: true })
  await button(page, /a super key$/).click()
  await button(page, /Send super key/).click()
  await expect(page.getByRole('status')).toContainText('Super key sent to')
  await page.waitForLoadState('networkidle')
  await button(page, /a super key$/).click()
  await expect(page.getByRole('status')).toContainText('You’ve used today’s super key')
})

test('someone comes back when a swipe can’t be saved', async ({ page, context }) => {
  await join(page, { tester: true })
  const name = await topName(page)
  await context.setOffline(true)
  await button(page, /^Send .* a key$/).click()
  await expect(page.getByRole('status')).toContainText(`${name} is back`, { timeout: 20_000 })
  expect(await topName(page)).toBe(name)
  await context.setOffline(false)
  await button(page, /^Send .* a key$/).click()
  await expect(topCard(page).getByRole('heading', { name: new RegExp(`^${name},`) })).toHaveCount(0)
})

test('ordinary members never see sample people, but do see each other’s photos', async ({ page, browser }) => {
  const name = `Noor${Date.now() % 100000}`
  await join(page, { name, gender: 'other', openTo: 'other' })
  await expect(page.getByText('Sample')).toHaveCount(0)
  await page.goto('/profile/edit/photo')
  await page.getByLabel('Choose a photo').setInputFiles(await photoWithLocation(page, '#336699'))
  await expect(page.getByAltText('Your profile photo')).toBeVisible()

  const elsewhere = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await elsewhere.newPage()
  await join(other, { gender: 'other', openTo: 'other', flat: 'need' })
  while ((await topName(other)) !== name) {
    await button(other, /^Skip /).click()
    await other.waitForTimeout(500)
  }
  const photo = topCard(other).locator('img')
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await elsewhere.close()
})

test('says why two people match, and nothing sticks out sideways', async ({ page }) => {
  await join(page, { tester: true })
  await expect(topCard(page)).toBeVisible()
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await topCard(page)
      .getByRole('button', { name: /See why/ })
      .click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByText('What fits')).toBeVisible()
    await expect(sheet.getByText('Lifestyle', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(width)
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
  }
})
