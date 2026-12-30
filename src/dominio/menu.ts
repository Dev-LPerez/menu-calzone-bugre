import type { AdicionGeneral, Categoria, Id, Menu, Opcion, Producto } from './modelo'

export const aplicaA = (a: AdicionGeneral, p: Pick<Producto, 'id' | 'categoriaId'>) =>
  a.categorias.includes(p.categoriaId) || a.productos.includes(p.id)

/** Primero las específicas del producto y luego las generales que le aplican. */
export const adicionesDe = (p: Producto, menu: Menu): Opcion[] => [
  ...p.adiciones,
  ...menu.adiciones
    .filter((a) => aplicaA(a, p))
    .map(({ id, nombre, precio }) => ({ id, nombre, precio })),
]

/** El precio después del descuento del producto, redondeado a cien pesos. */
export const rebajar = (precio: number, p: Pick<Producto, 'descuento'>) =>
  p.descuento ? Math.round((precio * (100 - p.descuento)) / 10_000) * 100 : precio

/** El precio más bajo sin descuento. */
export const precioLista = (p: Producto) =>
  p.tamanos.length ? Math.min(...p.tamanos.map((t) => t.precio)) : p.precio

export const precioDesde = (p: Producto) => rebajar(precioLista(p), p)

/** Si el precio no cambia entre opciones, son sabores y no tamaños. */
export const sonTamanos = (p: Producto) => new Set(p.tamanos.map((t) => t.precio)).size > 1

/** Lo que costaría un producto con el tamaño y las adiciones elegidas. */
export const precioElegido = (
  p: Producto,
  tamanoId: Id | null,
  adiciones: Opcion[],
  elegidas: Id[],
) =>
  rebajar(p.tamanos.find((t) => t.id === tamanoId)?.precio ?? precioLista(p), p) +
  adiciones.filter((a) => elegidas.includes(a.id)).reduce((suma, a) => suma + a.precio, 0)

export interface Seccion {
  categoria: Categoria
  productos: Producto[]
}

export const seccionesDe = (menu: Menu, productos = menu.productos): Seccion[] =>
  menu.categorias
    .map((categoria) => ({
      categoria,
      productos: productos.filter((p) => p.categoriaId === categoria.id),
    }))
    .filter((s) => s.productos.length > 0)

const simplificar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const buscarProductos = (menu: Menu, texto: string) => {
  const buscado = simplificar(texto.trim())
  return buscado ? menu.productos.filter((p) => simplificar(p.nombre).includes(buscado)) : menu.productos
}

export const mover = (lista: Categoria[], id: Id, paso: -1 | 1): Categoria[] => {
  const copia = [...lista]
  const i = copia.findIndex((c) => c.id === id)
  const j = i + paso
  if (i < 0 || j < 0 || j >= copia.length) return lista
  ;[copia[i], copia[j]] = [copia[j]!, copia[i]!]
  return copia.map((c, orden) => ({ ...c, orden }))
}
