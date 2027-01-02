import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Select } from './select'

describe('Select', () => {
  it('renders a native select with the select slot and base classes', () => {
    render(
      <Select aria-label="Pattern group">
        <option value="">All patterns</option>
      </Select>
    )
    const select = screen.getByRole('combobox', { name: 'Pattern group' })
    expect(select).toHaveAttribute('data-slot', 'select')
    expect(select).toHaveClass('h-12', 'rounded-xl', 'border-2', 'border-input', 'appearance-none', 'pr-10')
  })

  it('draws a decorative chevron that does not intercept clicks', () => {
    const { container } = render(
      <Select aria-label="Classroom">
        <option value="">No class</option>
      </Select>
    )
    const chevron = container.querySelector('svg')
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
    expect(chevron).toHaveClass('pointer-events-none')
  })

  it('forwards value, onChange, disabled, and id', () => {
    const onChange = vi.fn()
    render(
      <Select id="room" aria-label="Classroom" value="a" onChange={onChange} disabled>
        <option value="">No class</option>
        <option value="a">Period 2</option>
      </Select>
    )
    const select = screen.getByLabelText('Classroom')
    expect(select).toHaveValue('a')
    expect(select).toBeDisabled()
    expect(select).toHaveAttribute('id', 'room')
    fireEvent.change(select, { target: { value: '' } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('merges a custom className', () => {
    render(
      <Select aria-label="Classroom" className="custom-select">
        <option value="">No class</option>
      </Select>
    )
    expect(screen.getByRole('combobox')).toHaveClass('custom-select')
  })
})
