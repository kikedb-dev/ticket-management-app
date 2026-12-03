import { describe, expect, it } from 'vitest'
import { formatDateTime, timeZoneLabel } from './dates'

describe('fechas en hora de Chile', () => {
  it('convierte UTC a la hora de Chile con el formato de cada idioma', () => {
    expect(formatDateTime('2026-11-26T12:15:00+00:00', 'es')).toBe('26 nov, 09:15')
    expect(formatDateTime('2026-11-26T12:15:00+00:00', 'en')).toBe('Nov 26, 09:15')
  })

  it('incluye el año cuando se pide', () => {
    expect(formatDateTime('2026-12-01T20:56:00+00:00', 'es', { withYear: true })).toBe(
      '1 dic 2026, 17:56',
    )
    expect(formatDateTime('2026-12-01T20:56:00+00:00', 'en', { withYear: true })).toBe(
      'Dec 1, 2026, 17:56',
    )
  })

  it('cambia de día cuando corresponde', () => {
    // 02:30 UTC del 27 son las 23:30 del 26 en Chile.
    expect(formatDateTime('2026-11-27T02:30:00+00:00', 'es')).toBe('26 nov, 23:30')
  })

  it('indica el desfase de verano y de invierno', () => {
    expect(timeZoneLabel(new Date('2026-11-26T12:00:00Z'), 'es')).toBe('GMT-3')
    expect(timeZoneLabel(new Date('2026-07-01T12:00:00Z'), 'es')).toBe('GMT-4')
  })
})
