import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import Avatar from './Avatar'

describe('Avatar', () => {
  test('shows the first letter of the name in upper case', () => {
    render(<Avatar name="sam" />)

    expect(screen.getByText('S')).toBeInTheDocument()
  })

  test('ignores leading spaces', () => {
    render(<Avatar name="  kim" />)

    expect(screen.getByText('K')).toBeInTheDocument()
  })

  test('falls back to a question mark when the name is empty', () => {
    render(<Avatar name="" />)

    expect(screen.getByText('?')).toBeInTheDocument()
  })

  test('applies a custom size class', () => {
    const { container } = render(<Avatar name="sam" className="w-8 h-8 text-sm" />)

    expect(container.firstChild).toHaveClass('w-8', 'h-8')
  })
})