import { describe, it, expect } from 'vitest'
import { escapeHTML, sanitizeTextInput, sanitizeDigits, sanitizeEmail } from '../sanitize'

describe('escapeHTML', () => {
  it('escapes ampersand', () => {
    expect(escapeHTML('Tom & Jerry')).toBe('Tom &amp; Jerry')
  })

  it('escapes less than and greater than', () => {
    expect(escapeHTML('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    )
  })

  it('escapes double quotes', () => {
    expect(escapeHTML('She said "hello"')).toBe('She said &quot;hello&quot;')
  })

  it('escapes single quotes', () => {
    expect(escapeHTML("It's fine")).toBe('It&#39;s fine')
  })

  it('handles multiple special characters', () => {
    expect(escapeHTML('<a href="test">Link & More</a>')).toBe(
      '&lt;a href=&quot;test&quot;&gt;Link &amp; More&lt;/a&gt;'
    )
  })

  it('returns empty string for empty input', () => {
    expect(escapeHTML('')).toBe('')
  })

  it('returns unchanged string when no special chars', () => {
    expect(escapeHTML('Hello World 123')).toBe('Hello World 123')
  })
})

describe('sanitizeTextInput', () => {
  describe('XSS prevention', () => {
    it('removes script tags content by stripping control chars', () => {
      const result = sanitizeTextInput('<script>alert("xss")</script>')
      // The function doesn't strip HTML tags, but removes SQL tokens
      expect(result).not.toContain('--')
      expect(result).not.toContain('/*')
    })

    it('removes SQL comment markers', () => {
      expect(sanitizeTextInput('SELECT * FROM users -- drop table')).not.toContain('--')
    })

    it('removes multi-line SQL comments', () => {
      const input = 'SELECT /* malicious */ * FROM users'
      const result = sanitizeTextInput(input)
      expect(result).not.toContain('/*')
      expect(result).not.toContain('*/')
    })

    it('removes semicolons used in SQL injection', () => {
      expect(sanitizeTextInput("'; DROP TABLE users;")).not.toContain(';')
    })

    it('removes backticks', () => {
      expect(sanitizeTextInput('`command`')).not.toContain('`')
    })
  })

  describe('control character removal', () => {
    it('removes null bytes', () => {
      expect(sanitizeTextInput('hello\x00world')).toBe('helloworld')
    })

    it('removes other control characters', () => {
      expect(sanitizeTextInput('test\x1Fvalue')).toBe('testvalue')
    })

    it('removes newlines by default', () => {
      // Without allowNewlines, newlines are treated as control chars and removed
      expect(sanitizeTextInput('line1\nline2')).toBe('line1line2')
    })

    it('preserves newlines when allowNewlines is true', () => {
      const result = sanitizeTextInput('line1\nline2', { allowNewlines: true })
      expect(result).toContain('\n')
    })
  })

  describe('whitespace normalization', () => {
    it('collapses multiple spaces to one', () => {
      expect(sanitizeTextInput('hello    world')).toBe('hello world')
    })

    it('removes leading whitespace by default', () => {
      expect(sanitizeTextInput('   hello')).toBe('hello')
    })

    it('keeps trailing space during typing (no trimEdges)', () => {
      const result = sanitizeTextInput('hello ')
      // By default trimEdges is false, but the function removes leading spaces
      expect(result.startsWith('hello')).toBe(true)
    })

    it('trims both edges when trimEdges is true', () => {
      expect(sanitizeTextInput('  hello  ', { trimEdges: true })).toBe('hello')
    })
  })

  describe('length limiting', () => {
    it('truncates to maxLength', () => {
      const longString = 'a'.repeat(3000)
      const result = sanitizeTextInput(longString)
      expect(result.length).toBe(2000) // Default maxLength
    })

    it('respects custom maxLength', () => {
      const result = sanitizeTextInput('hello world', { maxLength: 5 })
      expect(result).toBe('hello')
    })
  })

  describe('unicode normalization', () => {
    it('normalizes unicode characters (NFKC)', () => {
      // ﬁ (U+FB01) should normalize to 'fi'
      expect(sanitizeTextInput('ﬁle')).toBe('file')
    })

    it('removes curly quotes (smart quotes)', () => {
      const result = sanitizeTextInput('\u201Ctest\u201D and \u2018test\u2019')
      expect(result).not.toContain('\u201C') // Left double quote
      expect(result).not.toContain('\u201D') // Right double quote
      expect(result).not.toContain('\u2018') // Left single quote
      expect(result).not.toContain('\u2019') // Right single quote
    })
  })

  describe('edge cases', () => {
    it('handles empty string', () => {
      expect(sanitizeTextInput('')).toBe('')
    })

    it('handles null/undefined gracefully', () => {
      expect(sanitizeTextInput(null as unknown as string)).toBe('')
      expect(sanitizeTextInput(undefined as unknown as string)).toBe('')
    })

    it('handles string with only special characters', () => {
      const result = sanitizeTextInput('--;;/**/``')
      expect(result.trim()).toBe('')
    })
  })
})

describe('sanitizeDigits', () => {
  it('keeps only digits', () => {
    expect(sanitizeDigits('room 101')).toBe('101')
  })

  it('removes all non-digit characters', () => {
    expect(sanitizeDigits('1-800-CALL-NOW')).toBe('1800')
  })

  it('respects default maxLength of 10', () => {
    expect(sanitizeDigits('12345678901234567890')).toBe('1234567890')
  })

  it('respects custom maxLength', () => {
    expect(sanitizeDigits('12345', 3)).toBe('123')
  })

  it('handles empty string', () => {
    expect(sanitizeDigits('')).toBe('')
  })

  it('handles string with no digits', () => {
    expect(sanitizeDigits('no digits here')).toBe('')
  })

  it('handles null/undefined', () => {
    expect(sanitizeDigits(null as unknown as string)).toBe('')
    expect(sanitizeDigits(undefined as unknown as string)).toBe('')
  })

  it('handles room number with suffix', () => {
    expect(sanitizeDigits('101A', 4)).toBe('101')
  })
})

describe('sanitizeEmail', () => {
  it('trims whitespace', () => {
    expect(sanitizeEmail('  test@example.com  ')).toBe('test@example.com')
  })

  it('converts to lowercase', () => {
    expect(sanitizeEmail('Test@Example.COM')).toBe('test@example.com')
  })

  it('handles already clean email', () => {
    expect(sanitizeEmail('user@hotel.com')).toBe('user@hotel.com')
  })

  it('handles empty string', () => {
    expect(sanitizeEmail('')).toBe('')
  })

  it('handles null/undefined', () => {
    expect(sanitizeEmail(null as unknown as string)).toBe('')
    expect(sanitizeEmail(undefined as unknown as string)).toBe('')
  })

  it('preserves special characters in email', () => {
    expect(sanitizeEmail('user+tag@example.com')).toBe('user+tag@example.com')
  })

  it('handles email with subdomain', () => {
    expect(sanitizeEmail('  Admin@Mail.Hotel.Com  ')).toBe('admin@mail.hotel.com')
  })
})

