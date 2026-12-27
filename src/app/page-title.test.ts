import { expect, test } from 'vitest'
import { pageTitle } from './page-title'

test('names the home page, screens inside the app and unknown addresses', () => {
  expect(pageTitle('/')).toBe('Roomigo | Find Your Perfect Roommate')
  expect(pageTitle('/chat/some-id')).toBe('Chat | Roomigo')
  expect(pageTitle('/nope')).toBe('Page not found | Roomigo')
})
