import { doc } from 'firebase/firestore'
import type { EdicionMenu } from '../aplicacion/puertos'
import { db, escribir } from './firebase'

export const edicionMenu: EdicionMenu = {
  guardarNegocio: ({ nombre, logo }) =>
    escribir((tx) => tx.set(doc(db, 'negocio', 'config'), { nombre, logo })),

  guardarCategorias: (categorias) =>
    escribir((tx) =>
      categorias.forEach(({ id, nombre, orden }) =>
        tx.set(doc(db, 'categorias', id), { nombre, orden }),
      ),
    ),

  eliminarCategoria: (id) => escribir((tx) => tx.delete(doc(db, 'categorias', id))),

  guardarProducto: ({ id, ...datos }, foto) =>
    escribir((tx) => {
      const refFoto = doc(db, 'fotos', id)
      let { fotoVersion } = datos
      if (foto) {
        fotoVersion = Date.now()
        tx.set(refFoto, { datos: foto, version: fotoVersion })
      } else if (foto === null) {
        fotoVersion = 0
        tx.delete(refFoto)
      }
      tx.set(doc(db, 'productos', id), { ...datos, fotoVersion })
    }),

  eliminarProducto: (id) =>
    escribir((tx) => {
      tx.delete(doc(db, 'productos', id))
      tx.delete(doc(db, 'fotos', id))
    }),

  guardarAdicion: ({ id, ...datos }) =>
    escribir((tx) => tx.set(doc(db, 'adicionesGenerales', id), datos)),

  eliminarAdicion: (id) => escribir((tx) => tx.delete(doc(db, 'adicionesGenerales', id))),

  marcarAgotado: (id, agotado) =>
    escribir((tx) => tx.update(doc(db, 'productos', id), { agotado })),
}
