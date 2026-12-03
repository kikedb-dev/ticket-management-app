import { useTranslation } from 'react-i18next'

/**
 * Título de la pestaña del navegador para la pantalla actual: "Mis tickets · Gestión de Tickets".
 * Con varias pestañas abiertas se distinguen, y el lector de pantalla anuncia a dónde se llegó.
 *
 * React 19 permite dibujar <title> en cualquier componente: lo lleva solo al <head> y lo quita
 * al salir de la pantalla. Antes hacía falta una librería (react-helmet) o tocar document.title
 * a mano en un efecto. <title> acepta un solo texto, por eso se arma con una plantilla.
 */
export function PageTitle({ title }: { title: string }) {
  const { t } = useTranslation()

  return <title>{`${title} · ${t('app.name')}`}</title>
}
