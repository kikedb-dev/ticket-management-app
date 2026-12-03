import axe from 'axe-core'
import { expect } from 'vitest'

/**
 * Revisa la pantalla con axe-core, el motor de reglas de accesibilidad que usan Lighthouse y
 * las herramientas de Chrome: campos sin etiqueta, botones sin nombre, roles mal usados, ids
 * repetidos, encabezados vacíos, etc. Si encuentra algo, la prueba falla y muestra qué regla
 * se rompió y en qué elemento.
 *
 * El contraste de colores no se revisa aquí: jsdom no calcula estilos ni diseño, así que axe
 * no puede medirlo. Los pares de colores se calcularon aparte (docs/testing.md).
 */
export async function expectNoAccessibilityViolations(): Promise<void> {
  const results = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false } },
  })

  const problems = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${violation.help} → ${node.html}`),
  )
  expect(problems).toEqual([])
}
