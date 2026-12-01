import { describe, expect, it } from 'vitest'
import { charCount } from './text'

describe('conteo de caracteres', () => {
  it('cuenta caracteres reales, como mb_strlen de PHP', () => {
    expect('🙂'.length).toBe(2)
    expect(charCount('🙂')).toBe(1)
    expect(charCount('Ñandú 🙂')).toBe(7)
    expect(charCount('')).toBe(0)
  })
})
