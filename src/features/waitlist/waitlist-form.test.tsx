import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { joinWaitlist } from './join-waitlist'
import { WaitlistForm } from './waitlist-form'

vi.mock('./join-waitlist')
const save = vi.mocked(joinWaitlist)

beforeEach(() => {
  save.mockReset()
  save.mockResolvedValue()
})

const send = () => userEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }))

test('saves a cleaned email with the launch city', async () => {
  render(<WaitlistForm />)
  await userEvent.type(screen.getByLabelText('Email'), '  Asha@Example.COM ')
  await send()
  expect(save).toHaveBeenCalledWith({ email: 'asha@example.com', city: 'Delhi NCR' })
  expect(await screen.findByRole('status')).toHaveTextContent('opens in Delhi NCR')
})

test('explains a wrong email and saves nothing', async () => {
  render(<WaitlistForm />)
  await userEvent.type(screen.getByLabelText('Email'), 'asha@')
  await send()
  expect(await screen.findByText(/Enter a full email address/)).toBeVisible()
  expect(screen.getByLabelText('Email')).toBeInvalid()
  expect(save).not.toHaveBeenCalled()
})

test('asks for the name of another city and saves it', async () => {
  render(<WaitlistForm />)
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
  await userEvent.selectOptions(screen.getByLabelText('Where do you need a roommate?'), 'Another city')
  await send()
  expect(await screen.findByText('Type the name of your city')).toBeVisible()
  expect(save).not.toHaveBeenCalled()
  await userEvent.type(screen.getByLabelText('Which city?'), ' Jaipur ')
  await send()
  expect(save).toHaveBeenCalledWith({ email: 'asha@example.com', city: 'Jaipur' })
})

test('says when too many people join from one network', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  save.mockRejectedValueOnce({ code: 'PT429' })
  render(<WaitlistForm />)
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
  await send()
  expect(await screen.findByRole('alert')).toHaveTextContent('in an hour')
})

test('keeps the form and what was typed when saving fails, so it can be sent again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  save.mockRejectedValueOnce(new Error('offline'))
  render(<WaitlistForm />)
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
  await send()
  expect(await screen.findByRole('alert')).toHaveTextContent('try again')
  await send()
  expect(await screen.findByRole('status')).toHaveTextContent('You’re on the list')
})
