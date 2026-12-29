import { Coins } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { agruparCostos, costeables, costoActual, type Costos as Mapa } from '../../dominio/costos'
import { dinero, plural, soloDigitos } from '../../dominio/formato'
import { Aviso, Boton, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'

export function Costos() {
  const { menu } = useDatos()
  const { costos: repo } = useServicios()
  const [costos, setCostos] = useState<Mapa | null>(null)
  const [textos, setTextos] = useState<Record<string, string>>({})
  const { ejecutar, ocupado, error } = useAccion()

  const cargar = useCallback(async () => setCostos(agruparCostos(await repo.listar())), [repo])
  useEffect(() => void ejecutar(cargar), [ejecutar, cargar])

  const grupos = costeables(menu)
  const cambios = Object.entries(textos)
    .map(([clave, texto]) => ({ clave, texto: soloDigitos(texto) }))
    .filter(({ texto }) => texto !== '')
    .map(({ clave, texto }) => ({ clave, valor: Number(texto) }))
    .filter(({ clave, valor }) => costos && valor !== costoActual(costos, clave))

  const guardar = () =>
    ejecutar(async () => {
      await repo.registrar(cambios)
      setTextos({})
      await cargar()
    })

  return (
    <>
      <Encabezado titulo="Costos" />
      <p className="mb-5 max-w-prose">
        Escriba cuánto le cuesta preparar cada cosa. Un costo nuevo aplica a las comandas que se
        creen desde ese momento; las anteriores conservan el que tenían.
      </p>
      {!costos && !error && <Cargando />}
      {costos && grupos.length === 0 && (
        <Vacio icono={Coins} titulo="Todavía no hay productos">
          Agréguelos primero en el menú.
        </Vacio>
      )}
      {costos &&
        grupos.map(({ titulo, items }) => (
          <section key={titulo} className="mb-7">
            <h2 className="border-b-2 border-trigo pb-1 text-xl font-extrabold">{titulo}</h2>
            <ul className="divide-y divide-linea">
              {items.map(({ clave, nombre, precio }) => {
                const actual = costoActual(costos, clave)
                const texto = textos[clave] ?? (actual === null ? '' : String(actual))
                const valor = soloDigitos(texto)
                const ganancia = precio - Number(valor)
                return (
                  <li key={clave}>
                    <label className="flex items-center gap-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{nombre}</span>
                        <span className="block text-sm text-corteza tabular-nums">
                          Precio {dinero(precio)}
                          {valor !== '' && `, ganancia ${dinero(ganancia)}`}
                        </span>
                        {valor === '' && (
                          <span className="block text-sm font-bold text-tomate">
                            Sin costo registrado
                          </span>
                        )}
                        {valor !== '' && ganancia < 0 && (
                          <span className="block text-sm font-bold text-tomate">
                            Cuesta más de lo que vale
                          </span>
                        )}
                      </span>
                      <input
                        className="entrada w-28! text-right tabular-nums"
                        inputMode="numeric"
                        aria-label={`Costo de ${nombre}`}
                        placeholder="Costo"
                        maxLength={11}
                        value={texto}
                        onChange={(e) => setTextos({ ...textos, [clave]: e.target.value })}
                      />
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      <Aviso>{error}</Aviso>
      {(cambios.length > 0 || (ocupado && costos)) && (
        <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] mt-3 lg:bottom-6">
          <Boton className="min-h-14 w-full shadow-lg" ocupado={ocupado} onClick={guardar}>
            Guardar {plural(cambios.length, 'costo', 'costos')}
          </Boton>
        </div>
      )}
    </>
  )
}
