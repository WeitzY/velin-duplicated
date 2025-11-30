import { z } from 'zod'

// Password validation schema
export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-z]/, 'Must include lowercase')
  .regex(/[A-Z]/, 'Must include uppercase')
  .regex(/\d/, 'Must include a digit')

// Staff member creation schema
export const createStaffSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: passwordSchema,
  confirmPassword: z.string(),
  role: z.enum(['admin', 'staff']),
  department: z.string().min(2),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword']
})

// Staff member update schema (no password required)
export const updateStaffSchema = z.object({
  name: z.string().min(2),
  role: z.enum(['admin', 'staff']),
  department: z.string().min(2)
})

// Password change schema
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema.max(100, 'Password must not exceed 100 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

// Helper function to validate password
export function validatePassword(password: string, confirmPassword: string): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must include a lowercase letter')
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must include an uppercase letter')
  }
  if (!/\d/.test(password)) {
    errors.push('Password must include a digit')
  }
  if (password !== confirmPassword) {
    errors.push('Passwords do not match')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

