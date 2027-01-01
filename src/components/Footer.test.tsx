import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Footer } from './Footer'

describe('Footer', () => {
  it('renders a footer landmark', () => {
    render(<Footer />)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('renders the donray.dev link opening in a new tab', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'donray.dev' })
    expect(link).toHaveAttribute('href', 'https://www.donray.dev/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders the LinkedIn link opening in a new tab', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'LinkedIn' })
    expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/donrayxwilliams/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders the tagline', () => {
    render(<Footer />)
    expect(screen.getByText('PatternSpell. Made for elementary classrooms.')).toBeInTheDocument()
  })

  it('renders the Privacy Policy link, with the same label as the landing footer', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'Privacy Policy' })
    expect(link).toHaveAttribute('href', '/privacy')
    expect(link).not.toHaveAttribute('target', '_blank')
  })

  it('renders the Terms of Service link, with the same label as the landing footer', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'Terms of Service' })
    expect(link).toHaveAttribute('href', '/terms')
    expect(link).not.toHaveAttribute('target', '_blank')
  })

  it('renders the Buy me a coffee button opening in a new tab', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'Buy me a coffee' })
    expect(link).toHaveAttribute('href', 'https://buymeacoffee.com/donrayxwils')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })
})
