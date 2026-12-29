import { resumenLinea, totalLinea } from '../../dominio/comanda'
import { dinero } from '../../dominio/formato'
import type { Linea } from '../../dominio/modelo'

export function DetalleLineas({ lineas }: { lineas: Linea[] }) {
  return (
    <ul className="space-y-2">
      {lineas.map((l) => (
        <li key={l.id} className="flex justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold">{resumenLinea(l)}</p>
            {l.adiciones.length > 0 && (
              <p className="text-sm">Con {l.adiciones.map((a) => a.nombre).join(', ')}</p>
            )}
            {l.nota && <p className="text-sm text-corteza">Nota: {l.nota}</p>}
          </div>
          <span className="tabular-nums">{dinero(totalLinea(l))}</span>
        </li>
      ))}
    </ul>
  )
}
