import { readFileSync } from 'node:fs'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { join, lastMail, newEmail, photoWithLocation, signIn, sql } from './helpers'

const button = (page: Page, name: RegExp | string, exact = false) => page.getByRole('button', { name, exact })
const idOf = (name: string) => sql(`select id from public.profiles where first_name = '${name}'`)
const uniqueName = (name: string) => `${name}${Math.floor(Math.random() * 1e9)}`

/** Two real members who matched, on two devices. */
async function twoMatched(page: Page, browser: Browser) {
  const [a, b] = [uniqueName('Asha'), uniqueName('Bina')]
  const context = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const other = await context.newPage()
  const email = await join(page, { name: a, gender: 'woman', openTo: 'woman', flat: 'need' })
  await join(other, { name: b, gender: 'woman', openTo: 'woman', flat: 'need' })
  sql(`insert into public.swipes (swiper_id, target_id, action)
    values ('${idOf(a)}', '${idOf(b)}', 'key'), ('${idOf(b)}', '${idOf(a)}', 'key')`)
  return { a, b, other, context, email }
}

test('saves someone, skips them, and still sends a key from the list', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  await join(page, { tester: true })
  sql(readFileSync('supabase/demo/keys.sql', 'utf8'))
  await page.goto('/saved')
  await expect(page.getByRole('heading', { name: 'Nobody saved yet' })).toBeVisible()
  await page.getByRole('link', { name: 'Discover roommates' }).click()

  // Kabir sent a super key, so he comes first.
  const top = page.locator('[data-top]')
  await expect(top.getByRole('img', { name: 'Work email confirmed' })).toBeVisible()
  await top.getByRole('button', { name: 'Save Kabir' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'on your Saved list' })).toBeVisible()
  await expect(top.getByRole('button', { name: 'Save Kabir' })).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Skip Kabir').click()
  await expect(top.getByRole('button', { name: /^Save / })).toBeEnabled()
  const second = (await top.getByRole('heading').innerText()).split(',')[0]!
  await top.getByRole('button', { name: `Save ${second}` }).click()
  await expect(page.getByRole('status').filter({ hasText: `${second} is on your Saved list` })).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'App' }).filter({ visible: true })
  await nav.getByRole('link', { name: 'Saved' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await button(page, `Save ${second}`).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.reload()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await button(page, /^90%|Kabir, 24/)
    .first()
    .click()
  await expect(page.getByText('You skipped Kabir before')).toBeVisible()
  await expect(page.getByText('Confirmed a work email at company.example')).toBeVisible()
  await button(page, 'Send a key').click()
  await expect(page.getByRole('heading', { name: 'It’s a Match!' })).toBeVisible()
  await button(page, 'Keep Discovering').click()
  await expect(page.getByText('You matched')).toBeVisible()
  expect(problems).toEqual([])
})

test('blocks from the deck, and the person is back after unblocking', async ({ page }) => {
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  await join(page, { tester: true })
  await page
    .locator('[data-top]')
    .getByRole('button', { name: /See why/ })
    .click()
  const sheet = page.getByRole('dialog', { name: /^You and/ })
  const name = (await sheet.getByRole('heading', { level: 2 }).first().innerText()).replace('You and ', '')
  await sheet.getByRole('button', { name: 'Block', exact: true }).click()
  await button(page, `Block ${name}`).click()
  await expect(page.getByRole('status').filter({ hasText: `You blocked ${name}` })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-top]')).toBeVisible()
  await expect(page.locator('[data-top]').getByRole('heading', { name: new RegExp(`^${name},`) })).toHaveCount(0)
  await page.goto('/settings')
  await button(page, `Unblock ${name}`).click()
  await expect(page.getByText('You haven’t blocked anyone')).toBeVisible()
  await page.goto('/discover')
  await expect(page.locator('[data-top]').getByRole('heading', { name: new RegExp(`^${name},`) })).toBeVisible()
})

test('a block closes the chat live for both, and lifting it brings the chat back', async ({ page, browser }) => {
  const { a, b, other, context } = await twoMatched(page, browser)
  await page.goto(`/chat/${idOf(b)}`)
  await other.goto(`/chat/${idOf(a)}`)
  await other.getByRole('textbox').fill('Hello there')
  await button(other, 'Send').click()
  await expect(page.getByRole('log')).toContainText('Hello there')
  await button(page, `About ${b}`).click()
  await button(page, 'Block', true).click()
  await button(page, `Block ${b}`).click()
  await expect(page.getByText(`You blocked ${b}`)).toBeVisible()
  await expect(page.getByRole('link', { name: new RegExp(b) })).toHaveCount(0)
  await expect(other.getByRole('heading', { name: 'This chat isn’t here' })).toBeVisible({ timeout: 5000 })
  await expect(other.getByText(/blocked/)).toHaveCount(0)

  await page.goto('/settings')
  await button(page, `Unblock ${b}`).click()
  await expect(other.getByRole('log')).toContainText('Hello there', { timeout: 5000 })
  await page.goto(`/chat/${idOf(b)}`)
  await expect(page.getByRole('log')).toContainText('Hello there')

  // Ending the match is for good.
  await button(page, `About ${b}`).click()
  await button(page, 'End match').click()
  await page.getByRole('dialog', { name: 'End this match?' }).getByRole('button', { name: 'End match' }).click()
  await expect(page.getByText(`Your match with ${b} has ended.`)).toBeVisible()
  await expect(other.getByRole('heading', { name: 'This chat isn’t here' })).toBeVisible({ timeout: 5000 })
  await context.close()
})

test('a report reaches the person who reads them, who can pause the account', async ({ page, browser }) => {
  const { a, b, other, context } = await twoMatched(page, browser)
  await other.goto(`/chat/${idOf(a)}`)
  await other.getByRole('textbox').fill('Pay the deposit today')
  await button(other, 'Send').click()
  await page.goto(`/chat/${idOf(b)}`)
  await expect(page.getByRole('log')).toContainText('Pay the deposit today')
  await button(page, `About ${b}`).click()
  await button(page, `Report ${b}`).click()
  const form = page.getByRole('dialog', { name: `Report ${b}` })
  await form.getByRole('button', { name: 'Send report' }).click()
  await expect(form.getByText('Choose one.')).toBeVisible()
  await form.getByLabel('Something else').check()
  await form.getByRole('button', { name: 'Send report' }).click()
  await expect(form.getByText('Tell us in a few words')).toBeVisible()
  await form.getByLabel('Asks for money or a deposit').check()
  await form.getByLabel('What happened?').fill('Wanted money before a visit')
  await form.getByLabel(`Also block ${b}`).uncheck()
  await form.getByRole('button', { name: 'Send report' }).click()
  await expect(page.getByRole('dialog', { name: 'Thank you' })).toBeVisible()
  await button(page, 'Done').click()
  await expect(page.getByRole('log')).toBeAttached()

  // Ordinary members can't open the reports.
  await page.goto('/reports')
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByRole('heading', { name: 'Reports' })).toHaveCount(0)

  sql(`insert into private.admins values ('${idOf(a)}')`)
  await page.reload()
  await page.getByRole('link', { name: 'Read reports' }).click()
  const card = page.getByRole('article', { name: `Report about ${b}` })
  await expect(card).toContainText('Wanted money before a visit')
  await card.getByText('Last messages (1)').click()
  await expect(card).toContainText('Pay the deposit today')
  await button(page, `Pause ${b}’s account`).click()
  await expect(card.getByText('Paused')).toBeVisible()

  await other.goto('/discover')
  await expect(other.getByRole('heading', { name: 'Your account is paused' })).toBeVisible()
  await other.getByRole('link', { name: 'Settings' }).click()
  await expect(button(other, 'Delete my account')).toBeVisible()
  await card.getByRole('button', { name: 'Lift the pause' }).click()
  await expect(card).toContainText('now lifted')
  await other.goto(`/chat/${idOf(a)}`)
  await expect(other.getByRole('log')).toContainText('Pay the deposit today')
  await context.close()
})

test('a college email gives the badge, and the own session stays', async ({ page, browser }) => {
  const { a, b, other, context, email } = await twoMatched(page, browser)
  await page.goto('/settings')
  const field = page.getByLabel('College or work email')
  await field.fill('someone@gmail.com')
  await button(page, 'Send me a code').click()
  await expect(page.getByText('Anyone can get an address like this')).toBeVisible()

  const college = `asha.${Date.now()}.${Math.floor(Math.random() * 1e6)}@du.ac.in`
  await field.fill(college)
  await button(page, 'Send me a code').click()
  await expect(page.getByText('We sent a code to')).toBeVisible()
  const { code } = await lastMail(page, college)
  await page.getByLabel('Code').fill(code === '111111' ? '222222' : '111111')
  await button(page, 'Confirm').click()
  await expect(page.getByText('That code is wrong or has expired')).toBeVisible()
  await page.getByLabel('Code').fill(code)
  await button(page, 'Confirm').click()
  await expect(page.getByText('You have the badge for du.ac.in')).toBeVisible()
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible()
  expect(sql(`select count(*) from auth.users where email = '${college}'`)).toBe('0')
  await page.reload()
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible()

  await other.goto(`/chat/${idOf(a)}`)
  await expect(other.getByRole('img', { name: 'College email confirmed' })).toBeVisible()
  await button(other, `About ${a}`).click()
  await expect(other.getByText('Confirmed a college email at du.ac.in')).toBeVisible()
  expect(await other.content()).not.toContain(college)

  await page.goto('/profile')
  await expect(page.getByRole('img', { name: 'College email confirmed' })).toBeVisible()
  await page.goto('/settings')
  await button(page, 'Remove the badge').click()
  await expect(field).toBeVisible()
  expect(b).toBeTruthy()
  await context.close()
})

test('deleting the account removes everything, for the other person too', async ({ page, browser }) => {
  const { a, b, other, context, email } = await twoMatched(page, browser)
  await page.goto('/profile/edit/photo')
  await page.getByLabel('Choose a photo').setInputFiles(await photoWithLocation(page, '#336699'))
  await expect(page.getByAltText('Your profile photo')).toBeVisible()
  const id = idOf(a)
  expect(sql(`select count(*) from storage.objects where name like '${id}/%'`)).toBe('1')
  await other.goto(`/chat/${id}`)
  await expect(other.getByRole('heading', { name: a, level: 1 })).toBeVisible()

  await page.goto('/profile')
  await page.getByRole('link', { name: 'Settings' }).click()
  await button(page, 'Delete my account').click()
  const sheet = page.getByRole('dialog', { name: 'Delete your account?' })
  const confirm = sheet.getByRole('button', { name: 'Delete my account' })
  await expect(confirm).toBeDisabled()
  await sheet.getByLabel('Type DELETE to confirm').fill('delete')
  await confirm.click()
  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
  expect(sql(`select count(*) from auth.users where id = '${id}'`)).toBe('0')
  expect(sql(`select count(*) from storage.objects where name like '${id}/%'`)).toBe('0')
  await expect(other.getByRole('heading', { name: 'This chat isn’t here' })).toBeVisible({ timeout: 5000 })
  expect(sql(`select count(*) from public.profiles where first_name = '${b}'`)).toBe('1')

  await page.goto('/profile')
  await expect(page).toHaveURL(/\/signin/)
  // The same address starts from the beginning.
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Let’s start with you' })).toBeVisible()
  await context.close()
})

test('someone who has not finished their profile can delete the account', async ({ page }) => {
  await signIn(page, newEmail())
  await expect(page.getByRole('heading', { name: 'Let’s start with you' })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  await button(page, 'Delete my account').click()
  await page.getByLabel('Type DELETE to confirm').fill('DELETE')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
})

test('nothing sticks out sideways', async ({ page }) => {
  sql(readFileSync('supabase/demo/add.sql', 'utf8'))
  await join(page, { tester: true })
  await page
    .locator('[data-top]')
    .getByRole('button', { name: /^Save / })
    .click()
  await expect(page.getByRole('status').filter({ hasText: 'Saved list' })).toBeVisible()
  sql(`insert into private.admins select user_id from private.testers on conflict do nothing`)
  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/discover', '/saved', '/profile', '/settings', '/reports', '/goodbye']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      const wide = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(wide, `${path} at ${width}px`).toBeLessThanOrEqual(width)
      // The page hides what sticks out, so also look at the boxes themselves.
      const right = await page.evaluate(() =>
        Math.max(
          0,
          ...[...document.querySelectorAll('main section, main article, header *')].map(
            (box) => box.getBoundingClientRect().right,
          ),
        ),
      )
      if (path !== '/discover' && path !== '/profile') expect(right, `${path} at ${width}px`).toBeLessThanOrEqual(width)
    }
  }
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/saved')
  await page.getByRole('listitem').getByRole('button').first().click()
  await button(page, /^Report /).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
