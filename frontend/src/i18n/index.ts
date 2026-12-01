import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './locales/en'
import { es, type Messages } from './locales/es'

// Hace que t('clave') sea verificado por TypeScript: una clave inexistente no compila.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Messages }
  }
}

export const supportedLocales = ['es', 'en'] as const
export type Locale = (typeof supportedLocales)[number]

// Antes de iniciar sesión la interfaz está en español (DEC-010). El idioma de la cuenta
// se aplica después, al conocer al usuario (E4-06).
void i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: 'es',
  fallbackLng: 'es',
  supportedLngs: supportedLocales,
  // React ya escapa el texto al mostrarlo; escaparlo aquí también lo haría dos veces.
  interpolation: { escapeValue: false },
})

export default i18n
