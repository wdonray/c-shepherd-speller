import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RulesVisibilityToggle from './RulesVisibilityToggle'

describe('RulesVisibilityToggle', () => {
  it('keeps a stable accessible name and pressed state when rules are shown', () => {
    render(<RulesVisibilityToggle showRules={true} onToggle={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Show rules' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps a stable accessible name and unpressed state when rules are hidden', () => {
    render(<RulesVisibilityToggle showRules={false} onToggle={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Show rules' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onToggle when clicked', () => {
    const onToggle = vi.fn()
    render(<RulesVisibilityToggle showRules={true} onToggle={onToggle} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show rules' }))
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('shows a visible text label when showLabel is set', () => {
    render(<RulesVisibilityToggle showRules={true} onToggle={vi.fn()} showLabel />)
    expect(screen.getByText('Rules')).toBeInTheDocument()
  })

  it('stays icon-only by default', () => {
    render(<RulesVisibilityToggle showRules={true} onToggle={vi.fn()} />)
    expect(screen.queryByText('Rules')).not.toBeInTheDocument()
  })

  it('renders without a tooltip when showTooltip is false', async () => {
    render(<RulesVisibilityToggle showRules={true} onToggle={vi.fn()} showTooltip={false} />)
    fireEvent.focus(screen.getByRole('button', { name: 'Show rules' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
