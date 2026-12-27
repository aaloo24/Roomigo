import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { join, photoWithLocation, sql } from './helpers'

const button = (page: Page, name: RegExp | string) => page.getByRole('button', { name })
const idOf = (name: string) => sql(`select id from public.profiles where first_name = '${name}'`)
const uniqueName = (name: string) => `${name}${Math.floor(Math.random() * 1e9)}`
const samples = () => {
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  sql(readFileSync('supabase/demo/rooms.sql', 'utf8'))
}

test('publishes a room with photos, someone asks, and yes makes a match', async ({ page, browser }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  const [owner, seeker] = [uniqueName('Omar'), uniqueName('Sahil')]
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  await join(page, { name: owner })
  // Both have a flat, so the deck would never bring them together.
  await join(other, { name: seeker })

  await page.getByRole('navigation', { name: 'Discover' }).getByRole('link', { name: 'Rooms' }).click()
  await page.getByRole('link', { name: 'Post', exact: true }).click()
  const title = `Terrace room ${owner}`
  await expect(page.getByLabel('I have a flat and need a roommate')).toBeChecked()
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByText('Use at least 5 characters')).toBeVisible()
  await page.getByLabel('Title').fill(title)
  await page
    .getByLabel('Choose photos of the room')
    .setInputFiles([
      await photoWithLocation(page, '#336699'),
      { ...(await photoWithLocation(page, '#993366')), name: 'two.jpg' },
    ])
  await expect(page.getByRole('img', { name: 'Photo 2' })).toBeVisible()
  await button(page, 'Use photo 2 as cover').click()
  await page.getByLabel('Own room').check()
  await page.getByRole('group', { name: 'How many people live there' }).getByLabel('3', { exact: true }).check()
  await page.getByLabel('Deposit').fill('30,000')
  await page.getByLabel('Wi-Fi').check()
  await page.getByLabel('Tell people more').fill('Bright and quiet')
  await button(page, 'Publish').click()
  await expect(page.getByText('It’s live.')).toBeVisible()
  const folder = `name like '${idOf(owner)}/%' and bucket_id = 'room-photos'`
  expect(sql(`select count(*) from storage.objects where ${folder}`)).toBe('2')

  await other.goto('/rooms?sort=new')
  await other.getByRole('link', { name: new RegExp(title) }).click()
  await expect(other.getByRole('heading', { name: title })).toBeVisible()
  await expect(other.getByRole('img', { name: 'Photo 1' })).toBeVisible()
  await expect(other.getByText('₹30,000')).toBeVisible()
  await button(other, `Save ${title}`).click()
  await expect(other.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible()
  await button(other, 'I’m interested').filter({ visible: true }).click()
  await other.getByLabel('Add a note').fill('Can I see it on Sunday?')
  await button(other, 'Send').click()
  await expect(other.getByRole('status').filter({ hasText: 'Sent. If' })).toBeVisible()

  // It reaches the owner's open page by itself.
  await expect(page.getByText('Can I see it on Sunday?')).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: new RegExp(`${seeker}, 22`) }).click()
  await expect(page.getByRole('dialog', { name: `You and ${seeker}` }).getByText('Lifestyle')).toBeVisible()
  await button(page, 'Close').click()
  await button(page, 'Say yes and chat').click()
  await expect(page.getByRole('heading', { name: 'It’s a Match!' })).toBeVisible()
  await button(page, 'Start Chat').click()
  await expect(page.getByRole('heading', { name: seeker, level: 1 })).toBeVisible()
  await expect(other.getByRole('link', { name: 'Chat' }).filter({ visible: true }).last()).toBeVisible({
    timeout: 5000,
  })

  // Changing it: one photo less, and it is gone from the storage.
  await page.goto('/rooms/mine')
  await page.getByRole('link', { name: `Edit ${title}` }).click()
  await button(page, 'Remove photo 1').click()
  await page.getByLabel('Rent each month').fill('17500')
  await button(page, 'Save').click()
  await expect(page.getByText('₹17,500')).toBeVisible()
  await expect(async () => expect(sql(`select count(*) from storage.objects where ${folder}`)).toBe('1')).toPass()

  await other.goto('/saved?show=rooms')
  await expect(other.getByRole('link', { name: new RegExp(title) })).toBeVisible()
  await button(page, 'Hide').click()
  await expect(page.getByText('Hidden. Nobody new')).toBeVisible()
  await other.reload()
  await expect(other.getByText('1 room you saved isn’t available')).toBeVisible()
  await other.goto(`/rooms/${sql(`select id from public.room_listings where owner_id = '${idOf(owner)}'`)}`)
  await expect(other.getByRole('heading', { name: 'This isn’t here any more' })).toBeVisible()
  await button(page, 'Show again').click()
  await expect(page.getByText('It’s live again.')).toBeVisible()
  await button(page, 'Delete').click()
  await page.getByRole('dialog', { name: 'Delete this?' }).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('heading', { name: 'Nothing posted yet' })).toBeVisible()
  await expect(async () => expect(sql(`select count(*) from storage.objects where ${folder}`)).toBe('0')).toPass()
  expect(problems).toEqual([])
  await context.close()
})

test('a tester sees sample rooms, filters them, and sample people ask about a new one', async ({ page }) => {
  samples()
  await join(page, { tester: true, openTo: 'man,woman', flat: 'need' })
  await page.goto('/rooms')
  await expect(page.getByRole('link', { name: /Calm 2 BHK/ })).toBeVisible()
  await button(page, 'People who need one').click()
  await expect(page.getByRole('link', { name: /Quiet engineer/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Calm 2 BHK/ })).toHaveCount(0)
  await button(page, 'Rooms').click()
  await button(page, 'Filters').click()
  await page.getByLabel('Rent up to').fill('15,000')
  await page.getByLabel('Cook', { exact: true }).check()
  await button(page, 'Show rooms').click()
  await expect(button(page, 'Filters, 2 on')).toBeVisible()
  await expect(page.getByRole('link', { name: /Room share in Saket/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Bright room/ })).toHaveCount(0)
  // Back from a room keeps the filters.
  await page.getByRole('link', { name: /Room share in Saket/ }).click()
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(button(page, 'Filters, 2 on')).toBeVisible()

  await page.goto('/rooms/new')
  await page.getByLabel('Let’s find a flat together').check()
  await page.getByLabel('Title').fill('Flat for three')
  await page.getByRole('group', { name: 'How many of you' }).getByLabel('3', { exact: true }).check()
  await button(page, 'Publish').click()
  await expect(page.getByRole('heading', { name: 'Interested in you' })).toBeVisible()
  await button(page, 'Not now').first().click()
  await expect(page.getByText('isn’t told that you said no')).toBeVisible()
  await expect(button(page, 'Not now')).toHaveCount(1)
  await button(page, 'Say yes and chat').click()
  await expect(page.getByRole('heading', { name: 'It’s a Match!' })).toBeVisible()
})

test('blocking from a room hides it, and deleting the account removes its photos', async ({ page, browser }) => {
  const [owner, viewer] = [uniqueName('Omar'), uniqueName('Vir')]
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  await join(page, { name: owner })
  await join(other, { name: viewer })
  await page.goto('/rooms/new')
  await page.getByLabel('Title').fill(`Corner room ${owner}`)
  await page.getByLabel('Choose photos of the room').setInputFiles(await photoWithLocation(page, '#336699'))
  await expect(page.getByRole('img', { name: 'Photo 1' })).toBeVisible()
  await page.getByLabel('Shared room').check()
  await page.getByRole('group', { name: 'How many people live there' }).getByLabel('2', { exact: true }).check()
  await button(page, 'Publish').click()
  await expect(page.getByText('It’s live.')).toBeVisible()

  await other.goto('/rooms?sort=new')
  await other.getByRole('link', { name: new RegExp(owner) }).click()
  await button(other, /See profile/).click()
  await button(other, 'Block').click()
  await button(other, `Block ${owner}`).click()
  await expect(other.getByText(`You blocked ${owner}`)).toBeVisible()
  await expect(other.getByRole('link', { name: new RegExp(owner) })).toHaveCount(0)

  const id = idOf(owner)
  await page.goto('/settings')
  await button(page, 'Delete my account').click()
  await page.getByLabel('Type DELETE to confirm').fill('DELETE')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
  expect(sql(`select count(*) from storage.objects where name like '${id}/%'`)).toBe('0')
  expect(sql(`select count(*) from public.room_listings where owner_id = '${id}'`)).toBe('0')
  await context.close()
})

test('nothing on the room screens sticks out sideways', async ({ page }) => {
  samples()
  await join(page, { tester: true, openTo: 'man,woman', flat: 'need' })
  const room = '/rooms/5a3b1e00-0000-4000-9000-000000000002'
  await page.goto('/rooms/new')
  await page.getByLabel('I need a room').check()
  await page.getByLabel('Title').fill('Averyveryverylongtitlewithoutanyspacesinitatall to test')
  await button(page, 'Publish').click()
  await expect(page.getByRole('heading', { name: 'Interested in you' })).toBeVisible()
  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/rooms', '/rooms/mine', '/rooms/new', room, '/saved?show=rooms']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      const right = await page.evaluate(() =>
        Math.max(
          document.documentElement.scrollWidth,
          ...[...document.querySelectorAll('main section, main li:not([aria-label*=photo] li), header *')]
            .filter((box) => !box.closest('ul[tabindex]'))
            .map((box) => box.getBoundingClientRect().right),
        ),
      )
      expect(right, `${path} at ${width}px`).toBeLessThanOrEqual(width + 0.5)
    }
  }
})
