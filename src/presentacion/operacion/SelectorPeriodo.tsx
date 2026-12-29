import { useMemo, useState } from 'react'
import { fechaIso, rangoDe, rangoEntre, type Periodo, type Rango } from '../../dominio/tiempo'
import { Pestanas } from './Pestanas'

const OPCIONES = { dia: 'Hoy', semana: 'Esta semana', mes: 'Este mes', fechas: 'Elegir fechas' }

export function usePeriodo() {
  const [opcion, setOpcion] = useState<Periodo | 'fechas'>('dia')
  const [desde, setDesde] = useState(() => fechaIso(new Date()))
  const [hasta, setHasta] = useState(() => fechaIso(new Date()))
  const rango: Rango = useMemo(
    () =>
      opcion === 'fechas'
        ? rangoEntre(desde || hasta || fechaIso(new Date()), hasta || desde || fechaIso(new Date()))
        : rangoDe(opcion, new Date()),
    [opcion, desde, hasta],
  )
  const selector = (
    <div>
      <Pestanas opciones={OPCIONES} elegida={opcion} alElegir={setOpcion} />
      {opcion === 'fechas' && (
        <div className="-mt-2 mb-5 flex max-w-md gap-3">
          <label className="flex-1 font-bold">
            Desde
            <input
              type="date"
              className="entrada mt-1 font-normal"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
          </label>
          <label className="flex-1 font-bold">
            Hasta
            <input
              type="date"
              className="entrada mt-1 font-normal"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
            />
          </label>
        </div>
      )}
    </div>
  )
  return { rango, selector, opcion }
}
