import { collection, doc, getDocsFromServer, serverTimestamp } from 'firebase/firestore'
import type { RepoCostos } from '../aplicacion/puertos'
import { insistir } from './insistir'
import { db, escribir } from './firebase'

const costos = collection(db, 'costos')

export const repoCostos: RepoCostos = {
  async listar() {
    return (await insistir(() => getDocsFromServer(costos))).docs.map((d) => {
      const { clave, valor, desde } = d.data()
      return { clave, valor, desde: desde.toDate() }
    })
  },
  // Cada cambio es un registro nuevo; el anterior se conserva (RNF10).
  registrar: (cambios) =>
    escribir((tx) =>
      cambios.forEach(({ clave, valor }) =>
        tx.set(doc(costos), { clave, valor, desde: serverTimestamp() }),
      ),
    ),
}
