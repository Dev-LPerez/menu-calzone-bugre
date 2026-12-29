import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, describe, test } from 'vitest'
import { crearEntorno, dbDe, preparar, type Entorno, type Nombre } from './entorno'

let e: Entorno
const como = (n: Nombre | null) => dbDe(e, n)

beforeAll(async () => {
  e = await crearEntorno('demo-reglas')
  await preparar(e)
})
afterAll(() => e?.cleanup())

const costo = () => ({ clave: 'producto:p1', valor: 100, desde: serverTimestamp() })

describe('público', () => {
  test('lee el menú y nada más', async () => {
    const db = como(null)
    await assertSucceeds(getDocs(collection(db, 'productos')))
    await assertSucceeds(getDocs(collection(db, 'categorias')))
    await assertFails(getDocs(collection(db, 'usuarios')))
    await assertFails(getDocs(collection(db, 'logins')))
    await assertFails(getDocs(collection(db, 'comandas')))
    await assertFails(getDocs(collection(db, 'costos')))
    await assertFails(updateDoc(doc(db, 'productos/p1'), { precio: 1 }))
  })
})

describe('costos', () => {
  test('solo el administrador los lee y registra', async () => {
    await assertSucceeds(setDoc(doc(como('jefe'), 'costos/a'), costo()))
    await assertSucceeds(getDocs(collection(como('jefe'), 'costos')))
    await assertFails(getDoc(doc(como('ana'), 'costos/a')))
    await assertFails(setDoc(doc(como('ana'), 'costos/b'), costo()))
  })
  test('un costo registrado no se cambia', async () => {
    await assertFails(updateDoc(doc(como('jefe'), 'costos/a'), { valor: 1 }))
  })
})

describe('usuarios', () => {
  test('una mesera no puede darse permisos ni crear accesos', async () => {
    const db = como('ana')
    await assertFails(updateDoc(doc(db, 'usuarios/ana'), { rol: 'admin' }))
    await assertFails(updateDoc(doc(db, 'usuarios/ana'), { 'permisos.agotados': true }))
    await assertFails(setDoc(doc(db, 'accesos/uid-ana'), { usuarioId: 'jefe' }))
    await assertFails(getDoc(doc(db, 'usuarios/bea')))
  })
  test('una cuenta sin acceso, desactivada o anulada no entra', async () => {
    const abiertas = (db: Firestore) =>
      getDocs(query(collection(db, 'comandas'), where('estado', '==', 'abierta')))
    const cuenta = (uid: string) =>
      e.authenticatedContext(uid).firestore() as unknown as Firestore
    await assertSucceeds(abiertas(como('ana')))
    await assertFails(abiertas(cuenta('desconocido')))
    await assertFails(abiertas(cuenta('uid-viejo')))
    await assertFails(abiertas(como('inactiva')))
  })
})

describe('productos agotados', () => {
  test('dependen del permiso y solo tocan ese campo', async () => {
    await assertFails(updateDoc(doc(como('ana'), 'productos/p1'), { agotado: true }))
    await assertSucceeds(
      updateDoc(doc(como('jefe'), 'usuarios/ana'), { 'permisos.agotados': true }),
    )
    await assertSucceeds(updateDoc(doc(como('ana'), 'productos/p1'), { agotado: true }))
    await assertFails(updateDoc(doc(como('ana'), 'productos/p1'), { agotado: false, precio: 1 }))
  })
})
