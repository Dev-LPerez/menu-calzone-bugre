// Crea un administrador o le cambia la contraseña si ya existe.
// Sin credenciales de Firebase, trabaja sobre el emulador.
import { createInterface } from 'node:readline/promises'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const consola = createInterface({ input: process.stdin, output: process.stdout })
const pedir = async (variable, pregunta) =>
  (process.env[variable] ?? (await consola.question(pregunta))).trim()

const usuario = (await pedir('ADMIN_USUARIO', 'Usuario (letras y números): ')).toLowerCase()
const nombre = await pedir('ADMIN_NOMBRE', 'Nombre: ')
const clave = await pedir('ADMIN_CLAVE', 'Contraseña (mínimo 6 caracteres): ')
consola.close()

if (!/^[a-z0-9]{3,20}$/.test(usuario) || !nombre || clave.length < 6) {
  console.error('Datos no válidos: usuario de 3 a 20 letras o números, nombre y contraseña de 6 o más.')
  process.exit(1)
}

initializeApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID })
const db = getFirestore()
const auth = getAuth()

const login = await db.doc(`logins/${usuario}`).get()
if (login.exists) {
  const ref = db.doc(`usuarios/${login.data().usuarioId}`)
  const actual = (await ref.get()).data()
  if (actual.rol !== 'admin') {
    console.error('Ese usuario es de una mesera. Su contraseña se cambia desde el panel.')
    process.exit(1)
  }
  await auth.updateUser(actual.uid, { password: clave })
  await ref.update({ nombre })
  console.log(`Contraseña de "${usuario}" actualizada.`)
} else {
  const email = `${usuario}@operacion.local`
  const { uid } = await auth
    .createUser({ email, password: clave })
    .catch(async (e) => {
      // Quedó de un intento anterior que no terminó.
      if (e.code !== 'auth/email-already-exists') throw e
      const cuenta = await auth.getUserByEmail(email)
      return auth.updateUser(cuenta.uid, { password: clave })
    })
  const ref = db.collection('usuarios').doc()
  const lote = db.batch()
  lote.set(ref, {
    nombre,
    usuario,
    rol: 'admin',
    permisos: { comandas: true, cobrar: true, agotados: true },
    activo: true,
    uid,
  })
  lote.set(db.doc(`accesos/${uid}`), { usuarioId: ref.id })
  lote.set(db.doc(`logins/${usuario}`), { usuarioId: ref.id, version: 1 })
  await lote.commit()
  console.log(`Administrador "${usuario}" creado.`)
}
process.exit(0)
