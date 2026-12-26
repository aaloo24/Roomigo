import { expect, test, type Page } from '@playwright/test'

const MAIL = 'http://127.0.0.1:54324/api/v1'

const newEmail = () => `asha.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`

async function lastMail(page: Page, email: string) {
  let html = ''
  await expect(async () => {
    const found = await page.request.get(`${MAIL}/search`, { params: { query: `to:${email}` } })
    const { messages } = (await found.json()) as { messages: { ID: string }[] }
    expect(messages.length).toBeGreaterThan(0)
    html = ((await (await page.request.get(`${MAIL}/message/${messages[0]!.ID}`)).json()) as { HTML: string }).HTML
  }).toPass()
  return { code: />(\d{6})</.exec(html)![1]!, link: /href="([^"]+)"/.exec(html)![1]!.replaceAll('&amp;', '&') }
}

async function askForCode(page: Page, email: string) {
  await page.goto('/signin')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Email me a code' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  return lastMail(page, email)
}

async function signIn(page: Page, email: string) {
  const { code } = await askForCode(page, email)
  await page.getByLabel('Code').fill(code)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click()
const step = (page: Page, title: string) => expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
const tick = (page: Page, group: string, choice: string) =>
  page.getByRole('group', { name: group }).getByLabel(choice, { exact: true }).check()

async function fillBasics(page: Page) {
  await step(page, 'Let’s start with you')
  await page.getByLabel('First name').fill('Asha')
  await page.getByLabel('Last name').fill('Rao')
  await page.getByLabel('Date of birth').fill('2004-03-09')
  await tick(page, 'Gender', 'Woman')
  await page.getByRole('checkbox', { name: /I am 18 or older/ }).check()
  await next(page)
}

async function fillLifestyle(page: Page) {
  await step(page, 'What are you like to live with?')
  await tick(page, 'When do you sleep?', 'Night owl')
  await tick(page, 'What do you eat?', 'Vegetarian')
  await tick(page, 'Do you smoke?', 'No')
  await tick(page, 'Do you drink?', 'Sometimes')
  await tick(page, 'How clean', 'Tidy enough')
  await tick(page, 'How often do you have guests?', 'Rarely')
  await tick(page, 'Which languages', 'Hindi')
  await tick(page, 'Which languages', 'English')
  await next(page)
}

async function fillSearch(page: Page) {
  await step(page, 'What are you looking for?')
  await tick(page, 'Do you have a flat?', 'I need a flat')
  await page.locator('summary', { hasText: 'South Delhi' }).click()
  await page.getByLabel('Saket', { exact: true }).check()
  await page.getByLabel('Hauz Khas').check()
  await page.getByLabel('From').fill('10,000')
  await page.getByLabel('Up to').fill('15000')
  const soon = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  await page.getByLabel('When do you want to move?').fill(soon)
  await tick(page, 'Who are you comfortable living with?', 'Women')
  await next(page)
}

/** A real JPEG with a GPS position in it, made in the page. */
async function photoWithLocation(page: Page, colour: string) {
  const plain = await page.evaluate(async (fill) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 2400, height: 3000 })
    const context = canvas.getContext('2d')!
    context.fillStyle = fill
    context.fillRect(0, 0, 2400, 3000)
    return canvas.toDataURL('image/jpeg').split(',')[1]!
  }, colour)
  const jpeg = Buffer.from(plain, 'base64')
  const exif = Buffer.concat([
    Buffer.from('Exif\0\0', 'latin1'),
    Buffer.from('4d4d002a00000008000188250004000000010000001a0000000000010001000200000002' + '4e00000000000000', 'hex'),
  ])
  const header = Buffer.from([0xff, 0xe1, 0, exif.length + 2])
  return {
    name: 'me.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.concat([jpeg.subarray(0, 2), header, exif, jpeg.subarray(2)]),
  }
}

test('creates a profile, stops halfway, carries on elsewhere, then edits it', async ({ page, browser }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  const email = newEmail()

  await signIn(page, email)
  await fillBasics(page)
  await step(page, 'What do you do?')
  await page.getByLabel('I’m a student').check()
  await page.getByLabel('College or university').fill('Hindu College')
  await next(page)
  await step(page, 'What are you like to live with?')

  // A refresh keeps the person signed in and on the same step.
  await page.reload()
  await step(page, 'What are you like to live with?')

  // Another device: signs in again and carries on from the same step.
  const other = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const phone = await other.newPage()
  phone.on('pageerror', (error) => problems.push(error.message))
  await signIn(phone, email)
  await fillLifestyle(phone)
  await fillSearch(phone)
  await step(phone, 'Put a face to the name')

  // Going back shows what was saved.
  await phone.getByRole('button', { name: 'Back' }).click()
  await step(phone, 'What are you looking for?')
  await expect(phone.getByLabel('Saket', { exact: true })).toBeChecked()
  await expect(phone.getByLabel('From')).toHaveValue('10000')
  await next(phone)
  await step(phone, 'Put a face to the name')

  const original = await photoWithLocation(phone, '#336699')
  expect(original.buffer.includes('Exif')).toBe(true)
  await phone.getByLabel('Choose a photo').setInputFiles(original)
  const photo = phone.getByAltText('Your profile photo')
  await expect(photo).toBeVisible()
  const stored = await (await phone.request.get((await photo.getAttribute('src'))!)).body()
  expect(stored.includes('Exif')).toBe(false)
  expect(stored.length).toBeLessThan(1_000_000)
  expect(await photo.evaluate((image: HTMLImageElement) => image.naturalHeight)).toBe(1280)

  await phone.getByLabel('A few words about you').fill('I cook on Sundays.')
  await phone.getByRole('button', { name: 'Finish my profile' }).click()
  await expect(phone.getByRole('heading', { name: 'You’ve got your key!' })).toBeVisible()
  await phone.getByRole('link', { name: 'See my profile' }).click()

  await expect(phone.getByRole('heading', { name: 'Hi, Asha' })).toBeVisible()
  for (const text of ['Hindu College', 'Hauz Khas, Saket', '₹10,000 to ₹15,000', 'Night owl', 'Asha Rao', email]) {
    await expect(phone.getByRole('main')).toContainText(text)
  }

  // Edit: from student to working. The college must not stay behind.
  await phone.getByRole('link', { name: 'Edit study or work' }).click()
  await phone.getByLabel('I’m working').check()
  await phone.getByLabel('What you work as').fill('Analyst')
  await phone.getByRole('button', { name: 'Save' }).click()
  await expect(phone.getByText('Works as')).toBeVisible()
  await expect(phone.getByText('Hindu College')).toHaveCount(0)

  // Replace the photo, then remove it.
  await phone.getByRole('link', { name: 'Edit photo and bio' }).click()
  const before = await phone.getByAltText('Your profile photo').getAttribute('src')
  await phone.getByLabel('Choose a photo').setInputFiles(await photoWithLocation(phone, '#cc3300'))
  await expect(phone.getByAltText('Your profile photo')).not.toHaveAttribute('src', before!)
  await phone.getByRole('button', { name: 'Remove' }).click()
  await expect(phone.getByAltText('Your profile photo')).toHaveCount(0)
  await phone
    .getByLabel('Choose a photo')
    .setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') })
  await expect(phone.getByRole('alert').filter({ hasText: 'couldn’t read that picture' })).toBeVisible()

  // Signing out protects the profile again.
  await phone.goto('/profile')
  await phone.getByRole('button', { name: 'Sign out' }).click()
  await expect(phone).toHaveURL(/\/signin/)
  await phone.goto('/profile')
  await expect(phone).toHaveURL(/\/signin/)
  await other.close()
  expect(problems).toEqual([])
})

test('refuses someone under 18 and saves nothing about them', async ({ page }) => {
  const writes: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/rest/v1/') && request.method() === 'POST') writes.push(request.url())
  })
  await signIn(page, newEmail())
  await step(page, 'Let’s start with you')
  await page.getByLabel('First name').fill('Kid')
  await page.getByLabel('Date of birth').fill(`${new Date().getFullYear() - 16}-01-01`)
  await tick(page, 'Gender', 'Man')
  await next(page)
  await expect(page.getByText('only for people aged 18 and over')).toBeVisible()
  await expect(page.getByText('You need to agree before')).toBeVisible()
  expect(writes).toEqual([])
})

test('the link in the email signs in, and works only once', async ({ page, browser }) => {
  const { link } = await askForCode(page, newEmail())
  const elsewhere = await browser.newContext({ baseURL: 'http://localhost:5174' })
  await page.goto(link)
  await step(page, 'Let’s start with you')
  const stranger = await elsewhere.newPage()
  await stranger.goto(link)
  await expect(stranger.getByRole('alert').first()).toContainText('code is wrong or has expired')
  await elsewhere.close()
})

test('the link opened in another browser explains what to do', async ({ page, browser }) => {
  const { link } = await askForCode(page, newEmail())
  const elsewhere = await browser.newContext({ baseURL: 'http://localhost:5174' })
  const stranger = await elsewhere.newPage()
  await stranger.goto(link)
  await expect(stranger.getByText('Open the link in the same browser')).toBeVisible()
  await elsewhere.close()
})

test('a wrong code is explained and the right one still works', async ({ page }) => {
  const { code } = await askForCode(page, newEmail())
  await page.getByLabel('Code').fill(code === '111111' ? '222222' : '111111')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('That code is wrong or has expired')).toBeVisible()
  await page.getByLabel('Code').fill(code)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await step(page, 'Let’s start with you')
})

test('answers are kept when the internet drops', async ({ page, context }) => {
  await signIn(page, newEmail())
  await fillBasics(page)
  await step(page, 'What do you do?')
  await page.getByLabel('I’m working').check()
  await page.getByLabel('What you work as').fill('Designer')
  await context.setOffline(true)
  await next(page)
  await expect(page.getByRole('alert').filter({ hasText: 'couldn’t save that' })).toBeVisible({ timeout: 20_000 })
  await context.setOffline(false)
  await next(page)
  await step(page, 'What are you like to live with?')
})

test('nothing sticks out sideways on any step', async ({ page }) => {
  await signIn(page, newEmail())
  const fits = async () => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(
        width,
      )
    }
  }
  await step(page, 'Let’s start with you')
  await fits()
  await fillBasics(page)
  await step(page, 'What do you do?')
  await fits()
  await page.getByLabel('I’m a student').check()
  await page.getByLabel('College or university').fill('IIT Delhi')
  await next(page)
  await step(page, 'What are you like to live with?')
  await fits()
  await fillLifestyle(page)
  await step(page, 'What are you looking for?')
  await page.locator('summary', { hasText: 'Gurugram' }).click()
  await fits()
  await page.locator('summary', { hasText: 'Gurugram' }).click()
  await fillSearch(page)
  await step(page, 'Put a face to the name')
  await fits()
  await page.getByRole('button', { name: 'Finish my profile' }).click()
  await page.getByRole('link', { name: 'See my profile' }).click()
  await expect(page.getByRole('heading', { name: 'Hi, Asha' })).toBeVisible()
  await fits()
})
