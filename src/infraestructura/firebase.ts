import { initializeApp } from 'firebase/app'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  runTransaction,
  type Transaction,
} from 'firebase/firestore'
import { guardaEnDispositivo } from './cache'

const env = import.meta.env

export const opciones = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
export const usarEmulador = env.VITE_USE_EMULATORS === 'true'
// Mismo host que la página, para que funcione también desde un celular.
export const hostEmulador = window.location.hostname

export const app = initializeApp(opciones)

export const db = initializeFirestore(app, {
  localCache: guardaEnDispositivo(window.location.pathname)
    ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    : memoryLocalCache(),
})
if (usarEmulador) connectFirestoreEmulator(db, hostEmulador, 8080)

/** Una transacción falla sin conexión en vez de dejar el cambio pendiente (RNF14). */
export const escribir = (cambios: (tx: Transaction) => void) =>
  runTransaction(db, async (tx) => cambios(tx))
