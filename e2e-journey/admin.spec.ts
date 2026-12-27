import { expect, test } from '@playwright/test'
import { join, signIn, newEmail, sql } from './helpers'

test('an admin sees the founder dashboard and changes a limit', async ({ page }) => {
  const email = await join(page)
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
  // Opening the app counts for today, once.
  const days = () =>
    sql(`select count(*) from private.activity a join auth.users u on u.id = a.user_id where u.email = '${email}'`)
  await expect.poll(days).toBe('1')

  // Everyone else is sent away, and the menu doesn't mention it.
  await page.goto('/admin/analytics')
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByRole('link', { name: 'Open the dashboard' })).toHaveCount(0)

  sql(`insert into private.admins select id from auth.users where email = '${email}'`)
  await page.reload()
  await page.getByRole('link', { name: 'Open the dashboard' }).click()
  await expect(page.getByRole('heading', { name: 'How Roomigo is doing' })).toBeVisible()
  const users = page.getByRole('definition').first()
  await expect.poll(async () => Number((await users.textContent())!.replace(/,/g, ''))).toBeGreaterThan(0)
  await expect(page.getByRole('region', { name: 'From joining to chatting' })).toContainText('Finished their profile')

  // A day can be read with the keyboard, and in the table.
  const chart = page.getByRole('slider', { name: 'Daily active users, by day' })
  await chart.focus()
  await page.keyboard.press('Home')
  await expect(chart).toHaveAttribute('aria-valuenow', '0')
  await page.getByText('Last 7 days').click()
  await expect(chart).toHaveAttribute('aria-valuemax', '6')
  await page.getByText('Include sample people').click()
  await expect(page.locator('[aria-busy=false]')).toBeVisible()

  await page.getByRole('button', { name: 'Change alert limits' }).click()
  const limit = page.getByRole('group', { name: 'Finished profiles' }).getByLabel('Warn below (%)')
  await limit.fill('150')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter 0 to 100')).toBeVisible()
  await limit.fill('55')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(sql(`select lowest from private.alert_rules where metric = 'onboarding'`)).toBe('55')
  sql(`update private.alert_rules set lowest = 50 where metric = 'onboarding'`)

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(width)
  }
})

test('nobody is asked about analytics while no tool is set up', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Analytics' })).toHaveCount(0)
  await signIn(page, newEmail())
  await expect(page.getByRole('heading', { name: 'Let’s start with you' })).toBeVisible()
})
