import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import {
  clearIndexedDbPersistence,
  doc,
  getDocFromServer,
  onSnapshot,
  terminate,
} from 'firebase/firestore'
import type { Sesion } from '../aplicacion/puertos'
import { ErrorNegocio, type Usuario } from '../dominio/modelo'
import { correoInterno, normalizarUsuario, usuarioValido } from '../dominio/usuarios'
import { auth } from './auth'
import { db } from './firebase'

const DATOS_INCORRECTOS = 'El usuario o la contraseña no coinciden.'

export const sesion: Sesion = {
  observar(alCambiar) {
    let dejarUsuario = () => {}
    let turno = 0
    const cerrar = (motivo?: string) => {
      dejarUsuario()
      alCambiar({ tipo: 'fuera', motivo })
      void signOut(auth)
    }
    const dejarAuth = onAuthStateChanged(auth, async (cuenta) => {
      const mio = ++turno
      dejarUsuario()
      if (!cuenta) {
        // Un cierre con motivo ya avisó; aquí solo importa el arranque sin sesión.
        if (mio === 1) alCambiar({ tipo: 'fuera' })
        return
      }
      alCambiar({ tipo: 'cargando' })
      try {
        const acceso = await getDocFromServer(doc(db, 'accesos', cuenta.uid))
        if (mio !== turno) return
        if (!acceso.exists()) return cerrar('Esta cuenta ya no tiene acceso.')
        dejarUsuario = onSnapshot(
          doc(db, 'usuarios', acceso.data().usuarioId),
          (s) => {
            const usuario = { ...s.data(), id: s.id } as Usuario
            if (!s.exists() || !usuario.activo) cerrar('Su usuario está desactivado.')
            else alCambiar({ tipo: 'dentro', usuario })
          },
          () => cerrar('Su contraseña cambió. Entre de nuevo.'),
        )
      } catch {
        if (mio === turno)
          alCambiar({ tipo: 'fuera', motivo: 'No hay conexión. Recargue cuando vuelva.' })
      }
    })
    return () => {
      turno++
      dejarAuth()
      dejarUsuario()
    }
  },

  async entrar(texto, clave) {
    const usuario = normalizarUsuario(texto)
    if (!usuarioValido(usuario)) throw new ErrorNegocio(DATOS_INCORRECTOS)
    const login = await getDocFromServer(doc(db, 'logins', usuario))
    if (!login.exists()) throw new ErrorNegocio(DATOS_INCORRECTOS)
    try {
      await signInWithEmailAndPassword(auth, correoInterno(usuario, login.data().version), clave)
    } catch (e) {
      if (e instanceof FirebaseError) {
        if (e.code === 'auth/too-many-requests')
          throw new ErrorNegocio('Demasiados intentos. Espere unos minutos.')
        if (e.code !== 'auth/network-request-failed') throw new ErrorNegocio(DATOS_INCORRECTOS)
      }
      throw e
    }
  },

  async salir() {
    await signOut(auth)
    // Borra lo guardado en el dispositivo: puede tener costos y comandas (RNF16).
    try {
      await terminate(db)
      await clearIndexedDbPersistence(db)
    } catch {
      // Hay otra pestaña abierta usando los datos.
    }
    window.location.reload()
  },
}
