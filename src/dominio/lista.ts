/** El pedido que el cliente arma en su celular para mostrarlo o pasarlo a la mesera. */
import { armarLinea, type Seleccion } from './comanda'
import { adicionesDe } from './menu'
import type { Id, Linea, Menu } from './modelo'

export interface Eleccion extends Seleccion {
  id: Id
  productoId: Id
}

export const ELECCIONES_MAXIMAS = 20
export const NOTA_MAXIMA = 80
export const HORAS_DE_VIDA = 3

export const vencida = (desde: number, ahora: number) =>
  ahora - desde > HORAS_DE_VIDA * 3_600_000

const iguales = (a: Eleccion, b: Eleccion) =>
  a.productoId === b.productoId &&
  a.tamanoId === b.tamanoId &&
  a.nota === b.nota &&
  [...a.adiciones].sort().join() === [...b.adiciones].sort().join()

/** Suma la cantidad si ya se eligió lo mismo. */
export function agregarEleccion(lista: Eleccion[], nueva: Eleccion): Eleccion[] {
  const igual = lista.find((e) => iguales(e, nueva))
  if (igual)
    return lista.map((e) =>
      e === igual ? { ...e, cantidad: Math.min(e.cantidad + nueva.cantidad, 99) } : e,
    )
  return lista.length < ELECCIONES_MAXIMAS ? [...lista, nueva] : lista
}

/** Lo que queda por pedir al quitar, por cantidades, lo que ya se pagó. */
export function descontar(lista: Eleccion[], pagadas: Eleccion[]): Eleccion[] {
  const porQuitar = pagadas.map((e) => ({ ...e }))
  return lista.flatMap((e) => {
    let cantidad = e.cantidad
    for (const p of porQuitar) {
      if (!iguales(e, p)) continue
      const usado = Math.min(cantidad, p.cantidad)
      cantidad -= usado
      p.cantidad -= usado
    }
    return cantidad ? [{ ...e, cantidad }] : []
  })
}

/** Lo que dice una línea ya cobrada, en forma de elección. */
export const eleccionDeLinea = (l: Linea): Eleccion => ({
  id: l.id,
  productoId: l.productoId,
  tamanoId: l.tamano?.id ?? null,
  adiciones: l.adiciones.map((a) => a.id),
  cantidad: l.cantidad,
  nota: l.nota,
})

/** La línea con los precios de hoy, o null si el producto o el tamaño ya no existen. */
export function lineaDeEleccion(e: Eleccion, menu: Menu): Linea | null {
  const producto = menu.productos.find((p) => p.id === e.productoId)
  if (!producto) return null
  if (producto.tamanos.length && !producto.tamanos.some((t) => t.id === e.tamanoId)) return null
  return armarLinea(e.id, producto, menu, e)
}

// Va dentro de un QR y de un código: un JSON corto, con los identificadores recortados.
// No lleva ninguna dirección: solo lo entiende la pantalla de recibir pedidos.
const corto = (id: Id) => id.slice(0, 6)
const buscar = <T extends { id: Id }>(lista: T[], ref: string) => {
  const hallados = lista.filter((x) => corto(x.id) === ref)
  return hallados.length === 1 ? hallados[0]! : null
}
/** Identificador de un pedido: el mismo que genera `nuevoId`. */
const PEDIDO = /^[a-z0-9]{20}$/

/** Producto, tamaño, adiciones, cantidad y nota. */
type Item = [string, string, string[], number, string]

export const codificarLista = (lista: Eleccion[], pedidoId = '') =>
  JSON.stringify({
    pedido: pedidoId,
    items: lista.map(
      (e): Item => [
        corto(e.productoId),
        e.tamanoId ? corto(e.tamanoId) : '',
        e.adiciones.map(corto),
        e.cantidad,
        e.nota,
      ],
    ),
  })

/** El contenido del texto si tiene forma de pedido; null si es otra cosa. */
function abrirPedido(texto: string) {
  try {
    const d = JSON.parse(texto) as { pedido?: unknown; items?: unknown } | null
    return d && Array.isArray(d.items) ? { pedido: d.pedido, items: d.items as unknown[] } : null
  } catch {
    return null
  }
}

export const esPedido = (texto: string) => abrirPedido(texto) !== null

/**
 * Lee un texto que viene de fuera: solo entra lo que coincide con el menú actual.
 * `perdidas` cuenta los productos o adiciones que no se pudieron recuperar.
 */
export function descifrarLista(texto: string, menu: Menu, nuevoId: () => Id) {
  const elecciones: Eleccion[] = []
  let perdidas = 0
  const datos = abrirPedido(texto)
  const pedidoId =
    typeof datos?.pedido === 'string' && PEDIDO.test(datos.pedido) ? datos.pedido : null
  for (const item of datos?.items.slice(0, ELECCIONES_MAXIMAS) ?? []) {
    const [ref, tamano, adiciones, n, nota] = Array.isArray(item) ? (item as unknown[]) : []
    const producto = typeof ref === 'string' ? buscar(menu.productos, ref) : null
    const tamanoId =
      producto && typeof tamano === 'string' && tamano
        ? (buscar(producto.tamanos, tamano)?.id ?? null)
        : null
    if (
      !producto ||
      (producto.tamanos.length && !tamanoId) ||
      typeof n !== 'number' ||
      !Number.isInteger(n) ||
      n < 1
    ) {
      perdidas++
      continue
    }
    const disponibles = adicionesDe(producto, menu)
    const elegidas = (Array.isArray(adiciones) ? adiciones : []).flatMap((r) => {
      const a = typeof r === 'string' ? buscar(disponibles, r) : null
      if (!a) perdidas++
      return a ? [a.id] : []
    })
    elecciones.push({
      id: nuevoId(),
      productoId: producto.id,
      tamanoId,
      adiciones: elegidas,
      cantidad: Math.min(n, 99),
      nota: typeof nota === 'string' ? nota.slice(0, NOTA_MAXIMA) : '',
    })
  }
  return { elecciones, perdidas, pedidoId }
}
