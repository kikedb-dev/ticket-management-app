/**
 * Fechas de la interfaz (RN-13, DEC-010): la API entrega ISO 8601 en UTC y la interfaz las
 * muestra en hora de Chile, con el formato del idioma activo.
 */
export const TIME_ZONE = 'America/Santiago'

/**
 * "2026-11-26T12:15:00+00:00" → "26 nov, 09:15" (es) o "Nov 26, 09:15" (en).
 * Con withYear: "26 nov 2026, 09:15", para el detalle, donde hay espacio.
 */
export function formatDateTime(
  iso: string,
  locale: string,
  { withYear = false }: { withYear?: boolean } = {},
): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
  }).format(new Date(iso))
}

/**
 * Desfase de la hora de Chile en una fecha: "GMT-3" en verano y "GMT-4" en invierno.
 * Se calcula en vez de escribirse fijo porque Chile cambia de horario dos veces al año.
 */
export function timeZoneLabel(date: Date, locale: string): string {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: TIME_ZONE,
    timeZoneName: 'shortOffset',
  }).formatToParts(date)

  return parts.find((part) => part.type === 'timeZoneName')?.value ?? TIME_ZONE
}
