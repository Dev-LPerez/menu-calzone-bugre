import { doc, serverTimestamp } from 'firebase/firestore'
import type { CompartirLista } from '../aplicacion/puertos'
import { db, escribir } from './firebase'

const INTENTOS = 5
const ESPERA = 6000

const codigoAlAzar = () =>
  String(crypto.getRandomValues(new Uint16Array(1))[0]! % 10_000).padStart(4, '0')

const conLimite = <T>(tarea: Promise<T>) =>
  Promise.race([
    tarea,
    new Promise<never>((_, fallar) => setTimeout(() => fallar(new Error('Sin respuesta')), ESPERA)),
  ])

export const compartirLista: CompartirLista = {
  async publicar(datos) {
    for (let intento = 1; ; intento++) {
      const codigo = codigoAlAzar()
      try {
        await conLimite(
          escribir((tx) =>
            tx.set(doc(db, 'listas', codigo), { datos, creada: serverTimestamp() }),
          ),
        )
        return codigo
      } catch (error) {
        // Las reglas rechazan un código que otro cliente está usando: se prueba otro.
        const ocupado = (error as { code?: string }).code === 'permission-denied'
        if (!ocupado || intento === INTENTOS) throw error
      }
    }
  },
}
