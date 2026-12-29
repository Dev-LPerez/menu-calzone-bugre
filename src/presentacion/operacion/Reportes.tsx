import { ChartNoAxesColumn, FileText, RefreshCw, Sheet, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { anuladasEntre, consultarReporte } from '../../aplicacion/reportes'
import { armarInforme } from '../../dominio/informe'
import { dinero, plural } from '../../dominio/formato'
import { margen, type Grupo, type Reporte } from '../../dominio/reportes'
import {
  fechaLarga,
  fechasDe,
  nombreFecha,
  rangoAnterior,
  type Periodo,
  type Rango,
} from '../../dominio/tiempo'
import { Barras } from '../componentes/Barras'
import { Columnas } from '../componentes/Columnas'
import { Rodante } from '../componentes/Rodante'
import { Aviso, Boton, BotonIcono, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { Pestanas } from './Pestanas'
import { usePeriodo } from './SelectorPeriodo'

const PRIMEROS = 8
const COMANDAS: [string, string] = ['comanda', 'comandas']
const VENDIDOS: [string, string] = ['vendido', 'vendidos']
const VENDIDAS: [string, string] = ['vendida', 'vendidas']

const VENDIO: Record<Periodo | 'fechas', string> = {
  dia: 'Hoy vendió',
  semana: 'Esta semana vendió',
  mes: 'Este mes vendió',
  fechas: 'En esas fechas vendió',
}
const ANTES: Record<Periodo, string> = {
  dia: 'ayer a esta hora',
  semana: 'la semana pasada a esta altura',
  mes: 'el mes pasado a esta altura',
}
const VISTAS = { resumen: 'Resumen', platos: 'Platos', equipo: 'Equipo y pagos' }

const porcentaje = (m: number | null) => (m === null ? 'Sin costo' : `${Math.round(m * 100)} %`)

/** Quita las horas sin ventas antes de la primera y después de la última. */
const recortar = (grupos: Grupo[]) => {
  const primera = grupos.findIndex((g) => g.cantidad > 0)
  const ultima = grupos.findLastIndex((g) => g.cantidad > 0)
  return primera < 0 ? [] : grupos.slice(primera, ultima + 1)
}

/** "7 p. m." */
const enHoras = (g: Grupo) => {
  const h = Number(g.id)
  return { ...g, nombre: `${h % 12 || 12} ${h < 12 ? 'a. m.' : 'p. m.'}` }
}

/** Todas las fechas del rango, también las que no vendieron. */
const enFechas = (r: Reporte, rango: Rango) => {
  const fechas = fechasDe(rango)
  return fechas.map((id) => ({
    id,
    ventas: 0,
    cantidad: 0,
    ...r.porFecha.find((g) => g.id === id),
    nombre: nombreFecha(id, fechas.length > 7),
  }))
}

export function Reportes() {
  const { menu } = useDatos()
  const { comandas, costos } = useServicios()
  const { rango, selector, opcion } = usePeriodo()
  const [datos, setDatos] = useState<{ reporte: Reporte; antes: number | null } | null>(null)
  const [error, setError] = useState(false)
  const [vista, setVista] = useState<keyof typeof VISTAS>('resumen')
  const consulta = useRef(0)
  // Se lee a pedido: un cambio del menú no debe repetir la consulta.
  const menuActual = useRef(menu)
  menuActual.current = menu

  const cargar = useCallback(async () => {
    const mia = ++consulta.current
    setDatos(null)
    setError(false)
    try {
      const previo = opcion === 'fechas' ? null : rangoAnterior(opcion, new Date())
      const [reporte, anteriores] = await Promise.all([
        consultarReporte(comandas, costos, menuActual.current, rango),
        previo ? comandas.cerradasEntre(previo.desde, previo.hasta) : null,
      ])
      const antes = anteriores?.reduce((s, c) => s + c.total, 0) ?? null
      if (mia === consulta.current) setDatos({ reporte, antes })
    } catch (e) {
      console.error(e)
      if (mia === consulta.current) setError(true)
    }
  }, [comandas, costos, rango, opcion])
  useEffect(() => void cargar(), [cargar])

  const r = datos?.reporte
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
      {!r && !error && <Cargando />}
      {r && (
        <div className="max-w-3xl">
          <Respuesta r={r} antes={datos.antes} periodo={opcion} />
          {r.comandas > 0 && <Descargar r={r} antes={datos.antes} rango={rango} />}
          {r.comandas === 0 ? (
            <Vacio icono={ChartNoAxesColumn} titulo="No hay ventas en estas fechas">
              Aparecerán aquí al cobrar las comandas.
            </Vacio>
          ) : (
            <>
              <Pestanas opciones={VISTAS} elegida={vista} alElegir={setVista} />
              {vista === 'resumen' && <Resumen r={r} rango={rango} />}
              {vista === 'platos' && <Platos r={r} />}
              {vista === 'equipo' && <Equipo r={r} />}
            </>
          )}
        </div>
      )}
    </>
  )
}

const FORMATOS = [
  { tipo: 'pdf', extension: 'pdf', nombre: 'Descargar PDF', icono: FileText },
  { tipo: 'excel', extension: 'xlsx', nombre: 'Descargar Excel', icono: Sheet },
] as const

function Descargar({ r, antes, rango }: { r: Reporte; antes: number | null; rango: Rango }) {
  const { comandas, exportador } = useServicios()
  const { negocio } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()

  const descargar = (formato: (typeof FORMATOS)[number]) =>
    ejecutar(async () => {
      const [cerradas, anuladas] = await Promise.all([
        comandas.cerradasEntre(rango.desde, rango.hasta),
        anuladasEntre(comandas, rango),
      ])
      const fechas = fechasDe(rango)
      const primera = fechas[0]!
      const ultima = fechas.at(-1)!
      const informe = armarInforme({
        negocio: negocio?.nombre ?? '',
        logo: negocio?.logo ?? null,
        periodo:
          primera === ultima
            ? fechaLarga(primera)
            : `Del ${fechaLarga(primera)} al ${fechaLarga(ultima)}`,
        dias: fechas.map((id) => ({ id, nombre: nombreFecha(id, fechas.length > 7) })),
        reporte: { ...r, porHora: r.porHora.map(enHoras) },
        cerradas,
        anuladas,
        antes,
        generado: new Date(),
      })
      const url = URL.createObjectURL(await exportador[formato.tipo](informe))
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = `informe-${primera}${primera === ultima ? '' : `-a-${ultima}`}.${formato.extension}`
      enlace.click()
      // Safari necesita que la dirección siga viva un momento.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    })

  return (
    <div className="mb-6 space-y-2">
      <div className="flex flex-wrap gap-2">
        {FORMATOS.map((f) => (
          <Boton
            key={f.tipo}
            variante="secundario"
            icono={f.icono}
            ocupado={ocupado}
            onClick={() => descargar(f)}
          >
            {f.nombre}
          </Boton>
        ))}
      </div>
      <Aviso>{error}</Aviso>
    </div>
  )
}

/** Lo primero que se quiere saber: cuánto, y si es más o menos que antes. */
function Respuesta({
  r,
  antes,
  periodo,
}: {
  r: Reporte
  antes: number | null
  periodo: Periodo | 'fechas'
}) {
  const cambio = antes === null ? 0 : r.ventas - antes
  const Flecha = cambio < 0 ? TrendingDown : TrendingUp
  return (
    <section aria-label="Resumen" className="mb-6">
      <p className="text-lg font-bold">{VENDIO[periodo]}</p>
      <p>
        <Rodante valor={r.ventas} className="text-6xl font-extrabold tracking-tight" />
      </p>
      {antes !== null && periodo !== 'fechas' && (
        <p
          className={`mt-1 flex items-center gap-2 font-extrabold ${cambio < 0 ? 'text-tomate' : cambio > 0 ? 'text-hoja' : 'text-corteza'}`}
        >
          {cambio !== 0 && <Flecha className="size-5 shrink-0" aria-hidden />}
          {cambio === 0
            ? `Lo mismo que ${ANTES[periodo]}`
            : `${dinero(Math.abs(cambio))} ${cambio > 0 ? 'más' : 'menos'} que ${ANTES[periodo]}`}
        </p>
      )}
    </section>
  )
}

function Resumen({ r, rango }: { r: Reporte; rango: Rango }) {
  const unDia = fechasDe(rango).length === 1
  const masPedido = r.productos[0]
  const masGana = [...r.productos].sort((a, b) => b.ganancia - a.ganancia)[0]
  const sinVender = r.productos.filter((p) => p.cantidad === 0)
  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-linea py-4 sm:grid-cols-4">
        <Dato nombre="Comandas" valor={String(r.comandas)} />
        <Dato nombre="Ticket promedio" valor={dinero(r.ticket)} />
        <Dato nombre="Ganancia" valor={r.ventasConCosto ? dinero(r.ganancia) : 'Sin costos'} />
        <Dato nombre="Margen" valor={porcentaje(margen(r))} />
      </dl>
      {r.sinCosto.length > 0 && (
        <div className="flex gap-3 rounded-lg bg-trigo-claro p-4">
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
      <Columnas
        titulo="Cuándo se vendió"
        grupos={unDia ? recortar(r.porHora).map(enHoras) : enFechas(r, rango)}
      />
      <section>
        <h2 className="text-lg font-extrabold">Para decidir</h2>
        <ul className="mt-2 divide-y divide-linea border-y border-linea">
          {!!masPedido?.cantidad && (
            <Hallazgo
              que="Lo que más piden"
              cual={masPedido.nombre}
              dato={plural(masPedido.cantidad, ...VENDIDOS)}
            />
          )}
          {!!masGana && masGana.ganancia > 0 && (
            <Hallazgo
              que="Lo que más plata deja"
              cual={masGana.nombre}
              dato={`${dinero(masGana.ganancia)} de ganancia`}
            />
          )}
          {sinVender.length > 0 && (
            <Hallazgo
              que="Sin vender en estas fechas"
              cual={plural(sinVender.length, 'producto', 'productos')}
              dato={sinVender
                .slice(0, 3)
                .map((p) => p.nombre)
                .concat(sinVender.length > 3 ? ['y otros'] : [])
                .join(', ')}
            />
          )}
        </ul>
      </section>
    </div>
  )
}

function Hallazgo({ que, cual, dato }: { que: string; cual: string; dato: string }) {
  return (
    <li className="py-3">
      <p className="text-sm text-corteza">{que}</p>
      <p className="text-xl font-extrabold">{cual}</p>
      <p className="tabular-nums">{dato}</p>
    </li>
  )
}

const ORDENES = { mas: 'Más vendidos', menos: 'Menos vendidos', ganancia: 'Más ganancia' }

const TITULOS = {
  mas: 'Productos más vendidos',
  menos: 'Productos menos vendidos',
  ganancia: 'Lo que más plata deja',
}

function Platos({ r }: { r: Reporte }) {
  const [orden, setOrden] = useState<keyof typeof ORDENES>('mas')
  const lista = {
    mas: () => r.productos,
    menos: () => [...r.productos].reverse(),
    ganancia: () =>
      r.productos
        .filter((p) => p.ganancia > 0)
        .sort((a, b) => b.ganancia - a.ganancia)
        .map((p) => ({ ...p, ventas: p.ganancia })),
  }[orden]()
  return (
    <div className="space-y-10">
      <div>
        <Pestanas opciones={ORDENES} elegida={orden} alElegir={setOrden} />
        <Barras
          titulo={
            TITULOS[orden]
          }
          nota={orden === 'ganancia' ? 'Ganancia, ya restado el costo' : undefined}
          grupos={lista.slice(0, PRIMEROS)}
          unidad={VENDIDOS}
          medida={orden === 'ganancia' ? 'ventas' : 'cantidad'}
        />
      </div>
      <Ganancias r={r} />
      <Barras
        titulo="Adiciones más vendidas"
        grupos={r.adiciones.slice(0, PRIMEROS)}
        unidad={VENDIDAS}
        medida="cantidad"
      />
      <Barras titulo="Categorías" grupos={r.porCategoria} unidad={VENDIDOS} />
    </div>
  )
}

function Equipo({ r }: { r: Reporte }) {
  return (
    <div className="space-y-10">
      <Barras
        titulo="Medio de pago"
        grupos={r.porMedio}
        unidad={COMANDAS}
        nota="Un pago combinado se reparte entre los dos"
      />
      <Barras titulo="Meseras" grupos={r.porMesera} unidad={COMANDAS} nota="Quien tomó el pedido" />
      <Barras titulo="Día de la semana" grupos={r.porDia} unidad={COMANDAS} />
      <Barras
        titulo="Hora"
        grupos={recortar(r.porHora).map(enHoras)}
        unidad={COMANDAS}
        nota="Hora en que se cobró"
      />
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
