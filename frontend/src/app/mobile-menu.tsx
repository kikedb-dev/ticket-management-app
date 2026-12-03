import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { User } from '@/types/api'
import { LanguageSwitcher } from './language-switcher'
import { AccountIdentity, SignOutButton, ViewTabs } from './navigation'

/**
 * Menú de la barra superior en el celular (E5-03): un botón ☰ abre un panel lateral con las
 * pestañas, la cuenta, el idioma y "Cerrar sesión". El panel es un diálogo (Sheet, de Base UI):
 * mueve el foco adentro, lo mantiene ahí mientras está abierto, se cierra con Escape o tocando
 * fuera, y al cerrarse devuelve el foco al botón ☰.
 */
export function MobileMenu({ user }: { user: User }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  // Si la dirección cambia (elegir una pestaña, "atrás" del navegador), el menú se cierra.
  // Se ajusta durante el dibujo, igual que en los filtros: no hace falta un efecto.
  const { pathname, search } = useLocation()
  const location = pathname + search
  const [shownAt, setShownAt] = useState(location)
  if (location !== shownAt) {
    setShownAt(location)
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className="size-11"
            aria-label={t('app.openMenu')}
          />
        }
      >
        <Menu aria-hidden="true" className="size-5" />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-[min(320px,85vw)] gap-0">
        <div className="flex items-center justify-between border-b border-border py-2 pr-2 pl-4">
          <SheetTitle className="text-[15px] font-semibold">{t('app.menu')}</SheetTitle>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-lg"
                className="size-11"
                aria-label={t('app.closeMenu')}
              />
            }
          >
            <X aria-hidden="true" className="size-5" />
          </SheetClose>
        </div>
        <div className="border-b border-border p-4">
          <AccountIdentity user={user} />
        </div>
        <div className="p-3">
          {/* Elegir la pestaña en la que ya se está no cambia la dirección: se cierra igual. */}
          <ViewTabs role={user.role} vertical onNavigate={() => setOpen(false)} />
        </div>
        <div className="mt-auto flex flex-col items-start gap-3 border-t border-border p-4">
          <LanguageSwitcher />
          <SignOutButton fullWidth />
        </div>
      </SheetContent>
    </Sheet>
  )
}
