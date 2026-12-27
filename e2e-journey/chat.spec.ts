import { readFileSync } from 'node:fs'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { join, sql } from './helpers'

const button = (page: Page, name: RegExp | string) => page.getByRole('button', { name })
const log = (page: Page) => page.getByRole('log')
const write = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: /^Message to/ }).fill(text)
  await button(page, 'Send').click()
}
const idOf = (name: string) => sql(`select id from public.profiles where first_name = '${name}'`)
const uniqueName = (name: string) => `${name}${Math.floor(Math.random() * 1e9)}`

/** Two real members on two devices. Their gender choice keeps other tests' people out of their decks. */
async function twoPeople(page: Page, browser: Browser) {
  const [a, b] = [uniqueName('Asha'), uniqueName('Bina')]
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  await join(page, { name: a, gender: 'woman', openTo: 'woman', flat: 'need' })
  await join(other, { name: b, gender: 'woman', openTo: 'woman', flat: 'need' })
  return { a, b, other, context }
}

/** Both send a key at the same instant, through the same function the app calls. */
const matchNow = (a: string, b: string) =>
  sql(`insert into public.swipes (swiper_id, target_id, action)
    values ('${idOf(a)}', '${idOf(b)}', 'key'), ('${idOf(b)}', '${idOf(a)}', 'key')`)

test('a tester matches with a sample person, chats and gets an answer', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  await join(page, { tester: true })
  sql(readFileSync('supabase/demo/keys.sql', 'utf8'))
  await page.reload()
  // Kabir sent a super key, so he comes first.
  await button(page, 'Send Kabir a key').click()
  const moment = page.getByRole('dialog', { name: 'It’s a match with Kabir' })
  await expect(moment.getByRole('heading', { name: 'It’s a Match!' })).toBeVisible()
  await expect(moment).toContainText('You and Kabir liked each other.')
  await button(page, 'Keep Discovering').click()
  await expect(moment).toHaveCount(0)

  const nav = page.getByRole('navigation', { name: 'App' }).filter({ visible: true })
  await nav.getByRole('link', { name: /1 new, Matches/ }).click()
  await page.getByRole('link', { name: /Kabir/ }).click()
  await expect(page.getByRole('heading', { name: 'Kabir', level: 1 })).toBeVisible()
  await expect(page.getByText('Sample person')).toBeVisible()
  await button(page, 'Emoji').click()
  await button(page, '👋').click()
  await expect(page.getByRole('textbox')).toHaveValue('👋')
  await write(page, 'Hi Kabir 👋')
  await expect(log(page)).toContainText('Hi Kabir 👋')
  await expect(page.getByRole('textbox')).toHaveValue('')

  // Leaving before the answer: it arrives anyway and counts as unread.
  await page.goBack()
  await expect(nav.getByRole('link', { name: /1 unread, Chat/ })).toBeVisible({ timeout: 10_000 })
  await nav.getByRole('link', { name: /Chat/ }).click()
  await page.getByRole('link', { name: /Kabir/ }).click()
  await expect(log(page)).toContainText('I’m a sample person')
  await page.reload()
  await expect(log(page).getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('link', { name: /unread/ })).toHaveCount(0)
  expect(problems).toEqual([])
})

test('two people match live, chat both ways and see each other online', async ({ page, browser }) => {
  const { a, b, other, context } = await twoPeople(page, browser)
  await page.goto('/matches')
  await expect(page.getByRole('heading', { name: 'No matches yet' })).toBeVisible()
  await page.waitForTimeout(1500) // live updates connect
  matchNow(a, b)
  await expect(page.getByRole('link', { name: new RegExp(b) })).toBeVisible({ timeout: 5000 })

  await page.getByRole('link', { name: new RegExp(b) }).click()
  await other.goto(`/chat/${idOf(a)}`)
  await expect(page.getByText('Online')).toBeVisible()
  await expect(other.getByText('Online')).toBeVisible()

  await write(page, 'Hello from one')
  await expect(log(other)).toContainText('Hello from one', { timeout: 5000 })
  await write(other, 'Hello from two')
  await expect(log(page)).toContainText('Hello from two', { timeout: 5000 })
  // Text is only ever text.
  await write(other, '<img src=x onerror=alert(1)>')
  await expect(log(page)).toContainText('<img src=x onerror=alert(1)>')

  // Many at once arrive once each and in order.
  const quick = Array.from({ length: 8 }, (_, index) => `Quick ${index}`)
  for (const text of quick) await write(page, text)
  await expect(log(other)).toContainText('Quick 7')
  const lines = await log(other).locator('p', { hasText: 'Quick' }).allInnerTexts()
  expect(lines.map((line) => /Quick \d/.exec(line)![0])).toEqual(quick)

  await context.close()
  await expect(page.getByText('Online')).toHaveCount(0, { timeout: 10_000 })
})

test('nothing gets lost when the internet goes away', async ({ page, context: mine, browser }) => {
  const { a, b, other, context } = await twoPeople(page, browser)
  matchNow(a, b)
  await page.goto(`/chat/${idOf(b)}`)
  await other.goto(`/chat/${idOf(a)}`)
  await write(page, 'Before')
  await expect(log(other)).toContainText('Before')

  await mine.setOffline(true)
  await write(page, 'Written offline 1')
  await write(page, 'Written offline 2')
  await expect(log(page).getByText('Not sent')).toHaveCount(2)
  await write(other, 'Sent while you were away')
  await mine.setOffline(false)

  await expect(log(other)).toContainText('Written offline 2', { timeout: 20_000 })
  await expect(log(page)).toContainText('Sent while you were away', { timeout: 40_000 })
  await expect(log(page).getByText('Not sent')).toHaveCount(0)
  for (const one of [page, other]) await expect(log(one).getByRole('listitem')).toHaveCount(4)
  await context.close()
})

test('long chats load earlier messages on request', async ({ page, browser }) => {
  const { a, b, context } = await twoPeople(page, browser)
  matchNow(a, b)
  sql(`insert into public.messages (id, match_id, sender_id, body, created_at)
    select gen_random_uuid(), m.id, case when n % 3 = 0 then m.user_a else m.user_b end, 'Line ' || n, now() - make_interval(hours => 130 - n)
    from public.matches m, generate_series(1, 120) n
    where m.user_a in ('${idOf(a)}', '${idOf(b)}') and m.user_b in ('${idOf(a)}', '${idOf(b)}') order by n`)
  await page.goto(`/chat/${idOf(b)}`)
  await expect(log(page).getByText(/Line 120$/)).toBeInViewport()
  await expect(log(page).getByRole('listitem')).toHaveCount(50)
  await button(page, 'Show earlier messages').click()
  await expect(log(page).getByRole('listitem')).toHaveCount(100)
  await button(page, 'Show earlier messages').click()
  await expect(log(page).getByRole('listitem')).toHaveCount(120)
  await expect(button(page, 'Show earlier messages')).toHaveCount(0)
  await context.close()
})

test('found my roommate: hidden from discovery, and back again', async ({ page, browser }) => {
  const { a, b, other, context } = await twoPeople(page, browser)
  matchNow(a, b)
  await page.goto(`/chat/${idOf(b)}`)
  await button(page, `About ${b}`).click()
  await expect(page.getByRole('dialog').getByText('What fits')).toBeVisible()
  await button(page, 'I found my roommate').click()
  await expect(page.getByRole('radio', { name: b })).toBeChecked()
  await page.getByRole('dialog').getByRole('button', { name: 'I found my roommate' }).click()
  await expect(page.getByRole('heading', { name: 'Congratulations!' })).toBeVisible()
  await button(page, 'Done').click()
  await page.goto('/discover')
  await expect(page.getByRole('heading', { name: 'You found your roommate' })).toBeVisible()

  await other.goto(`/chat/${idOf(a)}`)
  await expect(other.getByText(`${a} found a roommate`)).toBeVisible()
  await context.close()

  await page.goto('/profile')
  await button(page, 'Look again').click()
  await expect(button(page, 'I found my roommate')).toBeVisible()
})

test('someone else’s chat does not open', async ({ page, browser }) => {
  const { b, context } = await twoPeople(page, browser)
  await page.goto(`/chat/${idOf(b)}`)
  await expect(page.getByRole('heading', { name: 'This chat isn’t here' })).toBeVisible()
  await context.close()
})

test('fits every screen, and shows still keys with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  await join(page, { tester: true })
  sql(readFileSync('supabase/demo/keys.sql', 'utf8'))
  await page.reload()
  await button(page, 'Send Kabir a key').click()
  await expect(page.getByRole('heading', { name: 'It’s a Match!' })).toBeVisible()
  const noScroll = async (width: number, where: string) =>
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${where} at ${width}px`,
    ).toBeLessThanOrEqual(width)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    const [title, chat] = [page.getByRole('heading', { name: 'It’s a Match!' }), button(page, 'Start Chat')]
    await expect(title).toBeInViewport({ ratio: 0.95 })
    await expect(chat).toBeInViewport({ ratio: 1 })
  }
  await button(page, 'Start Chat').click()
  await write(page, 'A very-long-word-'.repeat(20))
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/matches', '/chat', '/profile']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      await noScroll(width, path)
    }
    await page.goBack()
    await page.goto('/chat')
    await page.getByRole('link', { name: /Kabir/ }).click()
    await expect(log(page)).toBeVisible()
    await noScroll(width, 'the open chat')
  }
})
