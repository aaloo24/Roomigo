import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { join, sql } from './helpers'

const button = (page: Page, name: RegExp | string) => page.getByRole('button', { name })
const uniqueName = (name: string) => `${name}${Math.floor(Math.random() * 1e9)}`

/** An empty map instead of the real one, so the tests don't depend on another service. */
async function plainMap(page: Page) {
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.fulfill({
      json: { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: {} }] },
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
}

async function takeQuiz(page: Page, option: 1 | 2 | 3) {
  await page.goto('/quiz')
  for (let number = 1; number <= 9; number++) {
    await expect(page.getByText(`Question ${number} of 9`)).toBeVisible()
    const heading = page.getByRole('heading', { level: 1 })
    const question = await heading.textContent()
    await page
      .locator('section li button')
      .nth(option - 1)
      .click()
    if (number < 9) await expect(heading).not.toHaveText(question!)
  }
  await expect(page.getByRole('heading', { name: 'This is how you live' })).toBeVisible()
}

test('two people take the quiz and see what it means for them', async ({ page, browser }) => {
  const [me, them] = [uniqueName('Omar'), uniqueName('Sahil')]
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  await join(page, { name: me, flat: 'have' })
  await join(other, { name: them, flat: 'need' })
  sql(`insert into public.favorites (owner_id, person_id) select a.id, b.id from public.profiles a, public.profiles b
    where a.first_name = '${me}' and b.first_name = '${them}'`)
  const details = page.getByRole('dialog', { name: `You and ${them}` })
  const open = async () => {
    await page.goto('/saved')
    await page
      .getByRole('button', { name: new RegExp(`${them}, 22`) })
      .first()
      .click()
  }

  await open()
  await expect(details.getByText('Daily rhythm')).toBeVisible()
  await expect(details.getByText('100%').first()).toBeVisible()
  await details.getByRole('link', { name: 'Take the quiz' }).click()
  await takeQuiz(page, 1)
  await expect(page.getByText('Early bird, quiet home, happy to share')).toBeVisible()
  await open()
  await expect(details.getByText('hasn’t taken the roommate quiz yet')).toBeVisible()

  await takeQuiz(other, 3)
  await expect(other.getByText('Night owl, lively home, own space')).toBeVisible()
  await open()
  await expect(details.getByText('One of you is asleep long before the other')).toBeVisible()
  await expect(details.getByText('Likes a lively home')).toBeVisible()
  await expect(details.getByText('100%match')).toHaveCount(0)

  // Changing one's mind, and taking the answers back.
  await page.goto('/profile')
  await page.getByRole('link', { name: 'See more' }).click()
  await button(page, 'Change answers').click()
  await button(page, 'Keep my old answers').click()
  await button(page, 'Remove my answers').click()
  await button(page, 'Yes, remove them').click()
  await expect(page.getByText('Question 1 of 9')).toBeVisible()
  await context.close()
})

test('a room gets a pin, and someone sees it on the map with the distance', async ({ page, browser }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  const owner = uniqueName('Omar')
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  await plainMap(page)
  await plainMap(other)
  await join(page, { name: owner })
  await join(other, { flat: 'need' })

  await page.goto('/rooms/new')
  await page.getByLabel('Title').fill(`Pinned room ${owner}`)
  await button(page, 'Add a pin').click()
  await button(page, 'Use this spot').click()
  await expect(page.getByText('Pin added in Sector 62')).toBeVisible()
  await page.getByLabel('Own room').check()
  await page.getByRole('group', { name: 'How many people live there' }).getByLabel('3', { exact: true }).check()
  await button(page, 'Publish').click()
  await expect(page.getByText('It’s live.')).toBeVisible()
  const id = sql(`select r.id from public.room_listings r join public.profiles p on p.id = r.owner_id
    where p.first_name = '${owner}' and r.lat is not null`)
  expect(id).not.toBe('')

  await other.goto('/rooms?sort=new')
  await button(other, 'How far from college or work?').click()
  await other.getByLabel('College, office or metro station').fill('amity')
  await button(other, /^Amity/)
    .first()
    .click()
  await expect(button(other, /Distance from Amity/)).toBeVisible()
  await expect(other.getByText(/About \d+ km from Amity/).first()).toBeVisible()

  await button(other, 'Show on the map').click()
  await expect(other.getByRole('region', { name: /Map with/ })).toBeVisible()
  await other.locator('button.map-pin').first().click()
  await other.goto(`/rooms/${id}`)
  const where = other.getByRole('region', { name: 'Where it is' })
  await where.scrollIntoViewIfNeeded()
  await expect(where.getByText('somewhere inside the circle')).toBeVisible()
  await expect(where.getByText(/Less than 1 km|About \d+ km/).first()).toBeVisible()
  await expect(where.locator('.maplibregl-canvas')).toBeVisible()
  expect(problems).toEqual([])
  await context.close()
})

test('nothing on the new screens sticks out sideways', async ({ page }) => {
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  sql(readFileSync('supabase/demo/rooms.sql', 'utf8'))
  await plainMap(page)
  await join(page, { tester: true, openTo: 'man,woman', flat: 'need' })
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/quiz', '/profile', '/rooms?view=map', '/rooms/5a3b1e00-0000-4000-9000-000000000002']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      const wide = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(wide, `${path} at ${width}px`).toBeLessThanOrEqual(width)
    }
  }
})
