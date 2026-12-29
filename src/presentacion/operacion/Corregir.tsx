import { AnimatePresence } from 'motion/react'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { corregirComanda } from '../../aplicacion/comandas'
import { agregarLinea, resumenLinea, totalComanda, totalLinea } from '../../dominio/comanda'
import { cambioDe, problema } from '../../dominio/correccion'
import { dinero, soloDigitos } from '../../dominio/formato'
import type { Comanda, MedioPago, Producto } from '../../dominio/modelo'
import { Cantidad } from '../componentes/Cantidad'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, BotonIcono, Campo } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { avisar } from './avisos'
import { OpcionesProducto } from './OpcionesProducto'
import { useUsuario } from './sesion'

export function Corregir({
  comanda,
  alCerrar,
  alGuardar,
}: {
  comanda: Comanda
  alCerrar: () => void
  alGuardar: () => void
}) {
  const { menu } = useDatos()
  const { comandas } = useServicios()
  const usuario = useUsuario()
  const { ejecutar, ocupado, error } = useAccion()
  const [vista] = useState(comanda)
  const [cambio, setCambio] = useState(() => cambioDe(comanda))
  const [nota, setNota] = useState('')
  const [agregando, setAgregando] = useState<Producto | null>(null)
  const { lineas, medioPago, efectivo, anular } = cambio
  const poner = (c: Partial<typeof cambio>) => setCambio({ ...cambio, ...c })
  const falta = problema(vista, cambio, nota)

  return (
    <>
      <Hoja
        titulo={`Corregir comanda ${vista.numero}`}
        alCerrar={alCerrar}
        pie={
          <div className="space-y-2">
            {falta && <p className="text-center text-sm text-corteza">{falta}</p>}
            <Boton
              variante={anular ? 'peligro' : undefined}
              className="w-full"
              ocupado={ocupado}
              disabled={!!falta}
              onClick={async () => {
                const listo = await ejecutar(async () => {
                  await corregirComanda(comandas, vista, cambio, nota, usuario)
                  avisar(`Comanda ${vista.numero} ${anular ? 'anulada' : 'corregida'}`)
                })
                if (listo) {
                  alCerrar()
                  alGuardar()
                }
              }}
            >
              {anular ? 'Anular comanda cobrada' : 'Guardar corrección'}
            </Boton>
          </div>
        }
      >
        <div className="space-y-5">
          <label className="flex min-h-11 items-center gap-3 font-bold">
            <input
              type="checkbox"
              className="size-5 accent-tomate"
              checked={anular}
              onChange={(e) => setCambio({ ...cambioDe(vista), anular: e.target.checked })}
            />
            Anular: no contará en las ventas
          </label>
          {!anular && (
            <>
              <Campo etiqueta="Medio de pago">
                <select
                  className="entrada"
                  value={medioPago}
                  onChange={(e) => poner({ medioPago: e.target.value as MedioPago })}
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="mixto">Combinado</option>
                </select>
              </Campo>
              {medioPago === 'mixto' && (
                <Campo etiqueta="Cuánto fue en efectivo">
                  <input
                    className="entrada"
                    inputMode="numeric"
                    value={efectivo || ''}
                    onChange={(e) => poner({ efectivo: Number(soloDigitos(e.target.value)) })}
                  />
                </Campo>
              )}
              <div>
                <p className="font-bold">Productos</p>
                <ul className="divide-y divide-linea">
                  {lineas.map((l) => (
                    <li key={l.id} className="py-3">
                      <div className="flex justify-between gap-3">
                        <p>{resumenLinea(l)}</p>
                        <span className="tabular-nums">{dinero(totalLinea(l))}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <Cantidad
                          valor={l.cantidad}
                          minimo={1}
                          alCambiar={(cantidad) =>
                            poner({
                              lineas: lineas.map((x) => (x.id === l.id ? { ...x, cantidad } : x)),
                            })
                          }
                        />
                        <BotonIcono
                          icono={Trash2}
                          nombre={`Quitar ${l.nombre}`}
                          onClick={() => poner({ lineas: lineas.filter((x) => x.id !== l.id) })}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <select
                  className="entrada"
                  aria-label="Agregar un producto"
                  value=""
                  onChange={(e) =>
                    setAgregando(menu.productos.find((p) => p.id === e.target.value) ?? null)
                  }
                >
                  <option value="">Agregar un producto...</option>
                  {menu.productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <p className="flex justify-between border-t-2 border-cacao pt-3 text-2xl font-extrabold">
                <span>Total</span>
                <span className="tabular-nums">{dinero(totalComanda(lineas))}</span>
              </p>
            </>
          )}
          <Campo etiqueta="Nota de la corrección">
            <textarea
              className="entrada"
              rows={2}
              maxLength={300}
              placeholder="Por qué se corrige"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
            />
          </Campo>
          <Aviso>{error}</Aviso>
        </div>
      </Hoja>
      <AnimatePresence>
        {agregando && (
          <OpcionesProducto
            key={agregando.id}
            producto={agregando}
            linea={null}
            alListo={(l) => {
              poner({ lineas: agregarLinea(lineas, l) })
              setAgregando(null)
            }}
            alCerrar={() => setAgregando(null)}
          />
        )}
      </AnimatePresence>
    </>
  )
}
