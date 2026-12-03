/**
 * Cantidad de caracteres tal como la cuenta Laravel (mb_strlen).
 *
 * "texto".length cuenta unidades UTF-16: un emoji como "🙂" vale 2. Recorrer el texto con
 * [...texto] lo separa en caracteres reales, así el contador y la validación del navegador
 * coinciden con los límites del servidor (RN-09).
 */
export function charCount(text: string): number {
  return [...text].length
}

/**
 * Número con separador de miles en el idioma activo: "5.000" (es) o "5,000" (en).
 *
 * useGrouping 'always' es necesario porque el español no agrupa los números de cuatro cifras
 * por defecto ("5000" pero "10.000"), y los textos de la interfaz dicen "5.000".
 */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { useGrouping: 'always' }).format(value)
}
