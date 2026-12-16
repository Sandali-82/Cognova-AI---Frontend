import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import toast from 'react-hot-toast'
import axiosClient from '../api/axiosClient'
import ResetPasswordPage from './ResetPasswordPage'

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }))

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockNavigate,
}))
vi.mock('../api/axiosClient', () => ({ default: { post: vi.fn() } }))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

function setup() {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/reset-password/abc/tok-123']}>
      <Routes>
        <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
      </Routes>
    </MemoryRouter>,
  )
  return user
}

async function fillAndSubmit(user, password1 = 'NewPass#2026', password2 = 'NewPass#2026') {
  await user.type(screen.getByPlaceholderText('New password'), password1)
  await user.type(screen.getByPlaceholderText('Confirm new password'), password2)
  await user.click(screen.getByRole('button', { name: 'Reset password' }))
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  test('renders the form and a link back to sign in', () => {
    setup()

    expect(screen.getByRole('heading', { name: 'Set a new password' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/login')
  })

  test('shows an error when both fields are empty', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(screen.getByText('Both password fields are required')).toBeInTheDocument()
    expect(axiosClient.post).not.toHaveBeenCalled()
  })

  test('shows an error when the confirmation is missing', async () => {
    const user = setup()
    await user.type(screen.getByPlaceholderText('New password'), 'NewPass#2026')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(screen.getByText('Both password fields are required')).toBeInTheDocument()
    expect(axiosClient.post).not.toHaveBeenCalled()
  })

  test('shows an error when the passwords do not match', async () => {
    const user = setup()

    await fillAndSubmit(user, 'NewPass#2026', 'Different#2026')

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    expect(axiosClient.post).not.toHaveBeenCalled()
  })

  test('sends the uid and token from the URL and goes to login on success', async () => {
    axiosClient.post.mockResolvedValueOnce({ data: { detail: 'ok' } })
    const user = setup()

    await fillAndSubmit(user)

    expect(axiosClient.post).toHaveBeenCalledWith('/auth/password/reset/confirm/', {
      uid: 'abc',
      token: 'tok-123',
      new_password1: 'NewPass#2026',
      new_password2: 'NewPass#2026',
    })
    expect(toast.success).toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith('/login')
  })

  test('shows the error for an invalid or expired link', async () => {
    axiosClient.post.mockRejectedValueOnce({
      response: { status: 400, data: { token: ['This reset link is invalid or has expired.'] } },
    })
    const user = setup()

    await fillAndSubmit(user)

    expect(
      await screen.findByText('This reset link is invalid or has expired.'),
    ).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledWith('This reset link is invalid or has expired.')
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  test('shows the password validation error from the backend', async () => {
    axiosClient.post.mockRejectedValueOnce({
      response: { status: 400, data: { new_password1: ['This password is too common.'] } },
    })
    const user = setup()

    await fillAndSubmit(user, 'password123', 'password123')

    expect(await screen.findByText('This password is too common.')).toBeInTheDocument()
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  test('shows the rate limit message when the backend returns 429', async () => {
    axiosClient.post.mockRejectedValueOnce({ response: { status: 429, data: {} } })
    const user = setup()

    await fillAndSubmit(user)

    expect(
      await screen.findByText('Too many requests. Please try again later.'),
    ).toBeInTheDocument()
  })

  test('falls back to a generic message when the error has no details', async () => {
    axiosClient.post.mockRejectedValueOnce(new Error('Network Error'))
    const user = setup()

    await fillAndSubmit(user)

    expect(
      await screen.findByText('Could not reset your password. Please try again.'),
    ).toBeInTheDocument()
  })

  test('disables the button while the request is in progress', async () => {
    axiosClient.post.mockReturnValueOnce(new Promise(() => {})) // never resolves
    const user = setup()

    await fillAndSubmit(user)

    expect(await screen.findByRole('button', { name: 'Resetting...' })).toBeDisabled()
  })
})