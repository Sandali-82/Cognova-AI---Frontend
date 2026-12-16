import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import toast from 'react-hot-toast'
import { changePassword, deleteAccount, getProfile, updateProfile } from '../api/profileApi'
import ProfilePage from './ProfilePage'

const { mockNavigate, mockSetUser } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockSetUser: vi.fn(),
}))

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockNavigate,
}))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ setUser: mockSetUser }),
}))
vi.mock('../api/profileApi', () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  deleteAccount: vi.fn(),
}))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

const PROFILE = {
  username: 'sam',
  email: 'sam@example.com',
  date_joined: '2026-01-15T10:00:00Z',
  has_password: true,
  stats: { documents: 3, quizzes_taken: 4, average_score: 72.5 },
}

async function setup(profile = PROFILE) {
  getProfile.mockResolvedValue({ data: profile })
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { name: 'Your Profile' })
  return user
}

async function fillPasswordForm(user, current = 'OldPass#123', p1 = 'NewPass#2026', p2 = 'NewPass#2026') {
  await user.type(screen.getAllByPlaceholderText('Current password')[0], current)
  await user.type(screen.getByPlaceholderText('New password'), p1)
  await user.type(screen.getByPlaceholderText('Confirm new password'), p2)
  await user.click(screen.getByRole('button', { name: 'Update password' }))
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  describe('viewing the profile', () => {
    test('shows a loading message first', () => {
      getProfile.mockReturnValue(new Promise(() => {})) // never resolves
      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>,
      )

      expect(screen.getByText('Loading profile...')).toBeInTheDocument()
    })

    test('shows the user details, avatar initial and stats', async () => {
      await setup()

      expect(screen.getByText('sam')).toBeInTheDocument()
      expect(screen.getByText('sam@example.com')).toBeInTheDocument()
      expect(screen.getByText('S')).toBeInTheDocument()
      expect(screen.getByText('3')).toBeInTheDocument()
      expect(screen.getByText('4')).toBeInTheDocument()
      expect(screen.getByText('72.5%')).toBeInTheDocument()
    })

    test('shows a dash when there is no average score yet', async () => {
      await setup({ ...PROFILE, stats: { documents: 0, quizzes_taken: 0, average_score: null } })

      expect(screen.getByText('—')).toBeInTheDocument()
    })

    test('shows an error and a link back when loading fails', async () => {
      getProfile.mockRejectedValue(new Error('Network Error'))
      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>,
      )

      expect(await screen.findByText('Failed to load your profile')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
        'href',
        '/dashboard',
      )
    })
  })

  describe('editing the username', () => {
    test('saves the new username', async () => {
      updateProfile.mockResolvedValueOnce({ data: { ...PROFILE, username: 'sam_new' } })
      const user = await setup()

      const input = screen.getByPlaceholderText('Username')
      await user.clear(input)
      await user.type(input, '  sam_new  ')
      await user.click(screen.getByRole('button', { name: 'Save username' }))

      expect(updateProfile).toHaveBeenCalledWith({ username: 'sam_new' })
      expect(await screen.findByText('sam_new')).toBeInTheDocument()
      expect(toast.success).toHaveBeenCalledWith('Username updated')
    })

    test('shows an error when the username is empty', async () => {
      const user = await setup()

      await user.clear(screen.getByPlaceholderText('Username'))
      await user.click(screen.getByRole('button', { name: 'Save username' }))

      expect(screen.getByText('Username is required')).toBeInTheDocument()
      expect(updateProfile).not.toHaveBeenCalled()
    })

    test('shows the backend error when the username is taken', async () => {
      updateProfile.mockRejectedValueOnce({
        response: { status: 400, data: { username: ['A user with that username already exists.'] } },
      })
      const user = await setup()

      await user.type(screen.getByPlaceholderText('Username'), '2')
      await user.click(screen.getByRole('button', { name: 'Save username' }))

      expect(
        await screen.findByText('A user with that username already exists.'),
      ).toBeInTheDocument()
      expect(toast.error).toHaveBeenCalled()
    })

    test('falls back to a generic message when the error has no details', async () => {
      updateProfile.mockRejectedValueOnce(new Error('Network Error'))
      const user = await setup()

      await user.click(screen.getByRole('button', { name: 'Save username' }))

      expect(
        await screen.findByText('Could not update your username. Please try again.'),
      ).toBeInTheDocument()
    })
  })

  describe('changing the password', () => {
    test('shows an error when a field is empty', async () => {
      const user = await setup()

      await user.click(screen.getByRole('button', { name: 'Update password' }))

      expect(screen.getByText('All password fields are required')).toBeInTheDocument()
      expect(changePassword).not.toHaveBeenCalled()
    })

    test('shows an error when the new passwords do not match', async () => {
      const user = await setup()

      await fillPasswordForm(user, 'OldPass#123', 'NewPass#2026', 'Different#2026')

      expect(screen.getByText('New passwords do not match')).toBeInTheDocument()
      expect(changePassword).not.toHaveBeenCalled()
    })

    test('changes the password and stores the new token', async () => {
      changePassword.mockResolvedValueOnce({ data: { detail: 'ok', key: 'new-token' } })
      localStorage.setItem('authToken', 'old-token')
      const user = await setup()

      await fillPasswordForm(user)

      expect(changePassword).toHaveBeenCalledWith({
        old_password: 'OldPass#123',
        new_password1: 'NewPass#2026',
        new_password2: 'NewPass#2026',
      })
      expect(localStorage.getItem('authToken')).toBe('new-token')
      expect(toast.success).toHaveBeenCalledWith('Password changed')
      expect(screen.getByPlaceholderText('New password')).toHaveValue('')
    })

    test('shows the backend error when the current password is wrong', async () => {
      changePassword.mockRejectedValueOnce({
        response: { status: 400, data: { old_password: ['Your current password is incorrect.'] } },
      })
      localStorage.setItem('authToken', 'old-token')
      const user = await setup()

      await fillPasswordForm(user)

      expect(await screen.findByText('Your current password is incorrect.')).toBeInTheDocument()
      expect(localStorage.getItem('authToken')).toBe('old-token')
    })

    test('shows the rate limit message when the backend returns 429', async () => {
      changePassword.mockRejectedValueOnce({ response: { status: 429, data: {} } })
      const user = await setup()

      await fillPasswordForm(user)

      expect(
        await screen.findByText('Too many requests. Please try again later.'),
      ).toBeInTheDocument()
    })

    test('hides the form for accounts without a password', async () => {
      await setup({ ...PROFILE, has_password: false })

      expect(screen.queryByRole('button', { name: 'Update password' })).not.toBeInTheDocument()
      expect(screen.getByText(/does not have a password yet/i)).toBeInTheDocument()
    })
  })

  describe('deleting the account', () => {
    test('keeps the delete button disabled until DELETE is typed', async () => {
      const user = await setup()
      const button = screen.getByRole('button', { name: 'Delete my account' })

      expect(button).toBeDisabled()

      await user.type(screen.getByPlaceholderText('Type DELETE to confirm'), 'delete')
      expect(button).toBeDisabled()

      await user.clear(screen.getByPlaceholderText('Type DELETE to confirm'))
      await user.type(screen.getByPlaceholderText('Type DELETE to confirm'), 'DELETE')
      expect(button).toBeEnabled()
    })

    test('deletes the account, clears the session and goes to login', async () => {
      deleteAccount.mockResolvedValueOnce({})
      localStorage.setItem('authToken', 'token-123')
      const user = await setup()

      await user.type(screen.getByPlaceholderText('Type DELETE to confirm'), 'DELETE')
      await user.type(screen.getByPlaceholderText('Your password'), 'OldPass#123')
      await user.click(screen.getByRole('button', { name: 'Delete my account' }))

      expect(deleteAccount).toHaveBeenCalledWith({
        confirmation: 'DELETE',
        password: 'OldPass#123',
      })
      expect(localStorage.getItem('authToken')).toBeNull()
      expect(mockSetUser).toHaveBeenCalledWith(null)
      expect(mockNavigate).toHaveBeenCalledWith('/login')
    })

    test('does not ask for a password for accounts without one', async () => {
      deleteAccount.mockResolvedValueOnce({})
      const user = await setup({ ...PROFILE, has_password: false })

      expect(screen.queryByPlaceholderText('Your password')).not.toBeInTheDocument()

      await user.type(screen.getByPlaceholderText('Type DELETE to confirm'), 'DELETE')
      await user.click(screen.getByRole('button', { name: 'Delete my account' }))

      expect(deleteAccount).toHaveBeenCalledWith({ confirmation: 'DELETE', password: '' })
      expect(mockNavigate).toHaveBeenCalledWith('/login')
    })

    test('shows the backend error and stays signed in when the password is wrong', async () => {
      deleteAccount.mockRejectedValueOnce({
        response: { status: 400, data: { password: ['Your password is incorrect.'] } },
      })
      localStorage.setItem('authToken', 'token-123')
      const user = await setup()

      await user.type(screen.getByPlaceholderText('Type DELETE to confirm'), 'DELETE')
      await user.type(screen.getByPlaceholderText('Your password'), 'wrong')
      await user.click(screen.getByRole('button', { name: 'Delete my account' }))

      expect(await screen.findByText('Your password is incorrect.')).toBeInTheDocument()
      expect(localStorage.getItem('authToken')).toBe('token-123')
      expect(mockSetUser).not.toHaveBeenCalled()
      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })
})