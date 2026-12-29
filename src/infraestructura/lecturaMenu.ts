import {
  collection,
  doc,
  getDocFromCache,
  getDocFromServer,
  onSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore'
import type { LecturaMenu } from '../aplicacion/puertos'
import type { AdicionGeneral, Categoria, Negocio, Producto } from '../dominio/modelo'
import { insistir } from './insistir'
import { db } from './firebase'

const lista = <T>(s: QuerySnapshot) => s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)

const fotos = new Map<string, Promise<string | null>>()

async function traerFoto(productoId: string, version: number) {
  const ref = doc(db, 'fotos', productoId)
  try {
    const guardada = await getDocFromCache(ref)
    if (guardada.data()?.version === version) return guardada.data()!.datos as string
  } catch {
    // No está en el dispositivo.
  }
  return ((await insistir(() => getDocFromServer(ref))).data()?.datos as string | undefined) ?? null
}

export const lecturaMenu: LecturaMenu = {
  observarNegocio: (alCambiar, alFallar) =>
    onSnapshot(
      doc(db, 'negocio', 'config'),
      (s) => alCambiar(s.exists() ? (s.data() as Negocio) : null),
      alFallar,
    ),

  observarMenu(alCambiar, alFallar) {
    let categorias: Categoria[] | undefined
    let productos: Producto[] | undefined
    let adiciones: AdicionGeneral[] | undefined
    const avisar = () => {
      if (!categorias || !productos || !adiciones) return
      alCambiar({
        categorias: [...categorias].sort((a, b) => a.orden - b.orden),
        productos: [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        adiciones: [...adiciones].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      })
    }
    const bajas = [
      onSnapshot(
        collection(db, 'categorias'),
        (s) => {
          categorias = lista(s)
          avisar()
        },
        alFallar,
      ),
      onSnapshot(
        collection(db, 'productos'),
        (s) => {
          productos = lista(s)
          avisar()
        },
        alFallar,
      ),
      onSnapshot(
        collection(db, 'adicionesGenerales'),
        (s) => {
          adiciones = lista(s)
          avisar()
        },
        alFallar,
      ),
    ]
    return () => bajas.forEach((baja) => baja())
  },

  foto(productoId, version) {
    const clave = `${productoId}/${version}`
    let foto = fotos.get(clave)
    if (!foto) {
      foto = traerFoto(productoId, version)
      foto.catch(() => fotos.delete(clave))
      fotos.set(clave, foto)
    }
    return foto
  },
}
