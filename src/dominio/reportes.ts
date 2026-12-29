import { totalLinea } from './comanda'
import { partes } from './cobro'
import { agruparCostos, costoLinea } from './costos'
import type { Comanda, Menu, RegistroCosto } from './modelo'
import { DIAS_SEMANA, diaSemana, fechaIso, horaDelDia } from './tiempo'

export interface Grupo {
  id: string
  nombre: string
  ventas: number
  /** Unidades vendidas, o comandas en los grupos por medio de pago, mesera y tiempo. */
  cantidad: number
}

export interface GrupoProducto extends Grupo {
  /** Ventas que sí tienen costo: la base de la ganancia y del margen. */
  ventasConCosto: number
  ganancia: number
}

export interface Reporte {
  ventas: number
  comandas: number
  ticket: number
  /** Del más al menos vendido. Incluye en cero los del menú que no se vendieron. */
  productos: GrupoProducto[]
  adiciones: Grupo[]
  porMedio: Grupo[]
  porCategoria: Grupo[]
  porMesera: Grupo[]
  porHora: Grupo[]
  porDia: Grupo[]
  /** Una entrada por cada fecha con ventas; el id es la fecha ISO. */
  porFecha: Grupo[]
  ventasConCosto: number
  ganancia: number
  /** Lo vendido sin costo registrado; queda fuera de la ganancia. */
  sinCosto: string[]
}

/** Ganancia sobre ventas, de 0 a 1. Null si no hay ventas con costo. */
export const margen = (g: { ganancia: number; ventasConCosto: number }) =>
  g.ventasConCosto > 0 ? g.ganancia / g.ventasConCosto : null

const obtener = <T extends Grupo>(mapa: Map<string, T>, id: string, crear: () => T): T => {
  let g = mapa.get(id)
  if (!g) mapa.set(id, (g = crear()))
  return g
}

const sumar = (g: Grupo, ventas: number, cantidad: number) => {
  g.ventas += ventas
  g.cantidad += cantidad
}

const vacio = (id: string, nombre: string): Grupo => ({ id, nombre, ventas: 0, cantidad: 0 })
const productoVacio = (id: string, nombre: string): GrupoProducto => ({
  ...vacio(id, nombre),
  ventasConCosto: 0,
  ganancia: 0,
})

/** Cada tamaño se mide como un producto aparte. */
const claveVendido = (productoId: string, tamano: { id: string } | null) =>
  tamano ? `${productoId}:${tamano.id}` : productoId
const nombreVendido = (nombre: string, tamano: { nombre: string } | null) =>
  tamano ? `${nombre} (${tamano.nombre})` : nombre

const porVentas = (mapa: Map<string, Grupo>) => [...mapa.values()].sort((a, b) => b.ventas - a.ventas)
const porCantidad = <T extends Grupo>(mapa: Map<string, T>) =>
  [...mapa.values()].sort((a, b) => b.cantidad - a.cantidad || b.ventas - a.ventas)

export function generarReporte(
  comandas: Comanda[],
  registros: RegistroCosto[],
  menu: Menu,
): Reporte {
  const costos = agruparCostos(registros)
  const productos = new Map(
    menu.productos
      .flatMap((p) =>
        (p.tamanos.length ? p.tamanos : [null]).map((t) =>
          productoVacio(claveVendido(p.id, t), nombreVendido(p.nombre, t)),
        ),
      )
      .map((g) => [g.id, g]),
  )
  const adiciones = new Map(
    [
      ...menu.adiciones,
      ...menu.productos.flatMap((p) =>
        p.adiciones.map((a) => ({ ...a, nombre: `${a.nombre} (${p.nombre})` })),
      ),
    ].map((a) => [a.id, vacio(a.id, a.nombre)]),
  )
  const medios = new Map<string, Grupo>()
  const categorias = new Map<string, Grupo>()
  const meseras = new Map<string, Grupo>()
  const porHora = Array.from({ length: 24 }, (_, h) => vacio(String(h), `${h}:00`))
  const porDia = DIAS_SEMANA.map((d, i) => vacio(String(i), d))
  const fechas = new Map<string, Grupo>()
  const sinCosto = new Set<string>()
  let ventas = 0
  let numero = 0
  let ventasConCosto = 0
  let ganancia = 0

  for (const c of comandas) {
    if (c.estado !== 'cerrada' || !c.fin || !c.medioPago) continue
    ventas += c.total
    numero++
    // El pago combinado se reparte: cada medio recibe solo lo que de verdad entró por él.
    for (const [medio, valor] of Object.entries(partes(c)))
      if (valor > 0)
        sumar(
          obtener(medios, medio, () =>
            vacio(medio, medio === 'efectivo' ? 'Efectivo' : 'Transferencia'),
          ),
          valor,
          1,
        )
    sumar(obtener(meseras, c.meseraId, () => vacio(c.meseraId, c.mesera)), c.total, 1)
    sumar(porHora[horaDelDia(c.fin)]!, c.total, 1)
    sumar(porDia[diaSemana(c.fin)]!, c.total, 1)
    const fecha = fechaIso(c.fin)
    sumar(obtener(fechas, fecha, () => vacio(fecha, fecha)), c.total, 1)

    for (const l of c.lineas) {
      const vendido = totalLinea(l)
      const clave = claveVendido(l.productoId, l.tamano)
      const producto = obtener(productos, clave, () =>
        productoVacio(clave, nombreVendido(l.nombre, l.tamano)),
      )
      sumar(producto, vendido, l.cantidad)
      sumar(
        obtener(categorias, l.categoriaId, () => vacio(l.categoriaId, l.categoria)),
        vendido,
        l.cantidad,
      )
      for (const a of l.adiciones)
        sumar(
          obtener(adiciones, a.id, () => vacio(a.id, a.nombre)),
          a.precio * l.cantidad,
          l.cantidad,
        )
      const { total: costo, faltan } = costoLinea(costos, l, c.creada)
      if (faltan.length) {
        faltan.forEach((f) => sinCosto.add(f))
        continue
      }
      producto.ventasConCosto += vendido
      producto.ganancia += vendido - costo
      ventasConCosto += vendido
      ganancia += vendido - costo
    }
  }

  return {
    ventas,
    comandas: numero,
    ticket: numero ? Math.round(ventas / numero) : 0,
    productos: porCantidad(productos),
    adiciones: porCantidad(adiciones),
    porMedio: porVentas(medios),
    porCategoria: porVentas(categorias),
    porMesera: porVentas(meseras),
    porHora,
    porDia,
    porFecha: [...fechas.values()].sort((a, b) => a.id.localeCompare(b.id)),
    ventasConCosto,
    ganancia,
    sinCosto: [...sinCosto],
  }
}
