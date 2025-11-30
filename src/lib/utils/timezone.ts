/**
 * Simplified timezone utilities for scheduling system
 * Uses browser's local time directly without complex timezone conversions
 */

import { parseISO } from 'date-fns'

/**
 * Common timezones for hotel operations
 * Ordered by geographical region
 */
export const COMMON_TIMEZONES = [
  // North America
  { value: 'America/New_York', label: 'Eastern Time (ET)', region: 'North America' },
  { value: 'America/Chicago', label: 'Central Time (CT)', region: 'North America' },
  { value: 'America/Denver', label: 'Mountain Time (MT)', region: 'North America' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)', region: 'North America' },
  { value: 'America/Phoenix', label: 'Arizona (MST)', region: 'North America' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)', region: 'North America' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)', region: 'North America' },
  
  // Europe
  { value: 'Europe/London', label: 'London (GMT/BST)', region: 'Europe' },
  { value: 'Europe/Paris', label: 'Paris (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Berlin (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Rome', label: 'Rome (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Madrid', label: 'Madrid (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Brussels', label: 'Brussels (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Zurich', label: 'Zurich (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Vienna', label: 'Vienna (CET/CEST)', region: 'Europe' },
  { value: 'Europe/Athens', label: 'Athens (EET/EEST)', region: 'Europe' },
  { value: 'Europe/Istanbul', label: 'Istanbul (TRT)', region: 'Europe' },
  { value: 'Europe/Moscow', label: 'Moscow (MSK)', region: 'Europe' },
  
  // Middle East
  { value: 'Asia/Dubai', label: 'Dubai (GST)', region: 'Middle East' },
  { value: 'Asia/Riyadh', label: 'Riyadh (AST)', region: 'Middle East' },
  { value: 'Asia/Jerusalem', label: 'Jerusalem (IST)', region: 'Middle East' },
  
  // Asia
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)', region: 'Asia' },
  { value: 'Asia/Seoul', label: 'Seoul (KST)', region: 'Asia' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)', region: 'Asia' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)', region: 'Asia' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)', region: 'Asia' },
  { value: 'Asia/Bangkok', label: 'Bangkok (ICT)', region: 'Asia' },
  { value: 'Asia/Kolkata', label: 'Mumbai/Delhi (IST)', region: 'Asia' },
  
  // Oceania
  { value: 'Australia/Sydney', label: 'Sydney (AEDT/AEST)', region: 'Oceania' },
  { value: 'Australia/Melbourne', label: 'Melbourne (AEDT/AEST)', region: 'Oceania' },
  { value: 'Australia/Perth', label: 'Perth (AWST)', region: 'Oceania' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZDT/NZST)', region: 'Oceania' },
  
  // South America
  { value: 'America/Sao_Paulo', label: 'São Paulo (BRT)', region: 'South America' },
  { value: 'America/Buenos_Aires', label: 'Buenos Aires (ART)', region: 'South America' },
  { value: 'America/Santiago', label: 'Santiago (CLT)', region: 'South America' },
  { value: 'America/Lima', label: 'Lima (PET)', region: 'South America' },
  
  // Africa
  { value: 'Africa/Cairo', label: 'Cairo (EET)', region: 'Africa' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (SAST)', region: 'Africa' },
  { value: 'Africa/Lagos', label: 'Lagos (WAT)', region: 'Africa' },
  { value: 'Africa/Nairobi', label: 'Nairobi (EAT)', region: 'Africa' },
] as const

/**
 * Get the user's current timezone using browser API
 */
export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch (error) {
    console.error('Failed to detect timezone:', error)
    return 'UTC' // Fallback to UTC
  }
}

/**
 * Check if a timezone string is valid
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone })
    return true
  } catch {
    return false
  }
}

/**
 * Get a human-readable relative time until scheduled date
 * @param utcTimestamp - ISO string in UTC
 * @returns String like "in 2 days" or "in 3 hours"
 */
export function getTimeUntilScheduled(utcTimestamp: string): string {
  try {
    const scheduledDate = parseISO(utcTimestamp)
    const now = new Date()
    const diffMs = scheduledDate.getTime() - now.getTime()
    
    if (diffMs < 0) {
      return 'Past due'
    }
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffDays > 0) {
      return `in ${diffDays} day${diffDays === 1 ? '' : 's'}`
    } else if (diffHours > 0) {
      return `in ${diffHours} hour${diffHours === 1 ? '' : 's'}`
    } else if (diffMinutes > 0) {
      return `in ${diffMinutes} minute${diffMinutes === 1 ? '' : 's'}`
    } else {
      return 'in less than a minute'
    }
  } catch (error) {
    console.error('Failed to calculate time until scheduled:', error)
    return 'Unknown'
  }
}

/**
 * Check if a local datetime input is in the past
 * @param localDateTime - String in format "YYYY-MM-DDTHH:mm"
 * @returns true if the time is in the past
 */
export function isLocalInputInPast(localDateTime: string, hotelTimezone?: string): boolean {
  try {
    if (hotelTimezone) {
      const utcIso = convertHotelTimeToUTC(localDateTime, hotelTimezone)
      return new Date(utcIso).getTime() <= Date.now()
    }
    const localDate = new Date(localDateTime)
    return localDate.getTime() <= Date.now()
  } catch (error) {
    console.error('Failed to compare scheduled datetime with current time:', error)
    return false
  }
}

/**
 * Get timezone label from value
 */
export function getTimezoneLabel(timezoneValue: string): string {
  const tz = COMMON_TIMEZONES.find(t => t.value === timezoneValue)
  return tz?.label || timezoneValue
}

/**
 * Group timezones by region for better UX in selects
 */
export function getGroupedTimezones() {
  const groups: Record<string, Array<{ value: string; label: string; region: string }>> = {}
  
  COMMON_TIMEZONES.forEach(tz => {
    if (!groups[tz.region]) {
      groups[tz.region] = []
    }
    const regionGroup = groups[tz.region]
    if (regionGroup) {
      regionGroup.push(tz)
    }
  })
  
  return groups
}

/**
 * Format date for datetime-local input
 * @param date - Date object
 * @returns String in format "YYYY-MM-DDTHH:mm"
 */
export function formatForDateTimeInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

/**
 * Format UTC timestamp as locale string in hotel timezone
 * @param utcTimestamp - ISO string in UTC
 * @param hotelTimezone - IANA timezone string (e.g., 'America/New_York')
 * @param options - Intl.DateTimeFormatOptions
 * @returns Formatted string in hotel's timezone
 */
export function formatInHotelTimezone(
  utcTimestamp: string | null | undefined,
  hotelTimezone: string,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }
): string {
  if (!utcTimestamp) return '—'
  
  try {
    const date = new Date(utcTimestamp)
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      timeZone: hotelTimezone,
    }).format(date)
  } catch (error) {
    console.error('Failed to format in hotel timezone:', error)
    return '—'
  }
}

/**
 * Format UTC timestamp as date only in hotel timezone
 * @param utcTimestamp - ISO string in UTC
 * @param hotelTimezone - IANA timezone string
 * @returns Formatted date string
 */
export function formatDateInHotelTimezone(
  utcTimestamp: string | null | undefined,
  hotelTimezone: string
): string {
  if (!utcTimestamp) return '—'
  
  return formatInHotelTimezone(utcTimestamp, hotelTimezone, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Format UTC timestamp as time only in hotel timezone
 * @param utcTimestamp - ISO string in UTC
 * @param hotelTimezone - IANA timezone string
 * @returns Formatted time string (HH:MM)
 */
export function formatTimeInHotelTimezone(
  utcTimestamp: string | null | undefined,
  hotelTimezone: string
): string {
  if (!utcTimestamp) return '—'
  
  return formatInHotelTimezone(utcTimestamp, hotelTimezone, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Convert local datetime input to UTC, accounting for hotel timezone
 * @param localDateTime - String in format "YYYY-MM-DDTHH:mm"
 * @param hotelTimezone - IANA timezone string
 * @returns ISO string in UTC
 */
type TimeZoneParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export function convertHotelTimeToUTC(localDateTime: string, hotelTimezone: string): string {
  try {
    const normalized = localDateTime.length === 16 ? `${localDateTime}:00` : localDateTime
    const referenceDate = new Date(`${normalized}Z`)
    const offset = getTimezoneOffsetMs(referenceDate, hotelTimezone)
    const utcMillis = referenceDate.getTime() - offset
    return new Date(utcMillis).toISOString()
  } catch (error) {
    console.error('Failed to convert hotel time to UTC:', error)
    return new Date(localDateTime).toISOString()
  }
}


/**
 * Convert UTC datetime input to hotel timezone for datetime-local input
 * @param utcTimestamp - ISO string in UTC
 * @param hotelTimezone - IANA timezone string
 * @returns String in format "YYYY-MM-DDTHH:mm" in hotel timezone
 */
export function convertUTCToHotelInput(utcTimestamp: string, hotelTimezone: string): string {
  try {
    const date = new Date(utcTimestamp)
    const parts = getTimeZoneParts(date, hotelTimezone)
    return `${parts.year}-${padNumber(parts.month)}-${padNumber(parts.day)}T${padNumber(parts.hour)}:${padNumber(parts.minute)}`
  } catch (error) {
    console.error('Failed to convert UTC to hotel input:', error)
    return formatForDateTimeInput(new Date(utcTimestamp))
  }
}

function getTimeZoneParts(date: Date, timeZone: string): TimeZoneParts {
  const defaults: TimeZoneParts = {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  formatter.formatToParts(date).forEach(part => {
    if (part.type === 'literal') return
    const key = part.type as keyof TimeZoneParts
    if (key in defaults) {
      const value = Number(part.value)
      if (!Number.isNaN(value)) {
        defaults[key] = value
      }
    }
  })

  return defaults
}

function padNumber(value: number): string {
  return String(value).padStart(2, '0')
}

function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getTimeZoneParts(date, timeZone)
  const asUTC = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  return asUTC - date.getTime()
}

/**
 * Calculate the next run time for a recurring task
 * Mirrors the database calculate_next_run function logic
 * @param frequency - daily, weekly, biweekly, or monthly
 * @param recurringTime - Time in HH:MM:SS format (hotel local time)
 * @param recurringDay - Day of week (0-6) for weekly/biweekly, or day of month (1-31) for monthly
 * @param hotelTimezone - IANA timezone string
 * @returns ISO string in UTC for the next run time
 */
export function calculateNextRunUTC(
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly',
  recurringTime: string,
  recurringDay: number | null,
  hotelTimezone: string
): string {
  const now = new Date()
  const localParts = getTimeZoneParts(now, hotelTimezone)
  
  // Parse the recurring time (HH:MM:SS)
  const [hours, minutes, seconds = 0] = recurringTime.split(':').map(Number)
  
  let targetDate: Date
  
  if (frequency === 'daily') {
    // Set to today at the recurring time in hotel timezone
    targetDate = new Date(Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day,
      hours,
      minutes,
      seconds
    ))
    
    // Adjust for timezone offset
    const offset = getTimezoneOffsetMs(targetDate, hotelTimezone)
    targetDate = new Date(targetDate.getTime() - offset)
    
    // If the time has already passed today, move to tomorrow
    if (targetDate <= now) {
      targetDate = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000)
    }
  } else if (frequency === 'weekly' || frequency === 'biweekly') {
    const targetDayOfWeek = (recurringDay ?? 0) % 7
    const currentDayOfWeek = now.getDay()
    
    // Calculate days until target day
    const daysUntil = (targetDayOfWeek - currentDayOfWeek + 7) % 7
    
    // Set to the target day at the recurring time
    const targetLocalDate = new Date(Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day + daysUntil,
      hours,
      minutes,
      seconds
    ))
    
    const offset = getTimezoneOffsetMs(targetLocalDate, hotelTimezone)
    targetDate = new Date(targetLocalDate.getTime() - offset)
    
    // If the time has already passed this week, move to next occurrence
    if (targetDate <= now) {
      const daysToAdd = frequency === 'weekly' ? 7 : 14
      targetDate = new Date(targetDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000)
    }
  } else if (frequency === 'monthly') {
    const targetDayOfMonth = Math.max(1, Math.min(recurringDay ?? 1, 31))
    
    // Get the current month's last day
    const daysInMonth = new Date(localParts.year, localParts.month, 0).getDate()
    const actualDay = Math.min(targetDayOfMonth, daysInMonth)
    
    // Set to the target day of this month at the recurring time
    const targetLocalDate = new Date(Date.UTC(
      localParts.year,
      localParts.month - 1,
      actualDay,
      hours,
      minutes,
      seconds
    ))
    
    const offset = getTimezoneOffsetMs(targetLocalDate, hotelTimezone)
    targetDate = new Date(targetLocalDate.getTime() - offset)
    
    // If the time has already passed this month, move to next month
    if (targetDate <= now) {
      const nextMonth = new Date(localParts.year, localParts.month, 1)
      const nextMonthParts = getTimeZoneParts(nextMonth, hotelTimezone)
      const daysInNextMonth = new Date(nextMonthParts.year, nextMonthParts.month, 0).getDate()
      const nextActualDay = Math.min(targetDayOfMonth, daysInNextMonth)
      
      const nextTargetDate = new Date(Date.UTC(
        nextMonthParts.year,
        nextMonthParts.month - 1,
        nextActualDay,
        hours,
        minutes,
        seconds
      ))
      
      const nextOffset = getTimezoneOffsetMs(nextTargetDate, hotelTimezone)
      targetDate = new Date(nextTargetDate.getTime() - nextOffset)
    }
  } else {
    throw new Error(`Invalid frequency: ${frequency}`)
  }
  
  return targetDate.toISOString()
}
