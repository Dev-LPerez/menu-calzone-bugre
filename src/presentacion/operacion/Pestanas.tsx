import * as m from 'motion/react-m'
import { useId } from 'react'

export function Pestanas<T extends string>({
  opciones,
  elegida,
  alElegir,
}: {
  opciones: Record<T, string>
  elegida: T
  alElegir: (v: T) => void
}) {
  const grupo = useId()
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {(Object.keys(opciones) as T[]).map((clave) => (
        <button
          key={clave}
          type="button"
          aria-pressed={clave === elegida}
          onClick={() => alElegir(clave)}
          className="relative min-h-11 rounded-full border border-[#b99b74] px-4 font-bold hover:bg-trigo-claro aria-pressed:border-trigo aria-pressed:hover:bg-transparent"
        >
          {clave === elegida && (
            <m.span layoutId={grupo} className="absolute inset-0 rounded-full bg-trigo" />
          )}
          <span className="relative">{opciones[clave]}</span>
        </button>
      ))}
    </div>
  )
}
