import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useChangeLocale } from '@/features/auth/use-change-locale'
import { type Locale, supportedLocales } from '@/i18n'
import { cn } from '@/lib/utils'

/**
 * Nombre de cada idioma escrito en ese mismo idioma: así lo reconoce quien no entiende el idioma
 * en que está la interfaz en ese momento (convención de los selectores de idioma).
 * El botón muestra "ES" o "EN" y el lector de pantalla oye "ES Español" o "EN English": el
 * nombre accesible empieza por el texto visible (WCAG 2.5.3), así quien maneja el equipo con
 * la voz puede decir "clic en EN" (E5-05a; antes el nombre era solo "English").
 */
const nativeNames: Record<Locale, string> = { es: 'Español', en: 'English' }

/** Selector ES / EN de la barra superior (RF-16). Diseño: lienzo, componente Barra superior. */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const changeLocale = useChangeLocale()
  const current = i18n.resolvedLanguage

  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className="flex items-center gap-0.5 rounded-lg border border-input bg-background p-[3px]"
    >
      <Globe aria-hidden="true" className="mr-1 ml-1.5 size-[15px] text-muted-foreground" />
      {supportedLocales.map((locale) => {
        const active = locale === current

        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-label={`${locale.toUpperCase()} ${nativeNames[locale]}`}
            aria-pressed={active}
            disabled={changeLocale.isPending}
            onClick={() => {
              if (!active) {
                changeLocale.mutate(locale, { onError: () => toast.error(t('language.failed')) })
              }
            }}
            className={cn(
              // En el celular los botones crecen para que el dedo acierte (E5-03).
              'h-[30px] min-w-10 rounded-md px-2.5 text-xs font-bold tracking-wider disabled:cursor-wait max-md:h-10 max-md:min-w-12',
              active
                ? 'bg-card text-accent-foreground shadow-[0_1px_2px_rgba(21,24,30,0.12)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {locale.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
