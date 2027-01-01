import { test, expect } from '@playwright/test'

import { ensureE2EUser, sessionCookie, E2E_USER_NAME } from './helpers/auth'

/**
 * Authenticated flows. Each test gets a real next-auth session (minted JWT,
 * see helpers/auth.ts) and a fresh E2E user record in DynamoDB Local.
 */
test.describe('authenticated flows', () => {
  test.beforeEach(async ({ context }) => {
    await ensureE2EUser()
    await context.addCookies([await sessionCookie()])
  })

  test('home shows the teacher dashboard', async ({ page }) => {
    // Seed a list: with no lists the dashboard shows a single create
    // action and hides Practice and Present.
    const response = await page.request.post('/api/lists', {
      data: {
        name: `E2E Dashboard ${Date.now()}`,
        patterns: [{ id: 'p1', sound: 'long a', pattern: 'ai', frequency: 'common', words: ['rain'] }],
      },
    })
    expect(response.ok()).toBe(true)
    await page.goto('/home')
    await expect(page.getByText(/my word lists/i)).toBeVisible()
    await expect(page.getByRole('button', { name: 'New list' })).toBeVisible()
    // The dashboard has Practice and Present links (Header also has them, so use first)
    await expect(page.getByRole('link', { name: /practice/i }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /present/i }).first()).toBeVisible()
  })

  test('list manager: creates a new pattern-based list', async ({ page }) => {
    await page.goto('/home')
    await page.getByRole('link', { name: /my spelling lists/i }).click()
    await expect(page).toHaveURL('/lists')

    // Create a new list on its own page. The full-page editor opens on save.
    await page.getByRole('button', { name: 'New list' }).first().click()
    await expect(page).toHaveURL('/lists/new')
    await page.getByLabel('List name').fill('E2E Week 1')
    await page.getByRole('button', { name: 'Create list' }).click()
    await expect(page).toHaveURL(/\/lists\//)

    // The editor opens. Add a pattern.
    await expect(page.getByText('Spelling patterns (0)')).toBeVisible()
    await page.getByRole('button', { name: 'Add a pattern', exact: true }).click()
    await expect(page.getByText('Spelling patterns (1)')).toBeVisible()

    // Fill in the pattern via the spelling text input.
    await page.getByLabel('Target sound').fill('long a')
    await page.getByLabel('Pattern spelling').fill('a_e')

    // Add a word.
    await page.getByLabel('New word').fill('cake')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByText('cake')).toBeVisible()

    // Edits auto-save; wait for the confirmation, then go back via the
    // history-aware back control, which names the page we came from
    // (the new-list form, issue #504).
    await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 15000 })
    await page.getByRole('button', { name: 'New word list' }).click()
    await expect(page).toHaveURL('/lists/new')

    // The new list shows up in the manager.
    await page.goto('/lists')
    await expect(page.getByText('E2E Week 1').first()).toBeVisible()
  })

  test('profile page opens and saves', async ({ page }) => {
    await page.goto('/home')

    await page.getByRole('button', { name: /menu/i }).click()
    await page.getByText('Profile').click()

    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading', { name: 'Profile', level: 1 })).toBeVisible()
    await expect(page.getByText('Signed in with Google')).toBeVisible()
    await expect(page.getByRole('heading', { name: E2E_USER_NAME })).toBeVisible()
    const nameInput = page.getByLabel(/full name/i)
    await expect(nameInput).toHaveValue(E2E_USER_NAME)

    await nameInput.fill('E2E Teacher Updated')
    // The profile auto-saves after a short debounce.
    await expect(page.getByText('Saved')).toBeVisible({ timeout: 10000 })
  })
})
