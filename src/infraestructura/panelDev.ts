/**
 * Acceso del desarrollador al registro de actividad. Usa una app de Firebase aparte, para no
 * mezclar su sesión con la de la operación. La barrera real son las reglas: solo lee quien
 * tenga documento en `desarrolladores`, que se crea con `npm run crear-dev`.
 */
import { FirebaseError, initializeApp } from 'firebase/app'
import {
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  getDocs,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore'
import type { Evento } from '../dominio/actividad'
import { ErrorNegocio } from '../dominio/modelo'
import { hostEmulador, opciones, usarEmulador } from './firebase'

/** El mismo que usa scripts/crear-dev.mjs. */
const CORREO = 'desarrollador@dev.local'

const app = initializeApp(opciones, 'dev')
const auth = initializeAuth(app, { persistence: browserSessionPersistence })
const db = initializeFirestore(app, {})
if (usarEmulador) {
  connectAuthEmulator(
    auth,
    `http://${hostEmulador}:${import.meta.env.VITE_PUERTO_AUTH ?? 9099}`,
    { disableWarnings: true },
  )
  connectFirestoreEmulator(db, hostEmulador, Number(import.meta.env.VITE_PUERTO_FIRESTORE ?? 8080))
}
const registro = collection(db, 'registro')

export const MAXIMO = 1000

export const panelDev = {
  observarSesion: (alCambiar: (dentro: boolean) => void) =>
    onAuthStateChanged(auth, (cuenta) => alCambiar(!!cuenta)),

  async entrar(clave: string) {
    try {
      await signInWithEmailAndPassword(auth, CORREO, clave)
    } catch (e) {
      if (e instanceof FirebaseError && e.code === 'auth/too-many-requests')
        throw new ErrorNegocio('Demasiados intentos. Espere unos minutos.')
      if (e instanceof FirebaseError && e.code !== 'auth/network-request-failed')
        throw new ErrorNegocio('Contraseña incorrecta.')
      throw e
    }
  },

  salir: () => signOut(auth),

  observar: (alCambiar: (e: Evento[]) => void, alFallar: (e: Error) => void) =>
    onSnapshot(
      query(registro, orderBy('fecha', 'desc'), limit(MAXIMO)),
      (s) =>
        alCambiar(
          s.docs.map((d) => {
            const x = d.data()
            return { ...x, id: d.id, fecha: (x.fecha as Timestamp).toDate() } as Evento
          }),
        ),
      alFallar,
    ),

  async borrarTodo() {
    for (;;) {
      const { docs } = await getDocs(query(registro, limit(400)))
      if (!docs.length) return
      const lote = writeBatch(db)
      docs.forEach((d) => lote.delete(d.ref))
      await lote.commit()
    }
  },
}
