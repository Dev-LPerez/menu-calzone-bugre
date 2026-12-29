import { ChartNoAxesColumn, RefreshCw, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { consultarReporte } from '../../aplicacion/reportes'
import { dinero } from '../../dominio/formato'
import { margen, type Grupo, type Reporte } from '../../dominio/reportes'
import { Barras } from '../componentes/Barras'
import { Aviso, Boton, BotonIcono, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { Pestanas } from './Pestanas'
import { usePeriodo } from './SelectorPeriodo'

const PRIMEROS = 8
const COMANDAS: [string, string] = ['comanda', 'comandas']
const VENDIDOS: [string, string] = ['vendido', 'vendidos']
const VENDIDAS: [string, string] = ['vendida', 'vendidas']

const porcentaje = (m: number | null) => (m === null ? 'Sin costo' : `${Math.round(m * 100)} %`)

/** Quita las horas sin ventas antes de la primera y después de la última. */
const recortar = (grupos: Grupo[]) => {
  const primera = grupos.findIndex((g) => g.cantidad > 0)
  const ultima = grupos.findLastIndex((g) => g.cantidad > 0)
  return primera < 0 ? [] : grupos.slice(primera, ultima + 1)
}

export function Reportes() {
  const { menu } = useDatos()
  const { comandas, costos } = useServicios()
  const { rango, selector } = usePeriodo()
  const [reporte, setReporte] = useState<Reporte | null>(null)
  const [error, setError] = useState(false)
  const consulta = useRef(0)
  // Se lee a pedido: un cambio del menú no debe repetir la consulta.
  const menuActual = useRef(menu)
  menuActual.current = menu

  const cargar = useCallback(async () => {
    const mia = ++consulta.current
    setReporte(null)
    setError(false)
    try {
      const r = await consultarReporte(comandas, costos, menuActual.current, rango)
      if (mia === consulta.current) setReporte(r)
    } catch (e) {
      console.error(e)
      if (mia === consulta.current) setError(true)
    }
  }, [comandas, costos, rango])
  useEffect(() => void cargar(), [cargar])

  return (
    <>
      <Encabezado titulo="Reportes">
        <BotonIcono icono={RefreshCw} nombre="Actualizar" onClick={cargar} />
      </Encabezado>
      {selector}
      {error && (
        <div className="space-y-3">
          <Aviso>No se pudo cargar el reporte. Revise la conexión.</Aviso>
          <Boton variante="secundario" onClick={cargar}>
            Intentar de nuevo
          </Boton>
        </div>
      )}
      {!reporte && !error && <Cargando />}
      {reporte?.comandas === 0 && (
        <Vacio icono={ChartNoAxesColumn} titulo="No hay ventas en estas fechas">
          Aparecerán aquí al cobrar las comandas.
        </Vacio>
      )}
      {reporte && reporte.comandas > 0 && <Resultado r={reporte} />}
    </>
  )
}

function Resultado({ r }: { r: Reporte }) {
  return (
    <div className="space-y-10">
      <section aria-label="Resumen">
        <p className="font-bold">Ventas</p>
        <p className="text-5xl font-extrabold tracking-tight tabular-nums">{dinero(r.ventas)}</p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-linea py-4 sm:grid-cols-4">
          <Dato nombre="Comandas" valor={String(r.comandas)} />
          <Dato nombre="Ticket promedio" valor={dinero(r.ticket)} />
          <Dato
            nombre="Ganancia"
            valor={r.ventasConCosto ? dinero(r.ganancia) : 'Sin costos'}
          />
          <Dato nombre="Margen" valor={porcentaje(margen(r))} />
        </dl>
        {r.sinCosto.length > 0 && (
          <div className="mt-4 flex gap-3 rounded-lg bg-trigo-claro p-4">
            <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-bold">
                {dinero(r.ventas - r.ventasConCosto)} en ventas no tienen costo registrado
              </p>
              <p>
                No se incluyen en la ganancia ni en el margen: {r.sinCosto.join(', ')}.{' '}
                <Link to="/operacion/costos" className="font-bold underline">
                  Registrar costos
                </Link>
              </p>
            </div>
          </div>
        )}
      </section>
      <div className="grid gap-10 md:grid-cols-2">
        <MasYMenos titulo="Productos" grupos={r.productos} unidad={VENDIDOS} />
        <MasYMenos titulo="Adiciones" grupos={r.adiciones} unidad={VENDIDAS} />
        <Barras titulo="Medio de pago" grupos={r.porMedio} unidad={COMANDAS} />
        <Barras titulo="Categorías" grupos={r.porCategoria} unidad={VENDIDOS} />
        <Barras titulo="Meseras" grupos={r.porMesera} unidad={COMANDAS} nota="Quien tomó el pedido" />
        <Barras titulo="Día de la semana" grupos={r.porDia} unidad={COMANDAS} />
        <Barras
          titulo="Hora"
          grupos={recortar(r.porHora)}
          unidad={COMANDAS}
          nota="Hora en que se cobró"
        />
      </div>
      <Ganancias r={r} />
    </div>
  )
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt className="text-sm text-corteza">{nombre}</dt>
      <dd className="text-xl font-extrabold tabular-nums">{valor}</dd>
    </div>
  )
}

function MasYMenos({
  titulo,
  grupos,
  unidad,
}: {
  titulo: string
  grupos: Grupo[]
  unidad: [string, string]
}) {
  const [orden, setOrden] = useState<'mas' | 'menos'>('mas')
  const lista = (orden === 'mas' ? grupos : [...grupos].reverse()).slice(0, PRIMEROS)
  return (
    <div>
      <Barras
        titulo={`${titulo} ${orden === 'mas' ? 'más' : 'menos'} ${unidad[1]}`}
        grupos={lista}
        unidad={unidad}
        medida="cantidad"
      />
      {grupos.length > 1 && (
        <div className="mt-4 -mb-5">
          <Pestanas
            opciones={{ mas: 'Más', menos: 'Menos' }}
            elegida={orden}
            alElegir={setOrden}
          />
        </div>
      )}
    </div>
  )
}

function Ganancias({ r }: { r: Reporte }) {
  const vendidos = r.productos
    .filter((p) => p.cantidad > 0)
    .sort((a, b) => b.ganancia - a.ganancia)
  const parcial = vendidos.some((p) => p.ventasConCosto > 0 && p.ventasConCosto < p.ventas)
  const celda = 'py-3 pl-3 text-right tabular-nums'
  return (
    <section>
      <h2 className="mb-2 text-lg font-extrabold">Ganancia por producto</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-trigo text-sm text-corteza">
              <th className="py-2 text-left">Producto</th>
              <th className="py-2 pl-3 text-right">Ventas</th>
              <th className="py-2 pl-3 text-right">Ganancia</th>
              <th className="py-2 pl-3 text-right">Margen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {vendidos.map((p) => (
              <tr key={p.id}>
                <th scope="row" className="py-3 text-left font-bold">
                  {p.nombre}
                </th>
                <td className={celda}>{dinero(p.ventas)}</td>
                <td className={celda}>
                  {p.ventasConCosto ? dinero(p.ganancia) : 'Sin costo'}
                  {p.ventasConCosto > 0 && p.ventasConCosto < p.ventas && '*'}
                </td>
                <td className={celda}>
                  {p.ventasConCosto ? porcentaje(margen(p)) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {parcial && (
        <p className="mt-2 text-sm text-corteza">
          * Solo cuenta las ventas que tenían costo registrado.
        </p>
      )}
    </section>
  )
}
