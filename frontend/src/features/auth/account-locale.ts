import i18n, { type Locale } from '@/i18n'

/** Idioma antes de iniciar sesión y después de cerrarla (DEC-010). */
export const DEFAULT_LOCALE: Locale = 'es'

/**
 * Aplica el idioma guardado en la cuenta (RF-16). Se llama al conocer a la persona: al iniciar
 * sesión y en el loader que verifica la sesión, antes de dibujar la zona privada, así no hay un
 * instante en español que luego cambia.
 */
export async function applyAccountLocale(locale: Locale): Promise<void> {
  if (i18n.resolvedLanguage !== locale) {
    await i18n.changeLanguage(locale)
  }
}

/** Al cerrar sesión o perderla: la siguiente persona empieza en español. */
export function resetLocale(): void {
  void applyAccountLocale(DEFAULT_LOCALE)
}
