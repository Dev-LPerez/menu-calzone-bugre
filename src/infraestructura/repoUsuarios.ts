import { FirebaseError } from 'firebase/app'
import {
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  query,
  runTransaction,
  where,
} from 'firebase/firestore'
import type { RepoUsuarios } from '../aplicacion/puertos'
import { ErrorNegocio, type Usuario } from '../dominio/modelo'
import { correoInterno } from '../dominio/usuarios'
import { insistir } from './insistir'
import { crearCuenta } from './auth'
import { db, escribir } from './firebase'

const usuarios = collection(db, 'usuarios')

/** Si un intento anterior dejó una cuenta a medias, pasa a la versión siguiente. */
async function crearCuentaLibre(usuario: string, desde: number, clave: string) {
  for (let version = desde; version < desde + 10; version++) {
    try {
      return { uid: await crearCuenta(correoInterno(usuario, version), clave), version }
    } catch (e) {
      if (!(e instanceof FirebaseError) || e.code !== 'auth/email-already-in-use') throw e
    }
  }
  throw new ErrorNegocio('No se pudo crear la cuenta. Pruebe con otro usuario.')
}

export const repoUsuarios: RepoUsuarios = {
  observarMeseras: (alCambiar, alFallar) =>
    onSnapshot(
      query(usuarios, where('rol', '==', 'mesera')),
      (s) =>
        alCambiar(
          s.docs
            .map((d) => ({ ...d.data(), id: d.id }) as Usuario)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        ),
      alFallar,
    ),

  async crearMesera(nombre, usuario, clave, permisos) {
    const refLogin = doc(db, 'logins', usuario)
    const ocupado = new ErrorNegocio(`El usuario "${usuario}" ya existe. Elija otro.`)
    if ((await insistir(() => getDocFromServer(refLogin))).exists()) throw ocupado
    const { uid, version } = await crearCuentaLibre(usuario, 1, clave)
    const ref = doc(usuarios)
    await runTransaction(db, async (tx) => {
      if ((await tx.get(refLogin)).exists()) throw ocupado
      tx.set(ref, { nombre, usuario, rol: 'mesera', permisos, activo: true, uid })
      tx.set(doc(db, 'accesos', uid), { usuarioId: ref.id })
      tx.set(refLogin, { usuarioId: ref.id, version })
    })
  },

  actualizar: (id, cambios) => escribir((tx) => tx.update(doc(usuarios, id), cambios)),

  async cambiarClave({ id, usuario }, clave) {
    const refLogin = doc(db, 'logins', usuario)
    const actual = (await insistir(() => getDocFromServer(refLogin))).data()?.version ?? 1
    const { uid, version } = await crearCuentaLibre(usuario, actual + 1, clave)
    await runTransaction(db, async (tx) => {
      const anterior = (await tx.get(doc(usuarios, id))).data()?.uid as string
      tx.delete(doc(db, 'accesos', anterior))
      tx.set(doc(db, 'accesos', uid), { usuarioId: id })
      tx.set(refLogin, { usuarioId: id, version })
      tx.update(doc(usuarios, id), { uid })
    })
  },
}
