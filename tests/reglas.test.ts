// @vitest-environment node
import { readFileSync } from 'node:fs'
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, test } from 'vitest'

let entorno: RulesTestEnvironment

beforeAll(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? 'localhost:8080').split(':')
  entorno = await initializeTestEnvironment({
    // Proyecto aparte, para no tocar los datos de desarrollo.
    projectId: 'demo-pruebas',
    firestore: { host, port: Number(port), rules: readFileSync('firestore.rules', 'utf8') },
  })
})

afterAll(() => entorno?.cleanup())

test('sin sesión no se puede leer ni escribir costos', async () => {
  const ref = doc(entorno.unauthenticatedContext().firestore(), 'costos/prueba')
  await assertFails(getDoc(ref))
  await assertFails(setDoc(ref, { valor: 1 }))
})
