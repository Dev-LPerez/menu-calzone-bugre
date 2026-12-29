import { deleteApp, initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import { app, hostEmulador, opciones, usarEmulador } from './firebase'

const conectar = (a: Auth) => {
  if (usarEmulador) connectAuthEmulator(a, `http://${hostEmulador}:${import.meta.env.VITE_PUERTO_AUTH ?? 9099}`, { disableWarnings: true })
  return a
}

export const auth = conectar(getAuth(app))

/** Usa una app aparte para que el administrador no pierda su sesión. */
export async function crearCuenta(correo: string, clave: string) {
  const aparte = initializeApp(opciones, `alta-${Date.now()}`)
  try {
    const authAparte = conectar(initializeAuth(aparte, { persistence: inMemoryPersistence }))
    return (await createUserWithEmailAndPassword(authAparte, correo, clave)).user.uid
  } finally {
    await deleteApp(aparte)
  }
}
