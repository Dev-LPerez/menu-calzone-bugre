import { AnimatePresence } from 'motion/react'
import { ChevronDown, History, Pencil, ReceiptText } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Pagina } from '../../aplicacion/puertos'
import { partes } from '../../dominio/cobro'
import { dinero } from '../../dominio/formato'
import type { Comanda } from '../../dominio/modelo'
import { fechaHora } from '../../dominio/tiempo'
import { DetalleLineas } from '../componentes/DetalleLineas'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { Pestanas } from './Pestanas'
import { usePeriodo } from './SelectorPeriodo'
import { useUsuario } from './sesion'
import { Corregir } from './Corregir'
import { Correcciones } from './Correcciones'
import { MEDIOS } from './medios'

const ESTADOS = { cerrada: 'Cerradas', anulada: 'Anuladas' }

export function Historial() {
  const { comandas } = useServicios()
  const [estado, setEstado] = useState<keyof typeof ESTADOS>('cerrada')
  const { rango, selector } = usePeriodo()
  const [pagina, setPagina] = useState<Pagina | null>(null)
  const [error, setError] = useState(false)
  const { ejecutar, ocupado, error: errorMas } = useAccion()
  const consulta = useRef(0)

  const cargar = useCallback(async () => {
    const mia = ++consulta.current
    setPagina(null)
    setError(false)
    try {
      const p = await comandas.historial(estado, rango.desde, rango.hasta)
      if (mia === consulta.current) setPagina(p)
    } catch (e) {
      console.error(e)
      if (mia === consulta.current) setError(true)
    }
  }, [comandas, estado, rango])
  useEffect(() => void cargar(), [cargar])

  const verMas = () =>
    ejecutar(async () => {
      const mia = consulta.current
      const p = await comandas.historial(estado, rango.desde, rango.hasta, pagina!.siguiente)
      if (mia === consulta.current)
        setPagina({ ...p, comandas: [...pagina!.comandas, ...p.comandas] })
    })

  return (
    <>
      <Encabezado titulo="Historial" />
      <Pestanas opciones={ESTADOS} elegida={estado} alElegir={setEstado} />
      {selector}
      {error && (
        <div className="space-y-3">
          <Aviso>No se pudo cargar el historial. Revise la conexión.</Aviso>
          <Boton variante="secundario" onClick={cargar}>
            Intentar de nuevo
          </Boton>
        </div>
      )}
      {!pagina && !error && <Cargando />}
      {pagina?.comandas.length === 0 && (
        <Vacio
          icono={History}
          titulo={`No hay comandas ${estado === 'cerrada' ? 'cerradas' : 'anuladas'} en estas fechas`}
        />
      )}
      <ul className="divide-y divide-linea border-linea">
        {pagina?.comandas.map((c) => (
          <Fila key={c.id} comanda={c} alCorregir={cargar} />
        ))}
      </ul>
      <Aviso>{errorMas}</Aviso>
      {pagina?.siguiente != null && (
        <Boton variante="secundario" ocupado={ocupado} onClick={verMas} className="mt-4 w-full">
          Ver más
        </Boton>
      )}
    </>
  )
}

function Fila({ comanda: c, alCorregir }: { comanda: Comanda; alCorregir: () => void }) {
  const [corrigiendo, setCorrigiendo] = useState(false)
  // Las correcciones se piden al abrir la fila, no antes.
  const [abierta, setAbierta] = useState(false)
  const [comprobante, setComprobante] = useState(false)
  const esAdmin = useUsuario().rol === 'admin'
  return (
    <li>
      <details className="group" onToggle={(e) => setAbierta(e.currentTarget.open)}>
        <summary className="flex min-h-16 list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-10 text-2xl font-extrabold tabular-nums">{c.numero}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">
              {c.estado === 'cerrada'
                ? MEDIOS[c.medioPago!]
                : c.razon}
            </span>
            {c.referencia && <span className="block truncate text-sm">{c.referencia}</span>}
            {!!c.correcciones && (
              <span className="block text-sm font-bold text-tomate">Corregida</span>
            )}
            <span className="block text-sm text-corteza">
              {c.estado === 'cerrada' ? 'Cobró' : 'Anuló'} {c.finPor}, {c.fin && fechaHora(c.fin)}
            </span>
          </span>
          <span
            className={`font-extrabold tabular-nums ${c.estado === 'anulada' ? 'text-corteza line-through' : ''}`}
          >
            {dinero(c.total)}
          </span>
          <ChevronDown
            className="size-5 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="mb-4 space-y-3 rounded-xl border border-linea bg-white p-4">
          <p className="text-sm text-corteza">
            Tomó el pedido {c.mesera}, {fechaHora(c.creada)}
          </p>
          <DetalleLineas lineas={c.lineas} />
          {c.medioPago === 'mixto' && (
            <p className="font-bold">
              Efectivo {dinero(partes(c).efectivo)} y transferencia{' '}
              {dinero(partes(c).transferencia)}
            </p>
          )}
          {!!c.correcciones && abierta && <Correcciones comanda={c} />}
          {c.estado === 'cerrada' && esAdmin && (
            <Boton variante="secundario" icono={Pencil} onClick={() => setCorrigiendo(true)}>
              Corregir
            </Boton>
          )}
          {c.tieneComprobante && esAdmin && (
            <Boton variante="secundario" icono={ReceiptText} onClick={() => setComprobante(true)}>
              Ver comprobante
            </Boton>
          )}
        </div>
      </details>
      <AnimatePresence>
        {comprobante && <Comprobante comanda={c} alCerrar={() => setComprobante(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {corrigiendo && (
          <Corregir comanda={c} alCerrar={() => setCorrigiendo(false)} alGuardar={alCorregir} />
        )}
      </AnimatePresence>
    </li>
  )
}

function Comprobante({ comanda, alCerrar }: { comanda: Comanda; alCerrar: () => void }) {
  const { comandas } = useServicios()
  const [datos, setDatos] = useState<string | null>()
  useEffect(() => {
    comandas.comprobante(comanda.id).then(setDatos, () => setDatos(null))
  }, [comandas, comanda.id])
  return (
    <Hoja titulo={`Comprobante de la comanda ${comanda.numero}`} alCerrar={alCerrar}>
      {datos === undefined && <Cargando />}
      {datos === null && <Aviso>No se pudo cargar el comprobante.</Aviso>}
      {datos && (
        <img src={datos} alt="Comprobante de la transferencia" className="mx-auto rounded-lg" />
      )}
    </Hoja>
  )
}
