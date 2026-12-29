import { rebajar } from './menu'
import type { Id, Linea, Menu, RegistroCosto } from './modelo'

export const claveProducto = (id: Id) => `producto:${id}`
export const claveTamano = (productoId: Id, id: Id) => `tamano:${productoId}:${id}`
export const claveAdicion = (id: Id) => `adicion:${id}`

export type Costos = Map<string, RegistroCosto[]>

/** Agrupa los registros por clave, del más antiguo al más nuevo. */
export const agruparCostos = (registros: RegistroCosto[]): Costos => {
  const grupos: Costos = new Map()
  for (const r of [...registros].sort((a, b) => a.desde.getTime() - b.desde.getTime()))
    grupos.set(r.clave, [...(grupos.get(r.clave) ?? []), r])
  return grupos
}

/**
 * Costo que regía en esa fecha (RNF10). Lo vendido antes de registrar el primer costo usa
 * ese primero; null si nunca se ha registrado.
 */
export const costoEn = (costos: Costos, clave: string, fecha: Date): number | null => {
  const registros = costos.get(clave)
  return (registros?.findLast((r) => r.desde <= fecha) ?? registros?.[0])?.valor ?? null
}

export const costoActual = (costos: Costos, clave: string): number | null =>
  costos.get(clave)?.at(-1)?.valor ?? null

/** Costo de la línea completa y nombres de lo que no tiene costo registrado. */
export function costoLinea(costos: Costos, l: Linea, fecha: Date) {
  const partes = [
    {
      nombre: l.tamano ? `${l.nombre} (${l.tamano.nombre})` : l.nombre,
      clave: l.tamano ? claveTamano(l.productoId, l.tamano.id) : claveProducto(l.productoId),
    },
    ...l.adiciones.map((a) => ({ nombre: `Adición ${a.nombre}`, clave: claveAdicion(a.id) })),
  ]
  let total = 0
  const faltan: string[] = []
  for (const { nombre, clave } of partes) {
    const costo = costoEn(costos, clave, fecha)
    if (costo === null) faltan.push(nombre)
    else total += costo * l.cantidad
  }
  return { total, faltan }
}

export interface Costeable {
  clave: string
  nombre: string
  precio: number
}

/** Todo lo que lleva costo, agrupado como se muestra en la pantalla. */
export const costeables = (menu: Menu): { titulo: string; items: Costeable[] }[] =>
  [
    ...menu.categorias.map((c) => ({
      titulo: c.nombre,
      items: menu.productos
        .filter((p) => p.categoriaId === c.id)
        .flatMap((p) => [
          ...(p.tamanos.length
            ? p.tamanos.map((t) => ({
                clave: claveTamano(p.id, t.id),
                nombre: `${p.nombre} (${t.nombre})`,
                precio: rebajar(t.precio, p),
              }))
            : [{ clave: claveProducto(p.id), nombre: p.nombre, precio: rebajar(p.precio, p) }]),
          ...p.adiciones.map((a) => ({
            clave: claveAdicion(a.id),
            nombre: `${a.nombre}, adición de ${p.nombre}`,
            precio: a.precio,
          })),
        ]),
    })),
    {
      titulo: 'Adiciones generales',
      items: menu.adiciones.map((a) => ({
        clave: claveAdicion(a.id),
        nombre: a.nombre,
        precio: a.precio,
      })),
    },
  ].filter((g) => g.items.length > 0)
