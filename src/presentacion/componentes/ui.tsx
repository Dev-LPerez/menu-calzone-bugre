import { CircleAlert, LoaderCircle, X, type LucideIcon } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
} from 'react'

const VARIANTES = {
  principal: 'bg-cacao text-crema hover:bg-cacao-hondo',
  secundario: 'border border-[#b99b74] bg-white hover:bg-trigo-claro',
  peligro: 'bg-tomate text-white hover:bg-[#8c2817]',
  suave: 'hover:bg-trigo-claro',
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: keyof typeof VARIANTES
  ocupado?: boolean
  icono?: LucideIcon
}

export function Boton({
  variante = 'principal',
  ocupado,
  icono: Icono,
  children,
  className = '',
  disabled,
  ...resto
}: PropsBoton) {
  return (
    <button
      type="button"
      {...resto}
      disabled={disabled || ocupado}
      aria-busy={ocupado}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold disabled:opacity-50 ${VARIANTES[variante]} ${className}`}
    >
      {ocupado ? (
        <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
      ) : (
        Icono && <Icono className="size-5 shrink-0" aria-hidden />
      )}
      {children}
    </button>
  )
}

export function BotonIcono({
  icono: Icono,
  nombre,
  className = '',
  ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { icono: LucideIcon; nombre: string }) {
  return (
    <button
      type="button"
      {...resto}
      aria-label={nombre}
      title={nombre}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-trigo-claro disabled:opacity-40 ${className}`}
    >
      <Icono className="size-5" aria-hidden />
    </button>
  )
}

export function Campo({
  etiqueta,
  ayuda,
  error,
  children,
}: {
  etiqueta: string
  ayuda?: string
  error?: string
  children: ReactElement<Record<string, unknown>>
}) {
  const id = useId()
  const nota = error ?? ayuda
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold">
        {etiqueta}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': !!error,
        'aria-describedby': nota ? `${id}-nota` : undefined,
      })}
      {nota && (
        <p id={`${id}-nota`} className={`mt-1 text-sm ${error ? 'text-tomate' : 'text-corteza'}`}>
          {nota}
        </p>
      )}
    </div>
  )
}

export function Aviso({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-tomate-claro p-3 font-semibold text-tomate">
      <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function Cargando() {
  return (
    <div role="status" className="flex justify-center py-16 text-corteza">
      <LoaderCircle className="size-7 animate-spin" aria-hidden />
      <span className="sr-only">Cargando</span>
    </div>
  )
}

export function Vacio({
  icono: Icono,
  titulo,
  children,
}: {
  icono: LucideIcon
  titulo: string
  children?: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-14 text-center">
      <Icono className="size-9 text-corteza" strokeWidth={1.5} aria-hidden />
      <p className="text-lg font-bold">{titulo}</p>
      {children && <div className="text-corteza">{children}</div>}
    </div>
  )
}

export function Interruptor({
  activo,
  alCambiar,
  etiqueta,
  disabled,
}: {
  activo: boolean
  alCambiar: (v: boolean) => void
  etiqueta: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      disabled={disabled}
      onClick={() => alCambiar(!activo)}
      className="inline-flex size-11 w-14 shrink-0 items-center justify-center disabled:opacity-50"
    >
      <span
        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${activo ? 'bg-hoja' : 'bg-[#a89078]'}`}
      >
        <span
          className={`size-5 rounded-full bg-white transition-transform ${activo ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}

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
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl bg-crema p-0 backdrop:bg-cacao-hondo/60 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-linea py-2 pr-2 pl-5">
          <h2 id={idTitulo} className="text-lg font-extrabold">
            {titulo}
          </h2>
          <BotonIcono icono={X} nombre="Cerrar ventana" onClick={alCerrar} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {pie && <footer className="border-t border-linea p-4">{pie}</footer>}
      </div>
    </dialog>
  )
}

export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-letrero text-3xl font-bold">{titulo}</h1>
      {children}
    </div>
  )
}
