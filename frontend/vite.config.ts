import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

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
  build: {
    rolldownOptions: {
      output: {
        // React y React Router se usan en todas las pantallas y cambian poco: van en un archivo
        // propio que el navegador guarda en caché entre versiones de la aplicación. El resto se
        // divide solo, por pantalla (rutas con lazy en src/app/routes.tsx). Juntar aquí todas
        // las librerías arrastraría a la carga inicial las que solo usan los formularios.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\/](react|react-dom|scheduler|react-router)[\/]/,
            },
          ],
        },
      },
    },
  },
  // vite preview sirve la compilación al recorrido de Playwright (compose.e2e.yaml), que la
  // abre como http://frontend:4173. Vite rechaza nombres de host que no conoce, para evitar
  // ataques de DNS rebinding; este es el único que se agrega, y solo para preview.
  preview: { allowedHosts: ['frontend'] },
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
    // e2e/ es el recorrido de Playwright, que corre en un navegador real (compose.e2e.yaml).
    exclude: [...configDefaults.exclude, 'e2e/**'],
    css: true,
  },
})
