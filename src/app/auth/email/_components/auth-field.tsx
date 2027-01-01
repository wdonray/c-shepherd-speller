'use client'

import { useRef, useState } from 'react'
import { Label } from '@/components/ui/label'

/*
 * Shared inline validation for the email auth pages (design audit
 * finding 12). Native browser bubbles are replaced with one-line errors
 * under each field: the error line is always rendered at a fixed height,
 * so an error appearing never shifts the form. Wording is blameless and
 * says what to do next. Server error mapping stays on each page; this
 * only covers what the teacher can fix before submitting.
 */

export type FieldValidator = (value: string) => string | undefined

export function validateName(value: string): string | undefined {
  return value.trim() === '' ? 'Enter your name.' : undefined
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim()
  if (email === '') return 'Enter your email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'That email address looks incomplete. Check it and try again.'
  }
  return undefined
}

/** Sign-in password: presence only. Strength rules belong to account creation. */
export function validatePassword(value: string): string | undefined {
  return value === '' ? 'Enter your password.' : undefined
}

export function validateNewPassword(value: string): string | undefined {
  if (value === '') return 'Choose a password.'
  const strong =
    value.length >= 8 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value)
  return strong ? undefined : 'Use at least 8 characters with uppercase, lowercase, a number, and a symbol.'
}

export function validateCode(value: string): string | undefined {
  if (value.trim() === '') return 'Enter the code from your email.'
  return /^\d{6}$/.test(value.trim()) ? undefined : 'Enter the 6-digit code from your email.'
}

/**
 * Field errors keyed by input id, plus the submit-time check that fills
 * them and moves focus to the first field that needs attention.
 */
export function useAuthValidation<T extends string>(validators: Record<T, FieldValidator>) {
  const [errors, setErrors] = useState<Partial<Record<T, string>>>({})
  const inputRefs = useRef<Partial<Record<T, HTMLInputElement | null>>>({})

  function validate(values: Record<T, string>): boolean {
    const next: Partial<Record<T, string>> = {}
    for (const name of Object.keys(validators) as T[]) {
      const message = validators[name](values[name])
      if (message) next[name] = message
    }
    setErrors(next)
    const first = (Object.keys(validators) as T[]).find((name) => next[name])
    if (first) {
      inputRefs.current[first]?.focus()
      return false
    }
    return true
  }

  /** Clear one field's error as the teacher edits it. */
  function clearError(name: T) {
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  /** Props to spread on the field's Input: ref, invalid state, described-by. */
  function inputProps(name: T, hintId?: string) {
    const describedBy = [hintId, errors[name] ? `${name}-error` : undefined].filter(Boolean).join(' ')
    return {
      ref: (element: HTMLInputElement | null) => {
        inputRefs.current[name] = element
      },
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': describedBy === '' ? undefined : describedBy,
    }
  }

  return { errors, validate, clearError, inputProps }
}

/**
 * One labeled auth field with its reserved error line. The error paragraph
 * renders even when empty (fixed one-line height), so the submit button
 * and everything below stay put when an error appears or clears.
 */
export function AuthField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <p
        id={`${id}-error`}
        role={error ? 'alert' : undefined}
        className="min-h-5 text-sm leading-5 font-medium text-destructive"
      >
        {error ?? ''}
      </p>
      {hint ? (
        <p id={`${id}-hint`} className="-mt-1 text-[13px] leading-5 text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
