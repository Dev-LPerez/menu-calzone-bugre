import { readFileSync } from 'node:fs'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, type Firestore } from 'firebase/firestore'
import type { Permisos, Usuario } from '../src/dominio/modelo'

export async function crearEntorno(projectId: string) {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? 'localhost:8080').split(':')
  return initializeTestEnvironment({
    // Proyecto aparte, para no tocar los datos de desarrollo.
    projectId,
    firestore: { host: host!, port: Number(port), rules: readFileSync('firestore.rules', 'utf8') },
  })
}
export type Entorno = Awaited<ReturnType<typeof crearEntorno>>

export const persona = (
  id: string,
  rol: Usuario['rol'] = 'mesera',
  permisos: Partial<Permisos> = {},
  activo = true,
): Usuario => ({
  id,
  nombre: `Nombre ${id}`,
  usuario: id,
  rol,
  permisos: { comandas: true, cobrar: true, agotados: false, ...permisos },
  activo,
  uid: `uid-${id}`,
})

export const GENTE = {
  jefe: persona('jefe', 'admin'),
  ana: persona('ana'),
  bea: persona('bea'),
  sinpermisos: persona('sinpermisos', 'mesera', { comandas: false, cobrar: false }),
  inactiva: persona('inactiva', 'mesera', {}, false),
}
export type Nombre = keyof typeof GENTE

export const dbDe = (e: Entorno, nombre: Nombre | null) =>
  (nombre
    ? e.authenticatedContext(GENTE[nombre].uid)
    : e.unauthenticatedContext()
  ).firestore() as unknown as Firestore

export async function preparar(e: Entorno) {
  await e.clearFirestore()
  await e.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore
    for (const { id, ...datos } of Object.values(GENTE)) {
      await setDoc(doc(db, 'usuarios', id), datos)
      await setDoc(doc(db, 'accesos', datos.uid), { usuarioId: id })
      await setDoc(doc(db, 'logins', datos.usuario), { usuarioId: id, version: 1 })
    }
    // Cuenta anulada por un cambio de contraseña.
    await setDoc(doc(db, 'accesos', 'uid-viejo'), { usuarioId: 'ana' })
    await setDoc(doc(db, 'productos', 'p1'), { nombre: 'Uno', precio: 10_000, agotado: false })
  })
}
