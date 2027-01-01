import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  AuthField,
  useAuthValidation,
  validateCode,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePassword,
} from './auth-field'

describe('auth field validators', () => {
  it('asks for a name only when blank', () => {
    expect(validateName('')).toBe('Enter your name.')
    expect(validateName('  ')).toBe('Enter your name.')
    expect(validateName('Jordan Lee')).toBeUndefined()
  })

  it('asks for an email, then checks its shape', () => {
    expect(validateEmail('')).toBe('Enter your email address.')
    expect(validateEmail('teacher@school')).toBe('That email address looks incomplete. Check it and try again.')
    expect(validateEmail('teacher school.org')).toBe('That email address looks incomplete. Check it and try again.')
    expect(validateEmail(' teacher@school.org ')).toBeUndefined()
  })

  it('only requires a sign-in password to be present', () => {
    expect(validatePassword('')).toBe('Enter your password.')
    expect(validatePassword('x')).toBeUndefined()
  })

  it('enforces the new-password rules the server checks', () => {
    expect(validateNewPassword('')).toBe('Choose a password.')
    const weak = 'Use at least 8 characters with uppercase, lowercase, a number, and a symbol.'
    expect(validateNewPassword('Short1!')).toBe(weak)
    expect(validateNewPassword('alllowercase1!')).toBe(weak)
    expect(validateNewPassword('ALLUPPERCASE1!')).toBe(weak)
    expect(validateNewPassword('NoNumberHere!')).toBe(weak)
    expect(validateNewPassword('NoSymbol123')).toBe(weak)
    expect(validateNewPassword('Strong1!')).toBeUndefined()
  })

  it('expects the 6-digit code from the email', () => {
    expect(validateCode('')).toBe('Enter the code from your email.')
    expect(validateCode('12345')).toBe('Enter the 6-digit code from your email.')
    expect(validateCode('12345a')).toBe('Enter the 6-digit code from your email.')
    expect(validateCode(' 123456 ')).toBeUndefined()
  })
})

function Harness({ onSubmit }: { onSubmit: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const validation = useAuthValidation({ email: validateEmail, password: validatePassword })
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (validation.validate({ email, password })) onSubmit()
      }}
    >
      <AuthField id="email" label="Email" error={validation.errors.email}>
        <Input
          id="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            validation.clearError('email')
          }}
          {...validation.inputProps('email')}
        />
      </AuthField>
      <AuthField id="password" label="Password" error={validation.errors.password} hint="Your current password.">
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            validation.clearError('password')
          }}
          {...validation.inputProps('password', 'password-hint')}
        />
      </AuthField>
      <button type="submit">Sign in</button>
    </form>
  )
}

describe('useAuthValidation with AuthField', () => {
  it('reserves the error line before any error exists', () => {
    const { container } = render(<Harness onSubmit={vi.fn()} />)
    const reserved = container.querySelector('#email-error')
    expect(reserved).toHaveClass('min-h-5')
    expect(reserved).toHaveTextContent('')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-describedby', 'password-hint')
  })

  it('shows one-line errors, describes them, and focuses the first on submit', () => {
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Enter your email address.')).toHaveAttribute('role', 'alert')
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAttribute('aria-describedby', 'email-error')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-describedby', 'password-hint password-error')
    expect(document.activeElement).toBe(email)
  })

  it('clears a field error as the teacher edits, then submits when valid', () => {
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'teacher@school.org' } })
    expect(screen.queryByText('Enter your email address.')).not.toBeInTheDocument()
    // The other field's error stays until it is edited.
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
