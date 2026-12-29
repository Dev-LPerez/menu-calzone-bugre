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
