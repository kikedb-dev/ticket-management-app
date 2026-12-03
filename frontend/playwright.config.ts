import { defineConfig, devices } from '@playwright/test'

/**
 * Recorrido integral (E5-05a). Corre dentro del entorno aislado de compose.e2e.yaml, nunca
 * contra el entorno de desarrollo: ver docs/testing.md.
 *
 * - Un solo proceso (workers: 1): el recorrido es una historia con estado compartido (un
 *   ticket que crea el solicitante, asigna la administradora y resuelve la agente).
 * - Dos proyectos: escritorio y celular, con el ancho y el modo táctil de cada dispositivo.
 * - Zona horaria e idioma de Chile, como las personas que usan la aplicación.
 * - Si algo falla, se guardan captura, video y la traza completa en test-results/; el
 *   informe navegable queda en playwright-report/ (npx playwright show-report).
 */
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  fullyParallel: false,
  forbidOnly: process.env.CI === 'true',
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://frontend:4173',
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'escritorio',
      testIgnore: /celular\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'celular',
      testMatch: /celular\.spec\.ts/,
      use: { ...devices['Pixel 7'] },
    },
  ],
})
