import type { Plan } from '../dominio/importacion'
import { ErrorNegocio, type Negocio } from '../dominio/modelo'
import type { EdicionMenu, RepoCostos } from './puertos'

export async function importarMenu(
  edicion: EdicionMenu,
  costos: RepoCostos,
  negocio: Negocio | null,
  plan: Plan,
) {
  if (plan.errores.length) throw new ErrorNegocio('Corrija el archivo antes de importar.')
  if (plan.negocio)
    await edicion.guardarNegocio({ nombre: plan.negocio, logo: negocio?.logo ?? null })
  if (plan.categorias.length) await edicion.guardarCategorias(plan.categorias)
  for (const producto of plan.productos) await edicion.guardarProducto(producto)
  for (const adicion of plan.adiciones) await edicion.guardarAdicion(adicion)
  // Una transacción admite pocas escrituras.
  for (let i = 0; i < plan.costos.length; i += 400)
    await costos.registrar(plan.costos.slice(i, i + 400))
}
