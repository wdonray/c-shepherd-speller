import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import WordUnderlineToggle from './WordUnderlineToggle'

describe('WordUnderlineToggle', () => {
  it('keeps a stable accessible name and pressed state when underlines are shown', () => {
    render(<WordUnderlineToggle showUnderlines={true} onToggle={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Show word underlines' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps a stable accessible name and unpressed state when underlines are hidden', () => {
    render(<WordUnderlineToggle showUnderlines={false} onToggle={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Show word underlines' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onToggle when clicked', () => {
    const onToggle = vi.fn()
    render(<WordUnderlineToggle showUnderlines={false} onToggle={onToggle} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show word underlines' }))
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('shows a visible text label when showLabel is set', () => {
    render(<WordUnderlineToggle showUnderlines={false} onToggle={vi.fn()} showLabel />)
    expect(screen.getByText('Underlines')).toBeInTheDocument()
  })

  it('stays icon-only by default', () => {
    render(<WordUnderlineToggle showUnderlines={false} onToggle={vi.fn()} />)
    expect(screen.queryByText('Underlines')).not.toBeInTheDocument()
  })

  it('renders without a tooltip when showTooltip is false', async () => {
    render(<WordUnderlineToggle showUnderlines={false} onToggle={vi.fn()} showTooltip={false} />)
    fireEvent.focus(screen.getByRole('button', { name: 'Show word underlines' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
