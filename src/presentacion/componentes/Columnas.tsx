import * as m from 'motion/react-m'
import { useState } from 'react'
import { dinero, plural } from '../../dominio/formato'
import type { Grupo } from '../../dominio/reportes'

/**
 * Ventas en el tiempo. El mejor momento va marcado y los demás atenuados; al tocar una
 * columna se lee su valor.
 */
export function Columnas({ titulo, grupos }: { titulo: string; grupos: Grupo[] }) {
  const mejor = grupos.reduce((a, b) => (b.ventas > a.ventas ? b : a))
  const [elegida, setElegida] = useState<string | null>(null)
  const actual = grupos.find((g) => g.id === elegida) ?? mejor
  const mayor = Math.max(1, mejor.ventas)
  // Con muchas columnas solo se rotulan los extremos y la marcada.
  const rotular = (g: Grupo, i: number) =>
    grupos.length <= 7 || i === 0 || i === grupos.length - 1 || g.id === actual.id

  return (
    <section>
      <h2 className="text-lg font-extrabold">{titulo}</h2>
      <p className="mt-1 min-h-12" aria-live="polite">
        {actual.id === mejor.id && <span className="text-corteza">Lo más fuerte: </span>}
        <strong>
          {actual.nombre}, {dinero(actual.ventas)}
        </strong>{' '}
        en {plural(actual.cantidad, 'comanda', 'comandas')}
      </p>
      <div className="flex h-40 items-end gap-0.5 border-b-2 border-cacao">
        {grupos.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-label={`${g.nombre}: ${dinero(g.ventas)}`}
            aria-pressed={g.id === actual.id}
            onClick={() => setElegida(g.id)}
            className="group flex h-full min-w-0 flex-1 items-end justify-center"
          >
            <m.span
              className="block w-full max-w-12 rounded-t-sm bg-trigo group-aria-pressed:bg-cacao"
              initial={{ height: 0 }}
              animate={{ height: `${(g.ventas / mayor) * 100}%` }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-xs text-corteza" aria-hidden>
        {grupos.map((g, i) => (
          <span key={g.id} className="relative h-4 min-w-0 flex-1">
            {rotular(g, i) && (
              <span
                className={`absolute whitespace-nowrap ${i === 0 ? 'left-0' : i === grupos.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'} ${g.id === actual.id ? 'font-extrabold text-cacao' : ''}`}
              >
                {g.nombre}
              </span>
            )}
          </span>
        ))}
      </div>
    </section>
  )
}
