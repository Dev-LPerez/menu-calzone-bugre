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

// El texto va dentro de un QR: los identificadores se acortan para que se pueda leer.
const corto = (id: Id) => id.slice(0, 6)
const buscar = <T extends { id: Id }>(lista: T[], ref: string) => {
  const hallados = lista.filter((x) => corto(x.id) === ref)
  return hallados.length === 1 ? hallados[0]! : null
}
const escapar = (t: string) => encodeURIComponent(t).replaceAll('.', '%2E').replaceAll('~', '%7E')

const MARCA = '/operacion/recibir#p='

/** La dirección que va en el QR del cliente. */
export const enlaceDePedido = (origen: string, datos: string) => `${origen}${MARCA}${datos}`

/** El pedido que trae esa dirección, venga del sitio que venga; null si es otro QR. */
export const datosDeEnlace = (texto: string) => {
  const inicio = texto.indexOf(MARCA)
  return inicio < 0 ? null : texto.slice(inicio + MARCA.length)
}

/** Identificador de un pedido: el mismo que genera `nuevoId`. */
const PEDIDO = /^[a-z0-9]{20}$/

export const codificarLista = (lista: Eleccion[], pedidoId = '') =>
  (pedidoId ? `${pedidoId}!` : '') +
  lista
    .map((e) =>
      [
        corto(e.productoId),
        e.tamanoId ? corto(e.tamanoId) : '',
        e.adiciones.map(corto).join('-'),
        e.cantidad,
        escapar(e.nota),
      ].join('.'),
    )
    .join('~')

/**
 * Lee un texto que viene de fuera: solo entra lo que coincide con el menú actual.
 * `perdidas` cuenta los productos o adiciones que no se pudieron recuperar.
 */
export function descifrarLista(texto: string, menu: Menu, nuevoId: () => Id) {
  const elecciones: Eleccion[] = []
  let perdidas = 0
  const corte = texto.indexOf('!')
  const inicio = corte >= 0 && PEDIDO.test(texto.slice(0, corte)) ? corte + 1 : 0
  const pedidoId = inicio ? texto.slice(0, corte) : null
  for (const parte of texto.slice(inicio).split('~').slice(0, ELECCIONES_MAXIMAS)) {
    const [ref = '', tamano = '', adiciones = '', cantidad = '', nota = ''] = parte.split('.')
    const producto = buscar(menu.productos, ref)
    const tamanoId = producto && tamano ? (buscar(producto.tamanos, tamano)?.id ?? null) : null
    const n = Number(cantidad)
    if (!producto || (producto.tamanos.length && !tamanoId) || !Number.isInteger(n) || n < 1) {
      perdidas++
      continue
    }
    const disponibles = adicionesDe(producto, menu)
    const elegidas = adiciones
      .split('-')
      .filter(Boolean)
      .flatMap((r) => {
        const a = buscar(disponibles, r)
        if (!a) perdidas++
        return a ? [a.id] : []
      })
    let limpia = ''
    try {
      limpia = decodeURIComponent(nota).slice(0, NOTA_MAXIMA)
    } catch {
      // Una nota ilegible no impide recibir el pedido.
    }
    elecciones.push({
      id: nuevoId(),
      productoId: producto.id,
      tamanoId,
      adiciones: elegidas,
      cantidad: Math.min(n, 99),
      nota: limpia,
    })
  }
  return { elecciones, perdidas, pedidoId }
}
