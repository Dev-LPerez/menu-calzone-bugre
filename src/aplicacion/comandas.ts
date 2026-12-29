import { exigirCambio, type Cambio } from '../dominio/correccion'
import {
  LINEAS_MAXIMAS,
  noDisponibles,
  RAZON_MINIMA,
  totalComanda,
} from '../dominio/comanda'
import {
  ErrorNegocio,
  type Comanda,
  type Id,
  type Linea,
  type MedioPago,
  type Menu,
  type Usuario,
} from '../dominio/modelo'
import type { RepoComandas } from './puertos'

export interface Pedido {
  id: Id
  /** null mientras no se haya guardado por primera vez. */
  numero: number | null
  version: number
  lineas: Linea[]
  guardadas: Linea[]
  referencia: string
  /** Para comparar y saber si cambió. */
  referenciaGuardada: string
  pedidoId: Id | null
}

export async function guardarPedido(
  repo: RepoComandas,
  pedido: Pedido,
  menu: Menu,
  autor: Usuario,
): Promise<number> {
  const { id, numero, version, lineas, guardadas } = pedido
  if (lineas.length === 0) throw new ErrorNegocio('Agregue al menos un producto.')
  if (lineas.length > LINEAS_MAXIMAS)
    throw new ErrorNegocio('La comanda es muy larga. Divídala en dos.')
  const faltan = noDisponibles(lineas, guardadas, menu)
  if (faltan.length)
    throw new ErrorNegocio(`Ya no hay: ${faltan.join(', ')}. Quítelo para guardar.`)
  const total = totalComanda(lineas)
  const datos = { referencia: (pedido.referencia ?? '').trim(), pedidoId: pedido.pedidoId }
  if (numero === null) return repo.crear(id, lineas, total, autor, datos)
  await repo.editar(id, version, lineas, total, datos)
  return numero
}

export const cobrarComanda = (
  repo: RepoComandas,
  comanda: Comanda,
  medio: MedioPago | null,
  comprobante: string | null,
  autor: Usuario,
  efectivo = 0,
) => {
  if (!medio) throw new ErrorNegocio('Elija el medio de pago.')
  const mixto = medio === 'mixto'
  if (mixto && !(Number.isInteger(efectivo) && efectivo > 0 && efectivo < comanda.total))
    throw new ErrorNegocio('El efectivo debe ser mayor que cero y menor que el total.')
  return repo.cerrar(
    comanda.id,
    comanda.version,
    medio,
    medio === 'efectivo' ? null : comprobante,
    autor,
    mixto ? efectivo : undefined,
  )
}

export const corregirComanda = (
  repo: RepoComandas,
  comanda: Comanda,
  cambio: Cambio,
  nota: string,
  autor: Usuario,
) => {
  exigirCambio(comanda, cambio, nota)
  return repo.corregir(comanda, cambio, nota.trim(), autor)
}

export const anularComanda = (
  repo: RepoComandas,
  comanda: Comanda,
  razon: string,
  autor: Usuario,
) => {
  const limpia = razon.trim()
  if (limpia.length < RAZON_MINIMA) throw new ErrorNegocio('Escriba la razón de la anulación.')
  return repo.anular(comanda.id, limpia, autor)
}
