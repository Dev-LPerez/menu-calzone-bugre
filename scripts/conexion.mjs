// Conecta los scripts con el emulador o, con --produccion, con el Firebase real.
import { readFileSync } from 'node:fs'
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const LLAVE = 'claves/firebase.json'

let app
if (process.argv.includes('--produccion')) {
  delete process.env.FIRESTORE_EMULATOR_HOST
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST
  let llave
  try {
    llave = JSON.parse(readFileSync(LLAVE, 'utf8'))
  } catch {
    console.error(`Falta la llave de Firebase en ${LLAVE}. El README explica cómo obtenerla.`)
    process.exit(1)
  }
  app = initializeApp({ credential: cert(llave) })
  console.log(`Firebase real: ${llave.project_id}`)
} else {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    console.error('No hay emulador configurado. Ejecute este comando con docker compose exec app.')
    process.exit(1)
  }
  app = initializeApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID })
  console.log('Emulador local')
}

export const db = getFirestore(app)
export const auth = getAuth(app)
