/** Lo que el administrador puede cambiar en una comanda ya cobrada, siempre con una nota. */
import { mismoPedido, RAZON_MINIMA, totalComanda } from './comanda'
import { ErrorNegocio, type Comanda, type Linea, type MedioPago } from './modelo'

export interface Cambio {
  anular: boolean
  lineas: Linea[]
  medioPago: MedioPago
  /** Parte en efectivo de un pago combinado. */
  efectivo: number
}

export const cambioDe = (c: Comanda): Cambio => ({
  anular: false,
  lineas: c.lineas,
  medioPago: c.medioPago ?? 'efectivo',
  efectivo: c.efectivo ?? 0,
})

export const hayCambio = (c: Comanda, n: Cambio) =>
  n.anular ||
  n.medioPago !== c.medioPago ||
  (n.medioPago === 'mixto' && n.efectivo !== c.efectivo) ||
  !mismoPedido(c.lineas, n.lineas)

/** Por qué no se puede guardar, o null si está bien. */
export function problema(c: Comanda, n: Cambio, nota: string): string | null {
  if (!hayCambio(c, n)) return 'No ha cambiado nada.'
  if (!n.anular) {
    if (!n.lineas.length) return 'Sin productos: anule la comanda.'
    const total = totalComanda(n.lineas)
    if (n.medioPago === 'mixto' && !(n.efectivo > 0 && n.efectivo < total))
      return 'El efectivo debe ser mayor que cero y menor que el total.'
  }
  if (nota.trim().length < RAZON_MINIMA) return 'Escriba la nota de la corrección.'
  return null
}

export function exigirCambio(c: Comanda, n: Cambio, nota: string) {
  const error = problema(c, n, nota)
  if (error) throw new ErrorNegocio(error)
}
