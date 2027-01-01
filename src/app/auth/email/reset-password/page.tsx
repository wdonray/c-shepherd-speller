'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-react'
import { EmailAuthCard } from '../_components/email-auth-card'
import { AuthFeedback } from '../_components/auth-feedback'
import { AuthField, useAuthValidation, validateCode, validateNewPassword } from '../_components/auth-field'
import { reportError } from '@/lib/report-error'

const ERROR_COPY: Record<string, string> = {
  'invalid-code': 'That code is not right. Check the email and try again.',
  'expired-code': 'That code has expired. Request a new one and try again.',
  'weak-password': 'Use at least 8 characters with uppercase, lowercase, a number, and a symbol.',
  'invalid-input': 'Enter the code and a new password, then try again.',
  'too-many-attempts': 'Too many attempts. Wait a few minutes and try again.',
}
const FALLBACK_ERROR = 'Something went wrong. Try again in a moment.'

function EmailResetPasswordForm() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [done, setDone] = useState(false)
  const validation = useAuthValidation({ code: validateCode, 'new-password': validateNewPassword })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorCode(null)
    if (!validation.validate({ code, 'new-password': newPassword })) return
    setIsLoading(true)
    try {
      const response = await fetch('/api/auth/email/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      })
      const body = (await response.json()) as { ok: boolean; code?: string }
      if (body.ok) {
        setDone(true)
        return
      }
      setErrorCode(body.code ?? 'server-error')
    } catch (error) {
      reportError(error, { location: 'EmailResetPassword.handleSubmit' })
      setErrorCode('server-error')
    } finally {
      setIsLoading(false)
    }
  }

  if (email.trim() === '') {
    return (
      <EmailAuthCard title="Choose a new password" subtitle="Enter the code from your email, then pick a new password.">
        <div className="flex w-full flex-col gap-5">
          <AuthFeedback tone="error">We need an email address to reset your password.</AuthFeedback>
          <Button asChild className="w-full">
            <Link href="/auth/email/forgot-password">Request a new code</Link>
          </Button>
        </div>
      </EmailAuthCard>
    )
  }

  if (done) {
    return (
      <EmailAuthCard title="Password updated" subtitle="Your new password is ready to use.">
        <div className="flex w-full flex-col gap-5">
          <AuthFeedback tone="success">Password changed. Sign in with the new one.</AuthFeedback>
          <Button asChild className="w-full">
            <Link href={`/auth/email/signin?email=${encodeURIComponent(email.trim())}`}>Continue to sign in</Link>
          </Button>
        </div>
      </EmailAuthCard>
    )
  }

  return (
    <EmailAuthCard title="Choose a new password" subtitle="Enter the code from your email, then pick a new password.">
      <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col gap-5">
        {errorCode ? <AuthFeedback tone="error">{ERROR_COPY[errorCode] ?? FALLBACK_ERROR}</AuthFeedback> : null}
        <p className="text-sm leading-6 text-muted-foreground">
          We sent a reset code to <span className="font-medium text-ink">{email}</span>.{' '}
          <Link href="/auth/email/forgot-password" className="underline underline-offset-4 hover:text-ink">
            Use a different email
          </Link>
        </p>
        <AuthField id="code" label="Reset code" error={validation.errors.code}>
          <Input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            placeholder="123456"
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              validation.clearError('code')
            }}
            disabled={isLoading}
            {...validation.inputProps('code')}
          />
        </AuthField>
        <AuthField
          id="new-password"
          label="New password"
          error={validation.errors['new-password']}
          hint="At least 8 characters, with uppercase, lowercase, a number, and a symbol."
        >
          <Input
            id="new-password"
            name="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value)
              validation.clearError('new-password')
            }}
            disabled={isLoading}
            {...validation.inputProps('new-password', 'new-password-hint')}
          />
        </AuthField>
        <Button type="submit" className="mt-2 w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Updating password...
            </>
          ) : (
            'Update password'
          )}
        </Button>
      </form>
    </EmailAuthCard>
  )
}

export default function EmailResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
          <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <EmailResetPasswordForm />
    </Suspense>
  )
}
