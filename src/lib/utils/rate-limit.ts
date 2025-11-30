/**
 * Simple in-memory rate limiter for API routes
 * For production with multiple instances, use Redis-based rate limiting (Upstash)
 * 
 * This provides basic protection against brute force attacks.
 * For DDoS protection, use Cloudflare or Vercel's built-in protection.
 */

interface RateLimitEntry {
  count: number
  resetAt: number
}

// In-memory store (works for single instance deployments)
const rateLimitStore = new Map<string, RateLimitEntry>()

// Cleanup old entries periodically
const CLEANUP_INTERVAL = 60 * 1000 // 1 minute
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key)
    }
  }
}, CLEANUP_INTERVAL)

export interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  maxRequests: number
  /** Time window in seconds */
  windowSec: number
  /** Unique identifier for this limiter (e.g., 'login', 'password-reset') */
  identifier: string
}

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetAt: number
}

/**
 * Check if a request should be rate limited
 * @param key - Unique key for the request (e.g., IP address, user ID)
 * @param config - Rate limit configuration
 * @returns Result indicating if the request is allowed
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now()
  const windowMs = config.windowSec * 1000
  const storeKey = `${config.identifier}:${key}`

  const entry = rateLimitStore.get(storeKey)

  // No existing entry or window expired - create new entry
  if (!entry || entry.resetAt < now) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + windowMs,
    }
    rateLimitStore.set(storeKey, newEntry)
    return {
      success: true,
      remaining: config.maxRequests - 1,
      resetAt: newEntry.resetAt,
    }
  }

  // Within window - check limit
  if (entry.count >= config.maxRequests) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
    }
  }

  // Increment count
  entry.count++
  return {
    success: true,
    remaining: config.maxRequests - entry.count,
    resetAt: entry.resetAt,
  }
}

/**
 * Get client identifier from request headers
 * Uses a hash of the IP for GDPR compliance (no raw IP stored)
 * Works with Vercel, Cloudflare, and direct connections
 */
export function getClientIp(request: Request): string {
  let ip = 'unknown'
  
  // Cloudflare
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp) ip = cfIp
  // Vercel
  else {
    const xRealIp = request.headers.get('x-real-ip')
    if (xRealIp) ip = xRealIp
    else {
      // X-Forwarded-For (first IP in chain)
      const forwardedFor = request.headers.get('x-forwarded-for')
      if (forwardedFor) {
        const firstIp = forwardedFor.split(',')[0]?.trim()
        if (firstIp) ip = firstIp
      }
    }
  }

  // Hash the IP for GDPR compliance - we don't store raw IPs
  // Simple hash function (not cryptographic, just for anonymization)
  return hashString(ip)
}

/**
 * Simple non-cryptographic hash for anonymizing IPs
 * We don't need reversibility, just consistency for rate limiting
 */
function hashString(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return 'h' + Math.abs(hash).toString(36)
}

// Pre-configured rate limiters for common use cases
export const rateLimiters = {
  // Strict: 5 attempts per 15 minutes (login, password reset)
  auth: { maxRequests: 5, windowSec: 900, identifier: 'auth' },
  
  // Moderate: 10 requests per minute (staff invite, delete)
  sensitive: { maxRequests: 10, windowSec: 60, identifier: 'sensitive' },
  
  // Lenient: 60 requests per minute (general API)
  api: { maxRequests: 60, windowSec: 60, identifier: 'api' },
}

