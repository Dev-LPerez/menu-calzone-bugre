import { useEffect, useState } from 'react'
import type { Correccion } from '../../aplicacion/puertos'
import { dinero } from '../../dominio/formato'
import type { Comanda } from '../../dominio/modelo'
import { fechaHora } from '../../dominio/tiempo'
import { DetalleLineas } from '../componentes/DetalleLineas'
import { Aviso, Cargando } from '../componentes/ui'
import { useServicios } from '../contexto'
import { MEDIOS } from './medios'

/** Quién corrigió, cuándo, por qué y cómo estaba antes. */
export function Correcciones({ comanda }: { comanda: Comanda }) {
  const { comandas } = useServicios()
  const [lista, setLista] = useState<Correccion[] | null>()
  useEffect(() => {
    comandas.correcciones(comanda.id).then(setLista, () => setLista(null))
  }, [comandas, comanda.id, comanda.correcciones])

  if (lista === undefined) return <Cargando />
  if (lista === null) return <Aviso>No se pudieron cargar las correcciones.</Aviso>
  return (
    <ul className="space-y-3">
      {lista.map((c) => (
        <li key={c.numero} className="rounded-lg bg-trigo-claro p-3">
          <p className="font-bold">
            Corrigió {c.por}, {fechaHora(c.fecha)}
          </p>
          <p>{c.nota}</p>
          <p className="mt-2 text-sm text-corteza">
            Antes: {c.antes.medioPago && MEDIOS[c.antes.medioPago]}
            {c.antes.medioPago === 'mixto' && ` (${dinero(c.antes.efectivo ?? 0)} en efectivo)`},{' '}
            {dinero(c.antes.total)}
          </p>
          <div className="text-sm text-corteza">
            <DetalleLineas lineas={c.antes.lineas} />
          </div>
        </li>
      ))}
    </ul>
  )
}
