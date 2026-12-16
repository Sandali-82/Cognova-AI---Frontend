import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import toast from 'react-hot-toast'
import axiosClient from '../api/axiosClient'
import ForgotPasswordPage from './ForgotPasswordPage'

vi.mock('../api/axiosClient', () => ({ default: { post: vi.fn() } }))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

const SUCCESS_TEXT = /a password reset link has been sent/i

function setup() {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
  return user
}

async function fillAndSubmit(user, email = 'a@b.com') {
  await user.type(screen.getByPlaceholderText('Email'), email)
  await user.click(screen.getByRole('button', { name: 'Send reset link' }))
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  test('renders the form and a link back to sign in', () => {
    setup()

    expect(screen.getByRole('heading', { name: 'Forgot your password?' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  })

  test('shows an error when the email is empty', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(axiosClient.post).not.toHaveBeenCalled()
  })

  test('shows an error when the email contains only spaces', async () => {
    const user = setup()
    await user.type(screen.getByPlaceholderText('Email'), '   ')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(axiosClient.post).not.toHaveBeenCalled()
  })

  test('sends the email and shows the confirmation message on success', async () => {
    axiosClient.post.mockResolvedValueOnce({ data: { detail: 'sent' } })
    const user = setup()

    await fillAndSubmit(user)

    expect(axiosClient.post).toHaveBeenCalledWith('/auth/password/reset/', { email: 'a@b.com' })
    expect(await screen.findByText(SUCCESS_TEXT)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/login')
    expect(screen.queryByPlaceholderText('Email')).not.toBeInTheDocument()
  })

  test('shows the rate limit message when the backend returns 429', async () => {
    axiosClient.post.mockRejectedValueOnce({ response: { status: 429, data: {} } })
    const user = setup()

    await fillAndSubmit(user)

    expect(
      await screen.findByText('Too many requests. Please try again later.'),
    ).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledWith('Too many requests. Please try again later.')
    expect(screen.queryByText(SUCCESS_TEXT)).not.toBeInTheDocument()
  })

  test('shows the backend validation error for the email', async () => {
    axiosClient.post.mockRejectedValueOnce({
      response: { status: 400, data: { email: ['Enter a valid email address.'] } },
    })
    const user = setup()

    await fillAndSubmit(user, 'a@b.com')

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
  })

  test('falls back to a generic message when the error has no details', async () => {
    axiosClient.post.mockRejectedValueOnce(new Error('Network Error'))
    const user = setup()

    await fillAndSubmit(user)

    expect(
      await screen.findByText('Something went wrong. Please try again.'),
    ).toBeInTheDocument()
  })

  test('disables the button while the request is in progress', async () => {
    axiosClient.post.mockReturnValueOnce(new Promise(() => {})) // never resolves
    const user = setup()

    await fillAndSubmit(user)

    expect(await screen.findByRole('button', { name: 'Sending...' })).toBeDisabled()
  })
})