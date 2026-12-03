import { describe, expect, it } from 'vitest'
import { charCount, formatNumber } from './text'

describe('conteo de caracteres', () => {
  it('cuenta caracteres reales, como mb_strlen de PHP', () => {
    expect('🙂'.length).toBe(2)
    expect(charCount('🙂')).toBe(1)
    expect(charCount('Ñandú 🙂')).toBe(7)
    expect(charCount('')).toBe(0)
  })
})

describe('números', () => {
  it('agrupa los miles siempre, también con cuatro cifras', () => {
    expect(formatNumber(5000, 'es')).toBe('5.000')
    expect(formatNumber(10000, 'es')).toBe('10.000')
    expect(formatNumber(150, 'es')).toBe('150')
    expect(formatNumber(5000, 'en')).toBe('5,000')
  })
})
