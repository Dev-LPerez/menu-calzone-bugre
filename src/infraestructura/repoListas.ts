import { doc, getDocFromServer } from 'firebase/firestore'
import type { RepoListas } from '../aplicacion/puertos'
import { insistir } from './insistir'
import { db } from './firebase'

export const repoListas: RepoListas = {
  async leer(codigo) {
    try {
      const lista = await insistir(() => getDocFromServer(doc(db, 'listas', codigo)))
      return (lista.data()?.datos as string | undefined) ?? null
    } catch (error) {
      // Una lista vencida se niega igual que una que no existe.
      if ((error as { code?: string }).code === 'permission-denied') return null
      throw error
    }
  },
}
