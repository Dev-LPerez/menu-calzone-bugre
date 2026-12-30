// Crea la cuenta que abre /dev, o le cambia la contraseña. No queda guardada en ningún archivo.
// Trabaja sobre el emulador, o sobre el Firebase real con --produccion.
import { createInterface } from 'node:readline/promises'
import { auth, db } from './conexion.mjs'

const CORREO = 'desarrollador@dev.local'
const consola = createInterface({ input: process.stdin, output: process.stdout })
const clave = (
  process.env.DEV_CLAVE ?? (await consola.question('Contraseña para /dev (mínimo 10 caracteres): '))
).trim()
consola.close()

if (clave.length < 10) {
  console.error('La contraseña debe tener 10 caracteres o más.')
  process.exit(1)
}

const cuenta = await auth.getUserByEmail(CORREO).catch((e) => {
  if (e.code !== 'auth/user-not-found') throw e
  return null
})
const { uid } = cuenta
  ? await auth.updateUser(cuenta.uid, { password: clave })
  : await auth.createUser({ email: CORREO, password: clave })
// Las reglas no dejan escribir aquí desde la aplicación: solo se llega con la llave.
await db.doc(`desarrolladores/${uid}`).set({ creado: new Date() })
console.log('Listo. Entre por /dev con esa contraseña.')
process.exit(0)
