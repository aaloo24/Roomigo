import { expect, test } from 'vitest'
import { Damp } from './damp'

const run = (framesPerSecond: number) => {
  const spring = new Damp(0, 7)
  spring.target = 1
  for (let i = 0; i < framesPerSecond / 2; i++) spring.step(1 / framesPerSecond)
  return spring.value
}

test('moves the same on 60 Hz and 120 Hz screens, and never overshoots', () => {
  expect(run(60)).toBeCloseTo(run(120), 6)
  expect(run(60)).toBeGreaterThan(0.8)
  expect(run(60)).toBeLessThan(1)
})
