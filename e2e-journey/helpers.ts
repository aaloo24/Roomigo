import { execFileSync } from 'node:child_process'
import { expect, type Page } from '@playwright/test'

const MAIL = 'http://127.0.0.1:54324/api/v1'

export const newEmail = () => `asha.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`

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

export async function askForCode(page: Page, email: string) {
  await page.goto('/signin')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Email me a code' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  return lastMail(page, email)
}

export async function signIn(page: Page, email: string) {
  const { code } = await askForCode(page, email)
  await page.getByLabel('Code').fill(code)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** A real JPEG with a GPS position in it, made in the page. */
export async function photoWithLocation(page: Page, colour: string) {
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

/** Runs SQL as the owner of the local database. Never touches the live project. */
export function sql(query: string) {
  const psql = ['exec', '-i', 'supabase_db_roomigo', 'psql', '-U', 'postgres', '-qtA', '-v', 'ON_ERROR_STOP=1']
  return execFileSync('docker', psql, { input: query, encoding: 'utf8' }).trim()
}
