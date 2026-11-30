import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Destino del proxy de desarrollo. Dentro de Docker es el servicio nginx (DEC-004).
// No usa el prefijo VITE_: solo lo lee el servidor de desarrollo, nunca el navegador.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://nginx:80'

// Rutas que el navegador envía a Laravel a través de Vite (ver docs/architecture.md).
const proxiedPaths = ['/api', '/sanctum', '/login', '/logout', '/up']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Con carpetas de Windows montadas en Docker los cambios no llegan como eventos: se revisan por sondeo.
    watch: { usePolling: process.env.WATCH_POLLING === 'true' },
    proxy: Object.fromEntries(
      proxiedPaths.map((path) => [path, { target: apiTarget, changeOrigin: false }]),
    ),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
})
