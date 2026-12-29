import * as m from 'motion/react-m'
import type { Grupo } from '../../dominio/reportes'
import { dinero } from '../../dominio/formato'

/** Barras de un solo color con su valor escrito, para no depender del color. */
export function Barras({
  titulo,
  grupos,
  unidad,
  medida = 'ventas',
  nota,
}: {
  titulo: string
  grupos: Grupo[]
  unidad: [string, string]
  medida?: 'ventas' | 'cantidad'
  nota?: string
}) {
  const mayor = Math.max(1, ...grupos.map((g) => g[medida]))
  const cuenta = (g: Grupo) => `${g.cantidad} ${g.cantidad === 1 ? unidad[0] : unidad[1]}`
  return (
    <section className="break-inside-avoid">
      <h2 className="text-lg font-extrabold">{titulo}</h2>
      {nota && <p className="text-sm text-corteza">{nota}</p>}
      {grupos.length === 0 && <p className="mt-2 text-corteza">Sin datos en estas fechas.</p>}
      <ul className="mt-3 space-y-3">
        {grupos.map((g) => (
          <li key={g.id} title={`${g.nombre}: ${dinero(g.ventas)}, ${cuenta(g)}`}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{g.nombre}</span>
              <span className="shrink-0 tabular-nums">
                <strong>{medida === 'ventas' ? dinero(g.ventas) : cuenta(g)}</strong>
                <span className="ml-2 text-sm text-corteza">
                  {medida === 'ventas' ? cuenta(g) : dinero(g.ventas)}
                </span>
              </span>
            </div>
            <div className="mt-1 h-2.5 bg-trigo-claro" aria-hidden>
              <m.div
                className="h-full rounded-r-sm bg-corteza"
                initial={{ width: 0 }}
                animate={{ width: `${(g[medida] / mayor) * 100}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
