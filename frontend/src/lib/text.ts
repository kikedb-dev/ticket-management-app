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
