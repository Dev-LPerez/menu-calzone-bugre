import { CircleCheck } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect } from 'react'
import { create } from 'zustand'

const useAviso = create<{ aviso: { id: number; texto: string } | null }>(() => ({ aviso: null }))

/** Confirma que algo se guardó, aunque la pantalla ya haya cambiado. */
export const avisar = (texto: string) => useAviso.setState({ aviso: { id: Date.now(), texto } })

export function Avisos() {
  const aviso = useAviso((s) => s.aviso)
  useEffect(() => {
    if (!aviso) return
    const espera = setTimeout(() => useAviso.setState({ aviso: null }), 2800)
    return () => clearTimeout(espera)
  }, [aviso])
  return (
    <div
      role="status"
      className="no-imprimir pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {aviso && (
          <m.p
            key={aviso.id}
            initial={{ opacity: 0, y: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ type: 'spring', duration: 0.4, bounce: 0.25 }}
            className="flex items-center gap-2 rounded-full bg-hoja px-5 py-3 font-extrabold text-white shadow-lg"
          >
            <CircleCheck className="size-5 shrink-0" aria-hidden />
            {aviso.texto}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  )
}
