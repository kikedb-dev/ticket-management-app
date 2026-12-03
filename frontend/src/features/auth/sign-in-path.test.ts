import { describe, expect, it } from 'vitest'
import { safeRedirect, signInPath } from './sign-in-path'

describe('ruta de inicio de sesión', () => {
  it('recuerda la ruta a la que se quería entrar y el motivo', () => {
    expect(signInPath({ redirectTo: '/tickets/128?tab=comments', reason: 'expired' })).toBe(
      '/sign-in?redirect=%2Ftickets%2F128%3Ftab%3Dcomments&reason=expired',
    )
  })

  it('omite el regreso cuando es la portada de tickets', () => {
    expect(signInPath({ redirectTo: '/tickets' })).toBe('/sign-in')
    expect(signInPath()).toBe('/sign-in')
  })

  it('acepta rutas internas', () => {
    expect(safeRedirect('/tickets/5')).toBe('/tickets/5')
  })

  it.each([
    ['vacía', null],
    ['otro sitio', 'https://sitio-falso.example'],
    ['otro sitio sin protocolo', '//sitio-falso.example'],
    ['barra invertida', '/\\sitio-falso.example'],
    ['relativa', 'tickets'],
    ['el propio inicio de sesión', '/sign-in?redirect=/tickets'],
  ])('descarta un regreso no seguro (%s)', (_case, path) => {
    expect(safeRedirect(path)).toBe('/tickets')
  })
})
