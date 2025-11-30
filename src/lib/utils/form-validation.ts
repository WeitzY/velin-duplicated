import { z } from 'zod'
import { sanitizeTextInput, sanitizeDigits } from '@/lib/utils'

/**
 * Common form validation utilities
 */

export interface ValidationResult<T> {
  success: boolean
  data?: T
  error?: string
}

/**
 * Validate and sanitize a form with a given schema
 */
export function validateForm<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown
): ValidationResult<z.infer<T>> {
  try {
    const parsed = schema.parse(data)
    return { success: true, data: parsed }
  } catch (e) {
    if (e instanceof z.ZodError) {
      const issue = e.issues?.[0]
      return {
        success: false,
        error: (issue && issue.message) || 'Invalid input',
      }
    }
    return { success: false, error: 'Validation failed' }
  }
}

/**
 * Create a request schema for a given list of departments
 */
export function createRequestSchema(departments: string[]) {
  return z.object({
    guestName: z.string().max(100).optional(),
    roomNumber: z.string().regex(/^\d{1,4}$/, 'Room number must be 1-4 digits'),
    department: z.enum(departments as [string, ...string[]], 'Please select a department'),
    description: z.string().min(5, 'Description too short').max(1000),
  })
}

/**
 * Sanitize request form data
 */
export function sanitizeRequestData(formData: {
  guestName: string
  roomNumber: string
  department: string
  description: string
}) {
  const sanitizedGuestName = sanitizeTextInput(formData.guestName, { maxLength: 100 })
  return {
    guestName: sanitizedGuestName ? sanitizedGuestName : undefined,
    roomNumber: sanitizeDigits(formData.roomNumber, 4),
    department: formData.department,
    description: sanitizeTextInput(formData.description, { allowNewlines: true, maxLength: 1000 }),
  }
}

