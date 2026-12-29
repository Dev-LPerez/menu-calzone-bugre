import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { EstadoSesion } from '../src/aplicacion/puertos'
import { guardaEnDispositivo } from '../src/infraestructura/cache'
import { sesion } from '../src/infraestructura/sesion'

// Imita a Firebase Auth: solo avisa cuando la cuenta cambia.
const falso = vi.hoisted(() => {
  const estado = {
    cuenta: null as { uid: string } | null,
    avisar: (_: { uid: string } | null) => {},
    fallaLectura: false,
  }
  const poner = (cuenta: { uid: string } | null) => {
    if (cuenta?.uid === estado.cuenta?.uid) return
    estado.cuenta = cuenta
    estado.avisar(cuenta)
  }
  return { estado, poner }
})

vi.mock('../src/infraestructura/firebase', () => ({ db: {} }))
vi.mock('../src/infraestructura/auth', () => ({ auth: {} }))
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_: unknown, avisar: typeof falso.estado.avisar) => {
    falso.estado.avisar = avisar
    avisar(falso.estado.cuenta)
    return () => {}
  },
  signInWithEmailAndPassword: async (_: unknown, __: string, clave: string) => {
    const { FirebaseError } = await import('firebase/app')
    if (clave !== 'buena') throw new FirebaseError('auth/wrong-password', 'x')
    falso.poner({ uid: 'u1' })
  },
  signOut: async () => falso.poner(null),
}))
vi.mock('firebase/firestore', () => ({
  doc: (_: unknown, coleccion: string, id: string) => `${coleccion}/${id}`,
  getDocFromServer: async (ruta: string) => {
    if (ruta.startsWith('accesos/') && falso.estado.fallaLectura) throw new Error('rechazado')
    return { exists: () => true, data: () => ({ version: 1, usuarioId: 'p1' }) }
  },
  onSnapshot: (_: string, avisar: (s: unknown) => void) => {
    avisar({ id: 'p1', exists: () => true, data: () => ({ activo: true, nombre: 'Persona' }) })
    return () => {}
  },
}))

let estados: EstadoSesion[]
const ultimo = () => estados.at(-1)!
const asentar = () => new Promise((listo) => setTimeout(listo, 0))

beforeEach(() => {
  falso.estado.cuenta = null
  falso.estado.fallaLectura = false
  estados = []
  sesion.observar((e) => estados.push(e))
})

describe('inicio de sesión', () => {
  test('después de una contraseña mala, la buena entra sin recargar', async () => {
    await expect(sesion.entrar('persona', 'mala')).rejects.toThrow('no coinciden')
    await sesion.entrar('persona', 'buena')
    await asentar()
    expect(ultimo().tipo).toBe('dentro')
  })

  test('si falla la carga del usuario, el siguiente intento entra sin recargar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    falso.estado.fallaLectura = true
    await sesion.entrar('persona', 'buena')
    await asentar()
    expect(ultimo()).toMatchObject({ tipo: 'fuera', motivo: expect.stringContaining('Intente') })

    falso.estado.fallaLectura = false
    await sesion.entrar('persona', 'buena')
    await asentar()
    expect(ultimo().tipo).toBe('dentro')
  })
})

test('solo el menú público usa la base guardada en el dispositivo', () => {
  expect(['/', '/otra', '/operaciones'].map(guardaEnDispositivo)).toEqual([true, true, true])
  expect(['/operacion', '/operacion/', '/operacion/mas'].map(guardaEnDispositivo)).toEqual([
    false,
    false,
    false,
  ])
})
