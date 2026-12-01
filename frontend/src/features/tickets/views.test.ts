import { describe, expect, it } from 'vitest'
import { apiView, listPath, parseListParams } from './views'

const params = (query: string) => new URLSearchParams(query)

describe('vistas del listado', () => {
  it('lee la vista y la página válidas', () => {
    expect(parseListParams(params('view=mine&page=3'), 'admin')).toEqual({ view: 'mine', page: 3 })
  })

  it.each([
    ['sin parámetros', '', 'admin', { view: 'all', page: 1 }],
    ['vista de otro rol', 'view=all', 'agent', { view: 'assigned', page: 1 }],
    ['página no numérica', 'page=abc', 'user', { view: 'mine', page: 1 }],
    ['página cero', 'page=0', 'user', { view: 'mine', page: 1 }],
    ['página negativa', 'page=-2', 'user', { view: 'mine', page: 1 }],
    ['página decimal', 'page=1.5', 'user', { view: 'mine', page: 1 }],
  ] as const)('usa valores por defecto con %s', (_case, query, role, expected) => {
    expect(parseListParams(params(query), role)).toEqual(expected)
  })

  it('omite en la dirección los valores por defecto', () => {
    expect(listPath({ view: 'all', page: 1 }, 'admin')).toBe('/tickets')
    expect(listPath({ view: 'mine', page: 1 }, 'admin')).toBe('/tickets?view=mine')
    expect(listPath({ view: 'assigned', page: 2 }, 'agent')).toBe('/tickets?page=2')
  })

  it('no envía a la API la vista "all"', () => {
    expect(apiView('all')).toBeUndefined()
    expect(apiView('mine')).toBe('mine')
  })
})
