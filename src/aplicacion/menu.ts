import { ErrorNegocio, type Categoria, type Menu } from '../dominio/modelo'
import type { EdicionMenu } from './puertos'

export async function eliminarCategoria(edicion: EdicionMenu, menu: Menu, categoria: Categoria) {
  if (menu.productos.some((p) => p.categoriaId === categoria.id))
    throw new ErrorNegocio(
      `"${categoria.nombre}" todavía tiene productos. Páselos a otra categoría o elimínelos primero.`,
    )
  await edicion.eliminarCategoria(categoria.id)
}
