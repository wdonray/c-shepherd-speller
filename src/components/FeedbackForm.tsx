'use client'

import { useRef, useState } from 'react'
import { CircleCheck, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  FeedbackSchema,
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_ATTACHMENT_MAX_SIZE,
  FEEDBACK_ATTACHMENT_MIME_TYPES,
  type FeedbackType,
} from '@/models/Feedback'
import { cn } from '@/lib/utils'
import { reportError } from '@/lib/report-error'
import TurnstileWidget, { type TurnstileHandle } from '@/app/auth/email/_components/turnstile-widget'

const SUBJECT_MAX = 120
const DETAILS_MAX = 5000

const TYPE_DESCRIPTIONS: Record<FeedbackType, string> = {
  issue: 'Something is not working the way it should.',
  feature: 'An idea for something new in PatternSpell.',
}

/**
 * "Report an issue / Request a feature" form. Posts to /api/feedback, which
 * emails the message to Donray with the reporter's address and app version.
 */
export default function FeedbackForm() {
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('issue')
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  // Honeypot: hidden from real users; bots that fill every field trip it.
  const [website, setWebsite] = useState('')
  // Optional screenshot. Validated on select; the server validates again.
  const [attachment, setAttachment] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ subject?: string; details?: string; attachment?: string }>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileHandle>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  function reset() {
    setFeedbackType('issue')
    setSubject('')
    setDetails('')
    setWebsite('')
    // No need to clear the file input element: reset only runs from the
    // success view, where the form is unmounted, so it remounts empty.
    setAttachment(null)
    setFieldErrors({})
    setSubmitError(null)
    setSent(false)
  }

  function handleAttachmentChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (!file) {
      setAttachment(null)
      setFieldErrors((prev) => ({ ...prev, attachment: undefined }))
      return
    }
    if (!(FEEDBACK_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
      e.target.value = ''
      setAttachment(null)
      setFieldErrors((prev) => ({ ...prev, attachment: 'Attachments must be PNG, JPEG, GIF, or WebP images.' }))
      return
    }
    if (file.size > FEEDBACK_ATTACHMENT_MAX_SIZE) {
      e.target.value = ''
      setAttachment(null)
      setFieldErrors((prev) => ({ ...prev, attachment: 'Attachments must be 5 MB or smaller.' }))
      return
    }
    setAttachment(file)
    setFieldErrors((prev) => ({ ...prev, attachment: undefined }))
  }

  function clearAttachment() {
    // The input is always mounted alongside the Remove button that calls
    // this, so the ref is set (same pattern as ImportExportDialog).
    ;(attachmentInputRef.current as HTMLInputElement).value = ''
    setAttachment(null)
    setFieldErrors((prev) => ({ ...prev, attachment: undefined }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending) return
    const parsed = FeedbackSchema.safeParse({ type: feedbackType, subject, details })
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors
      setFieldErrors({ subject: flat.subject?.[0], details: flat.details?.[0] })
      return
    }
    setFieldErrors({})
    setSending(true)
    setSubmitError(null)
    try {
      // Invisible Turnstile challenge; skipped entirely when no site key is
      // configured (local dev). The server enforces the token in production.
      let turnstileToken: string | undefined
      if (turnstileSiteKey) {
        turnstileToken = (await turnstileRef.current?.execute()) ?? undefined
        if (!turnstileToken) {
          setSubmitError('Could not verify you are human. Please try again.')
          return
        }
      }
      const form = new FormData()
      form.set('type', parsed.data.type)
      form.set('subject', parsed.data.subject)
      form.set('details', parsed.data.details)
      form.set('website', website)
      if (turnstileToken) form.set('turnstileToken', turnstileToken)
      if (attachment) form.set('attachment', attachment)
      const res = await fetch('/api/feedback', { method: 'POST', body: form })
      if (res.status === 429) {
        setSubmitError('You have sent a few messages recently. Please wait a little while and try again.')
      } else if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        setSubmitError(body?.error ?? 'Something went wrong sending your message. Please try again.')
      } else {
        setSent(true)
      }
    } catch (err) {
      reportError(err, { location: 'FeedbackForm.handleSubmit' })
      setSubmitError('Something went wrong sending your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl border-2 border-line bg-card p-8 text-center">
        <CircleCheck className="mx-auto size-12 text-leaf" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold text-ink">Message sent</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
          Thanks for the feedback. Every message is read by the person who builds PatternSpell.
        </p>
        <Button className="mt-6" variant="secondary" onClick={reset}>
          Send another message
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <fieldset>
        <legend className="text-[15px] font-semibold text-ink">What is this about?</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {(['issue', 'feature'] as const).map((value) => (
            <label
              key={value}
              className={cn(
                'cursor-pointer rounded-xl border-2 p-4 transition outline-none focus-within:ring-[3px] focus-within:ring-ring/40',
                feedbackType === value
                  ? 'border-sky-deep bg-sky-soft/40'
                  : 'border-line bg-card hover:border-muted-foreground/50'
              )}
            >
              <input
                type="radio"
                name="feedback-type"
                value={value}
                checked={feedbackType === value}
                onChange={() => setFeedbackType(value)}
                className="sr-only"
              />
              <span className="block text-[15px] font-bold text-ink">{FEEDBACK_TYPE_LABELS[value]}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{TYPE_DESCRIPTIONS[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="feedback-subject">Subject</Label>
          <span className="text-xs text-muted-foreground" aria-hidden="true">
            {subject.length}/{SUBJECT_MAX}
          </span>
        </div>
        <Input
          id="feedback-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Printing cuts off the last column"
          maxLength={SUBJECT_MAX}
          aria-invalid={fieldErrors.subject ? true : undefined}
          aria-describedby={fieldErrors.subject ? 'feedback-subject-error' : undefined}
        />
        {fieldErrors.subject && (
          <p id="feedback-subject-error" role="alert" className="text-sm font-medium text-destructive">
            {fieldErrors.subject}
          </p>
        )}
      </div>
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="feedback-details">Details</Label>
          <span className="text-xs text-muted-foreground" aria-hidden="true">
            {details.length}/{DETAILS_MAX}
          </span>
        </div>
        <Textarea
          id="feedback-details"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="What happened, what did you expect, and the steps to see it again. For a feature, describe what it would do for your classroom."
          rows={6}
          maxLength={DETAILS_MAX}
          aria-invalid={fieldErrors.details ? true : undefined}
          aria-describedby={fieldErrors.details ? 'feedback-details-error' : undefined}
        />
        {fieldErrors.details && (
          <p id="feedback-details-error" role="alert" className="text-sm font-medium text-destructive">
            {fieldErrors.details}
          </p>
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="feedback-attachment">Screenshot (optional)</Label>
        {/* Styled upload button in place of the native file input look. The
            real input stays in the DOM with its label; it leaves the tab
            order because the button is the keyboard path to the picker. */}
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => attachmentInputRef.current?.click()}
            className={fieldErrors.attachment ? 'border-destructive' : undefined}
          >
            <Upload className="size-4" aria-hidden="true" />
            {attachment ? 'Change screenshot' : 'Choose screenshot'}
          </Button>
          <span className="min-w-0 truncate text-sm text-muted-foreground" aria-live="polite">
            {attachment ? attachment.name : 'No file chosen'}
          </span>
          {attachment && (
            <Button type="button" variant="ghost" size="sm" onClick={clearAttachment}>
              Remove
            </Button>
          )}
        </div>
        <input
          ref={attachmentInputRef}
          id="feedback-attachment"
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          onChange={handleAttachmentChange}
          tabIndex={-1}
          className="sr-only"
          aria-invalid={fieldErrors.attachment ? true : undefined}
          aria-describedby={fieldErrors.attachment ? 'feedback-attachment-error' : 'feedback-attachment-hint'}
        />
        <p id="feedback-attachment-hint" className="text-sm text-muted-foreground">
          Add one screenshot to show what you saw. PNG, JPEG, GIF, or WebP, up to 5 MB.
        </p>
        {fieldErrors.attachment && (
          <p id="feedback-attachment-error" role="alert" className="text-sm font-medium text-destructive">
            {fieldErrors.attachment}
          </p>
        )}
      </div>
      {submitError && (
        <p role="alert" className="text-[15px] font-medium text-destructive">
          {submitError}
        </p>
      )}
      {/* Honeypot: positioned off-screen, never focusable, ignored by assistive tech. */}
      <div aria-hidden="true" className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          name="website"
          type="text"
          autoComplete="off"
          tabIndex={-1}
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>
      {turnstileSiteKey ? <TurnstileWidget ref={turnstileRef} siteKey={turnstileSiteKey} /> : null}
      <div>
        <div className="flex justify-end">
          <Button type="submit" disabled={sending}>
            {sending ? 'Sending...' : 'Send message'}
          </Button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Your message is emailed to the PatternSpell developer along with your email address and the app version, so it
          can be followed up if needed.
        </p>
      </div>
    </form>
  )
}
