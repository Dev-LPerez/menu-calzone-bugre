/** Comparar lo que el cliente pide con lo que ya está en sus comandas. */
import { resumenLinea } from './comanda'
import type { Linea } from './modelo'

/** Lo que hace que dos líneas sean el mismo plato, sin contar precio ni cantidad. */
const clave = (l: Linea) =>
  JSON.stringify([l.productoId, l.tamano?.id ?? null, l.adiciones.map((a) => a.id).sort(), l.nota])

/** Una línea por plato distinto, con las cantidades sumadas. */
const agrupar = (lineas: Linea[]) => {
  const grupos = new Map<string, Linea>()
  for (const l of lineas) {
    const previa = grupos.get(clave(l))
    grupos.set(clave(l), previa ? { ...previa, cantidad: previa.cantidad + l.cantidad } : l)
  }
  return grupos
}

export interface Diferencia {
  linea: Linea
  antes: number
  despues: number
}

export function diferencias(actual: Linea[], pedido: Linea[]): Diferencia[] {
  const [a, b] = [agrupar(actual), agrupar(pedido)]
  return [...new Set([...a.keys(), ...b.keys()])].flatMap((k) => {
    const antes = a.get(k)?.cantidad ?? 0
    const despues = b.get(k)?.cantidad ?? 0
    return antes === despues ? [] : [{ linea: (b.get(k) ?? a.get(k))!, antes, despues }]
  })
}

/** El pedido del cliente, conservando el precio de lo que ya estaba en la comanda. */
export function aplicarPedido(actual: Linea[], pedido: Linea[]): Linea[] {
  const previas = agrupar(actual)
  return [...agrupar(pedido)].map(([k, l]) => {
    const previa = previas.get(k)
    return previa ? { ...previa, cantidad: l.cantidad } : l
  })
}

/** Lo pedido que todavía no está en ninguna comanda ya cobrada. */
export function loQueFalta(cobradas: Linea[], pedido: Linea[]): Linea[] {
  const listas = agrupar(cobradas)
  return [...agrupar(pedido)].flatMap(([k, l]) => {
    const cantidad = l.cantidad - (listas.get(k)?.cantidad ?? 0)
    return cantidad > 0 ? [{ ...l, cantidad }] : []
  })
}

export const textoDiferencia = ({ linea, antes, despues }: Diferencia) => {
  const nombre = resumenLinea({ ...linea, cantidad: antes || despues }).replace(/^\d+ /, '')
  const detalle = [...linea.adiciones.map((a) => `con ${a.nombre}`), linea.nota].filter(Boolean)
  const todo = detalle.length ? `${nombre} (${detalle.join(', ')})` : nombre
  if (!antes) return `Agrega ${despues} ${todo}`
  if (!despues) return `Quita ${antes} ${todo}`
  return `${todo}: de ${antes} a ${despues}`
}
