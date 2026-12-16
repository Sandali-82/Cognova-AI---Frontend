import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import PasswordInput from './PasswordInput'

describe('PasswordInput', () => {
  test('hides the password by default', () => {
    render(<PasswordInput placeholder="Password" />)

    expect(screen.getByPlaceholderText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
  })

  test('shows the password after clicking the icon', async () => {
    const user = userEvent.setup()
    render(<PasswordInput placeholder="Password" />)

    await user.click(screen.getByRole('button', { name: 'Show password' }))

    expect(screen.getByPlaceholderText('Password')).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()
  })

  test('hides the password again on a second click', async () => {
    const user = userEvent.setup()
    render(<PasswordInput placeholder="Password" />)

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    await user.click(screen.getByRole('button', { name: 'Hide password' }))

    expect(screen.getByPlaceholderText('Password')).toHaveAttribute('type', 'password')
  })

  test('keeps the typed value when toggling visibility', async () => {
    const user = userEvent.setup()
    render(<PasswordInput placeholder="Password" />)

    await user.type(screen.getByPlaceholderText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Show password' }))

    expect(screen.getByPlaceholderText('Password')).toHaveValue('secret123')
  })

  test('passes extra props through to the input', () => {
    render(<PasswordInput placeholder="Password" autoComplete="new-password" />)

    expect(screen.getByPlaceholderText('Password')).toHaveAttribute('autocomplete', 'new-password')
  })

  test('does not submit the surrounding form when toggled', async () => {
    const onSubmit = vi.fn((e) => e.preventDefault())
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput placeholder="Password" />
      </form>,
    )

    await user.click(screen.getByRole('button', { name: 'Show password' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })
})