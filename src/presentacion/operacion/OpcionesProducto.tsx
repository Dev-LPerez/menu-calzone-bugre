import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { nuevoId } from '../../aplicacion/id'
import { adicionesParaLinea, armarLinea, totalLinea } from '../../dominio/comanda'
import { dinero } from '../../dominio/formato'
import type { Linea, Producto } from '../../dominio/modelo'
import { Hoja } from '../componentes/Hoja'
import { Boton, BotonIcono, Campo } from '../componentes/ui'
import { useDatos } from '../contexto'

/** Elige tamaño, adiciones, cantidad y nota de un producto. */
export function OpcionesProducto({
  producto,
  linea,
  alListo,
  alCerrar,
}: {
  producto: Producto
  linea: Linea | null
  alListo: (l: Linea) => void
  alCerrar: () => void
}) {
  const { menu } = useDatos()
  const [id] = useState(() => linea?.id ?? nuevoId())
  const [tamanoId, setTamanoId] = useState<string | null>(linea?.tamano?.id ?? null)
  const [elegidas, setElegidas] = useState<string[]>(linea?.adiciones.map((a) => a.id) ?? [])
  const [cantidad, setCantidad] = useState(linea?.cantidad ?? 1)
  const [nota, setNota] = useState(linea?.nota ?? '')
  const adiciones = adicionesParaLinea(producto, menu, linea)
  const faltaTamano =
    producto.tamanos.length > 0 && !producto.tamanos.some((t) => t.id === tamanoId)
  const armada = faltaTamano
    ? null
    : armarLinea(id, producto, menu, { tamanoId, adiciones: elegidas, cantidad, nota }, linea)
  const opcion =
    'flex min-h-12 items-center gap-3 border-b border-linea has-checked:font-bold'

  return (
    <Hoja
      titulo={producto.nombre}
      alCerrar={alCerrar}
      pie={
        <div className="flex items-center gap-3">
          <Cantidad valor={cantidad} minimo={1} alCambiar={setCantidad} />
          <Boton
            className="flex-1"
            disabled={!armada}
            onClick={() => armada && alListo(armada)}
          >
            {armada
              ? `${linea ? 'Actualizar' : 'Agregar'} ${dinero(totalLinea(armada))}`
              : 'Elija un tamaño'}
          </Boton>
        </div>
      }
    >
      <div className="space-y-6">
        {producto.tamanos.length > 0 && (
          <fieldset>
            <legend className="font-extrabold">Tamaño</legend>
            {producto.tamanos.map((t) => (
              <label key={t.id} className={opcion}>
                <input
                  type="radio"
                  name="tamano"
                  className="size-5 accent-cacao"
                  checked={t.id === tamanoId}
                  onChange={() => setTamanoId(t.id)}
                />
                <span className="flex-1">{t.nombre}</span>
                <span className="tabular-nums">
                  {dinero(linea?.tamano?.id === t.id ? linea.precio : t.precio)}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {adiciones.length > 0 && (
          <fieldset>
            <legend className="font-extrabold">Adiciones</legend>
            {adiciones.map((a) => (
              <label key={a.id} className={opcion}>
                <input
                  type="checkbox"
                  className="size-5 accent-cacao"
                  checked={elegidas.includes(a.id)}
                  onChange={(e) =>
                    setElegidas(
                      e.target.checked
                        ? [...elegidas, a.id]
                        : elegidas.filter((x) => x !== a.id),
                    )
                  }
                />
                <span className="flex-1">{a.nombre}</span>
                <span className="tabular-nums">{dinero(a.precio)}</span>
              </label>
            ))}
          </fieldset>
        )}
        <Campo etiqueta="Nota para la cocina">
          <input
            className="entrada"
            maxLength={200}
            placeholder="Sin cebolla"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </Campo>
      </div>
    </Hoja>
  )
}

export function Cantidad({
  valor,
  minimo,
  alCambiar,
}: {
  valor: number
  minimo: number
  alCambiar: (n: number) => void
}) {
  return (
    <div className="flex items-center rounded-full border border-[#b99b74] bg-white">
      <BotonIcono
        icono={Minus}
        nombre="Uno menos"
        disabled={valor <= minimo}
        onClick={() => alCambiar(valor - 1)}
      />
      <span className="w-7 text-center font-extrabold tabular-nums" aria-live="polite">
        {valor}
      </span>
      <BotonIcono
        icono={Plus}
        nombre="Uno más"
        disabled={valor >= 99}
        onClick={() => alCambiar(valor + 1)}
      />
    </div>
  )
}
