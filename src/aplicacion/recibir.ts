import { loQueFalta } from '../dominio/pedido'
import type { Comanda, Id, Linea } from '../dominio/modelo'
import type { RepoComandas } from './puertos'

export interface Destino {
  /** La comanda sin cobrar de este pedido, si la hay. */
  abierta: Comanda | null
  /** Lo que aún no se ha cobrado de lo que el cliente pide. */
  porCobrar: Linea[]
  /** Cuántas comandas de este pedido ya se cobraron. */
  cobradas: number
}

/** A dónde va un pedido que llega: para no registrar dos veces lo mismo. */
export async function ubicarPedido(
  repo: RepoComandas,
  pedidoId: Id | null,
  lineas: Linea[],
): Promise<Destino> {
  const previas = pedidoId ? await repo.delPedido(pedidoId) : []
  const cerradas = previas.filter((c) => c.estado === 'cerrada')
  return {
    abierta: previas.find((c) => c.estado === 'abierta') ?? null,
    porCobrar: cerradas.length
      ? loQueFalta(
          cerradas.flatMap((c) => c.lineas),
          lineas,
        )
      : lineas,
    cobradas: cerradas.length,
  }
}
