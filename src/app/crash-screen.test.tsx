import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { CrashScreen } from './crash-screen'

test('shows a way on when a screen breaks', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Broken = () => {
    throw new Error('broken')
  }
  render(
    <CrashScreen>
      <Broken />
    </CrashScreen>,
  )
  expect(screen.getByRole('button', { name: 'Load the page again' })).toBeVisible()
})
