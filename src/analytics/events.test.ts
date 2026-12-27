import { expect, test } from 'vitest'
import { cleanAddress, cleanReferrer, keepAllowed } from './events'

const at = (address: string) => cleanAddress(new URL(address))

test('addresses lose ids and sign-in codes, and keep the campaign', () => {
  expect(at('https://a.in/chat/5a3b1e00-0000-4000-8000-000000000001')).toBe('https://a.in/chat/:person')
  expect(at('https://a.in/signin?code=secret&utm_source=insta')).toBe('https://a.in/signin?utm_source=insta')
  expect(at('https://a.in/profile/edit/basics')).toBe('https://a.in/profile/edit')
  expect(at('https://a.in/rooms/5a3b1e00-0000-4000-8000-000000000001/edit')).toBe('https://a.in/rooms/:room')
  expect(at('https://a.in/rooms?max=9000')).toBe('https://a.in/rooms')
  expect(at('https://a.in/')).toBe('https://a.in/')
})

test('only the site of a referrer stays', () => {
  expect(cleanReferrer('https://mail.example.com/inbox/asha?id=1')).toBe('https://mail.example.com/')
  expect(cleanReferrer('')).toBe('')
})

test('PostHog keeps our details and drops what it adds by itself', () => {
  expect(
    keepAllowed({
      score: 82,
      $current_url: 'https://a.in/chat/1',
      $pathname: '/chat/1',
      title: 'Chat',
      $browser: 'Chrome',
      email: 'a@b.in',
    }),
  ).toEqual({ score: 82, $browser: 'Chrome' })
})
