import { X } from 'lucide-react'
import { useDragControls } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { BotonIcono } from './ui'

/** Hoja que sube desde abajo en el celular y se centra en pantallas grandes. */
export function Hoja({
  titulo,
  alCerrar,
  children,
  pie,
}: {
  titulo: string
  alCerrar: () => void
  children: ReactNode
  pie?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()
  const arrastre = useDragControls()
  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal()
    return () => dialogo?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        alCerrar()
      }}
      onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-visible bg-transparent p-0 backdrop:bg-cacao-hondo/60 sm:m-auto sm:max-w-lg"
    >
      <m.div
        className="flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl bg-crema sm:rounded-2xl"
        initial={{ y: '40%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '40%', opacity: 0, transition: { duration: 0.18 } }}
        transition={{ type: 'spring', duration: 0.4, bounce: 0.18 }}
        drag="y"
        dragControls={arrastre}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => (info.offset.y > 110 || info.velocity.y > 600) && alCerrar()}
      >
        {/* Solo el encabezado arrastra, para no robar el desplazamiento del contenido. */}
        <header
          onPointerDown={(e) => arrastre.start(e)}
          className="flex touch-none items-center justify-between gap-3 border-b border-linea py-2 pr-2 pl-5"
        >
          <h2 id={idTitulo} className="text-lg font-extrabold">
            {titulo}
          </h2>
          <BotonIcono icono={X} nombre="Cerrar ventana" onClick={alCerrar} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {pie && <footer className="border-t border-linea p-4">{pie}</footer>}
      </m.div>
    </dialog>
  )
}
