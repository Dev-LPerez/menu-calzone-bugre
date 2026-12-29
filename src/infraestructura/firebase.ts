import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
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

// App Check: deja pasar solo a esta página, no a programas que usen la clave pública.
// Se activa en producción al definir la clave del sitio.
if (!usarEmulador && env.VITE_RECAPTCHA_SITE_KEY)
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  })

export const db = initializeFirestore(app, {
  localCache: guardaEnDispositivo(window.location.pathname)
    ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    : memoryLocalCache(),
})
// Otro puerto sirve para probar contra un emulador aparte, sin tocar los datos.
if (usarEmulador)
  connectFirestoreEmulator(db, hostEmulador, Number(env.VITE_PUERTO_FIRESTORE ?? 8080))

/** Una transacción falla sin conexión en vez de dejar el cambio pendiente (RNF14). */
export const escribir = (cambios: (tx: Transaction) => void) =>
  runTransaction(db, async (tx) => cambios(tx))
