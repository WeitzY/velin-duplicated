import { test as setup, expect } from '@playwright/test'
import path from 'path'
import { fileURLToPath } from 'url'

// ES Module compatible __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const authFile = path.join(__dirname, '../playwright/.auth/user.json')

/**
 * Authentication Setup
 * 
 * This runs before all other tests to authenticate and save the session state.
 * Other tests can then reuse this authenticated state without logging in again.
 * 
 * Prerequisites:
 * 1. Create .env.test with E2E_TEST_EMAIL and E2E_TEST_PASSWORD
 * 2. Ensure the test user exists in your Supabase test database
 */
setup('authenticate', async ({ page }) => {
  const testEmail = process.env.E2E_TEST_EMAIL
  const testPassword = process.env.E2E_TEST_PASSWORD

  if (!testEmail || !testPassword) {
    throw new Error(
      'E2E_TEST_EMAIL and E2E_TEST_PASSWORD must be set in .env.test\n' +
      'Create a test user in your Supabase test database first.'
    )
  }

  // Navigate to login page
  await page.goto('/login')
  
  // Wait for the login form to be ready
  // We use .first() to avoid strict mode violations if multiple elements match
  await expect(
    page.getByRole('heading', { name: /velin|dashboard|sign in|log in|welcome/i }).first()
  ).toBeVisible({ timeout: 10000 })

  // Fill in login credentials using placeholder text (more reliable)
  await page.getByPlaceholder(/enter your email|email/i).fill(testEmail)
  await page.getByPlaceholder(/enter your password|password/i).fill(testPassword)

  // Submit the form
  await page.getByRole('button', { name: /sign in|log in|submit/i }).click()

  // Wait for successful login - should redirect to dashboard
  await expect(page).toHaveURL(/.*dashboard.*/, { timeout: 15000 })

  // Verify we're on the dashboard by checking for key elements
  await expect(page.getByText(/requests|dashboard/i).first()).toBeVisible({ timeout: 10000 })

  // Save the authenticated state to reuse in other tests
  await page.context().storageState({ path: authFile })
})

