import type { Menu } from '../dominio/modelo'
import { generarReporte } from '../dominio/reportes'
import type { Rango } from '../dominio/tiempo'
import type { RepoComandas, RepoCostos } from './puertos'

export async function consultarReporte(
  comandas: RepoComandas,
  costos: RepoCostos,
  menu: Menu,
  { desde, hasta }: Rango,
) {
  const [cerradas, registros] = await Promise.all([
    comandas.cerradasEntre(desde, hasta),
    costos.listar(),
  ])
  return generarReporte(cerradas, registros, menu)
}

/** Todas las comandas anuladas del rango, página por página. */
export async function anuladasEntre(comandas: RepoComandas, { desde, hasta }: Rango) {
  const todas = []
  let cursor: unknown = undefined
  do {
    const p = await comandas.historial('anulada', desde, hasta, cursor)
    todas.push(...p.comandas)
    cursor = p.siguiente
  } while (cursor)
  return todas
}
