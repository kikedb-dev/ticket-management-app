import { describe, expect, it } from 'vitest'
import { apiFilters, apiView, listPath, NO_FILTERS, parseListParams } from './views'

const params = (query: string) => new URLSearchParams(query)

describe('vistas del listado', () => {
  it('lee la vista y la página válidas', () => {
    expect(parseListParams(params('view=mine&page=3'), 'admin')).toEqual({
      view: 'mine',
      page: 3,
      filters: NO_FILTERS,
    })
  })

  it.each([
    ['sin parámetros', '', 'admin', { view: 'all', page: 1 }],
    ['vista de otro rol', 'view=all', 'agent', { view: 'assigned', page: 1 }],
    ['página no numérica', 'page=abc', 'user', { view: 'mine', page: 1 }],
    ['página cero', 'page=0', 'user', { view: 'mine', page: 1 }],
    ['página negativa', 'page=-2', 'user', { view: 'mine', page: 1 }],
    ['página decimal', 'page=1.5', 'user', { view: 'mine', page: 1 }],
  ] as const)('usa valores por defecto con %s', (_case, query, role, expected) => {
    expect(parseListParams(params(query), role)).toEqual({ ...expected, filters: NO_FILTERS })
  })

  it('lee los filtros válidos', () => {
    expect(
      parseListParams(params('q=%20vpn%20&status=open&priority=high&assignee=none'), 'admin')
        .filters,
    ).toEqual({ q: 'vpn', status: 'open', priority: 'high', assignee: 'none' })
    expect(parseListParams(params('assignee=7'), 'admin').filters.assignee).toBe(7)
  })

  it.each([
    ['estado desconocido', 'status=closed', 'admin'],
    ['prioridad desconocida', 'priority=urgent', 'admin'],
    ['responsable inválido', 'assignee=abc', 'admin'],
    ['responsable para quien no es administrador', 'assignee=none', 'agent'],
  ] as const)('ignora un filtro inválido: %s', (_case, query, role) => {
    expect(parseListParams(params(query), role).filters).toEqual(NO_FILTERS)
  })

  it('recorta la búsqueda al límite de la API', () => {
    expect(parseListParams(params(`q=${'a'.repeat(200)}`), 'user').filters.q).toHaveLength(150)
  })

  it('escribe los filtros en la dirección y omite los valores por defecto', () => {
    expect(
      listPath(
        {
          view: 'mine',
          page: 2,
          filters: { q: 'vpn', status: 'open', priority: null, assignee: null },
        },
        'admin',
      ),
    ).toBe('/tickets?view=mine&q=vpn&status=open&page=2')
  })

  it('busca "#128" como el número 128', () => {
    expect(apiFilters({ ...NO_FILTERS, q: '#128' }).q).toBe('128')
    expect(apiFilters({ ...NO_FILTERS, q: 'error #128' }).q).toBe('error #128')
    expect(apiFilters(NO_FILTERS)).toEqual({
      q: undefined,
      status: undefined,
      priority: undefined,
      assignee: undefined,
    })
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
