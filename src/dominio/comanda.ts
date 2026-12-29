import { ErrorNegocio, type Id, type Linea, type Menu, type Opcion, type Producto } from './modelo'
import { adicionesDe, rebajar } from './menu'

export const RAZON_MINIMA = 3
export const LINEAS_MAXIMAS = 100

export const precioUnitario = (l: Linea) =>
  l.precio + l.adiciones.reduce((suma, a) => suma + a.precio, 0)

export const totalLinea = (l: Linea) => precioUnitario(l) * l.cantidad

export const totalComanda = (lineas: Linea[]) => lineas.reduce((s, l) => s + totalLinea(l), 0)

export const contarProductos = (lineas: Linea[]) => lineas.reduce((s, l) => s + l.cantidad, 0)

export interface Seleccion {
  tamanoId: Id | null
  adiciones: Id[]
  cantidad: number
  nota: string
}

/** Incluye las adiciones que la línea ya tenía aunque hoy no estén en el menú. */
export const adicionesParaLinea = (p: Producto, menu: Menu, base: Linea | null): Opcion[] => {
  const guardadas = base?.adiciones ?? []
  const actuales = adicionesDe(p, menu)
  return [
    ...actuales.map((a) => guardadas.find((g) => g.id === a.id) ?? a),
    ...guardadas.filter((g) => !actuales.some((a) => a.id === g.id)),
  ]
}

/**
 * Arma una línea con los precios de hoy. Si se está editando una línea (`base`),
 * lo que no cambió conserva el precio que ya tenía (RNF10).
 */
export function armarLinea(
  id: Id,
  p: Producto,
  menu: Menu,
  s: Seleccion,
  base: Linea | null = null,
): Linea {
  const tamano = p.tamanos.find((t) => t.id === s.tamanoId) ?? null
  if (p.tamanos.length && !tamano) throw new ErrorNegocio('Elija un tamaño.')
  const mismoTamano = base !== null && (base.tamano?.id ?? null) === (tamano?.id ?? null)
  return {
    id,
    productoId: p.id,
    nombre: p.nombre,
    categoriaId: p.categoriaId,
    categoria: menu.categorias.find((c) => c.id === p.categoriaId)?.nombre ?? 'Sin categoría',
    tamano: tamano && { id: tamano.id, nombre: tamano.nombre },
    precio: mismoTamano ? base.precio : rebajar(tamano?.precio ?? p.precio, p),
    adiciones: adicionesParaLinea(p, menu, base).filter((a) => s.adiciones.includes(a.id)),
    cantidad: s.cantidad,
    nota: s.nota.trim(),
  }
}

const huella = (l: Linea, conCantidad: boolean) =>
  JSON.stringify([
    l.productoId,
    l.tamano?.id ?? null,
    l.precio,
    l.adiciones.map((a) => [a.id, a.precio]).sort(),
    l.nota,
    conCantidad ? [l.id, l.cantidad] : null,
  ])

/** Suma la cantidad si ya hay una línea idéntica. */
export const agregarLinea = (lineas: Linea[], nueva: Linea): Linea[] => {
  const igual = lineas.find((l) => huella(l, false) === huella(nueva, false))
  return igual
    ? lineas.map((l) => (l === igual ? { ...l, cantidad: l.cantidad + nueva.cantidad } : l))
    : [...lineas, nueva]
}

export const mismoPedido = (a: Linea[], b: Linea[]) =>
  a.length === b.length && a.every((l, i) => huella(l, true) === huella(b[i]!, true))

/** Productos agotados o retirados del menú de los que se está pidiendo más que lo ya guardado. */
export const noDisponibles = (lineas: Linea[], guardadas: Linea[], menu: Menu): string[] => {
  const cuenta = (ls: Linea[], id: Id) =>
    contarProductos(ls.filter((l) => l.productoId === id))
  return [...new Map(lineas.map((l) => [l.productoId, l.nombre]))]
    .filter(([id]) => menu.productos.find((p) => p.id === id)?.agotado !== false)
    .filter(([id]) => cuenta(lineas, id) > cuenta(guardadas, id))
    .map(([, nombre]) => nombre)
}

/** "2 Calzone (Grande)" */
export const resumenLinea = (l: Linea) =>
  `${l.cantidad} ${l.nombre}${l.tamano ? ` (${l.tamano.nombre})` : ''}`
