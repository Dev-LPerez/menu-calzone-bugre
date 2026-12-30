import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, test } from 'vitest'
import { equiposDe } from '../src/dominio/actividad'
import { crearEntorno, dbDe, preparar, type Entorno } from './entorno'

let e: Entorno

beforeAll(async () => {
  e = await crearEntorno('demo-registro')
  await preparar(e)
  await e.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'desarrolladores/dev'), { creado: serverTimestamp() })
  })
})
afterAll(() => e?.cleanup())

const nota = (tipo: string, usuario = '', rol = '') => ({
  tipo,
  detalle: 'x',
  usuario,
  rol,
  equipo: 'abc123',
  aparato: 'Android, Chrome',
  fecha: serverTimestamp(),
})

describe('registro de actividad', () => {
  test('un cliente solo anota visitas y pedidos, sin nombre', async () => {
    const db = dbDe(e, null)
    await assertSucceeds(setDoc(doc(db, 'registro/a'), nota('visita')))
    await assertSucceeds(setDoc(doc(db, 'registro/b'), nota('pedido')))
    await assertFails(setDoc(doc(db, 'registro/c'), nota('comanda')))
    await assertFails(setDoc(doc(db, 'registro/d'), nota('visita', 'Jefe', 'admin')))
    await assertFails(getDocs(collection(db, 'registro')))
  })

  test('ni el administrador lo lee, lo cambia o lo borra', async () => {
    const db = dbDe(e, 'jefe')
    await assertSucceeds(setDoc(doc(db, 'registro/e'), nota('menu', 'Jefe', 'admin')))
    await assertFails(getDocs(collection(db, 'registro')))
    await assertFails(deleteDoc(doc(db, 'registro/e')))
    await assertFails(setDoc(doc(db, 'registro/e'), nota('menu')))
    await assertFails(setDoc(doc(db, 'desarrolladores/uid-jefe'), { creado: serverTimestamp() }))
  })

  test('el desarrollador lo lee y lo borra', async () => {
    const db = e.authenticatedContext('dev').firestore()
    await assertSucceeds(getDocs(collection(db, 'registro')))
    await assertSucceeds(deleteDoc(doc(db, 'registro/a')))
  })

  test('junta los registros por equipo', () => {
    const base = { id: '', tipo: 'ingreso' as const, detalle: '', rol: '', aparato: 'Mac' }
    const [primero, segundo] = equiposDe([
      { ...base, equipo: 'a', usuario: 'Ana', fecha: new Date(1000) },
      { ...base, equipo: 'b', usuario: '', fecha: new Date(3000) },
      { ...base, equipo: 'a', usuario: 'Ana', fecha: new Date(2000) },
    ])
    if (primero?.id !== 'b' || segundo?.acciones !== 2 || segundo.usuarios.join() !== 'Ana')
      throw new Error('mal agrupado')
  })
})
