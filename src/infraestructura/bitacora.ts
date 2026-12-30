import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import type { Tipo } from '../dominio/actividad'
import { db } from './firebase'

/** Guardado en el navegador; no identifica a la persona. */
export function idEquipo() {
  try {
    let id = localStorage.getItem('equipo-id')
    if (!id) {
      id = Math.random().toString(36).slice(2, 8)
      localStorage.setItem('equipo-id', id)
    }
    return id
  } catch {
    return 'sin-id'
  }
}

function aparato() {
  const a = navigator.userAgent
  const sistema =
    /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iPhone' : /Windows/.test(a) ? 'Windows'
    : /Mac/.test(a) ? 'Mac' : /Linux/.test(a) ? 'Linux' : 'Otro'
  const nav =
    /Instagram/.test(a) ? 'Instagram' : /FBAN|FBAV/.test(a) ? 'Facebook' : /Edg/.test(a) ? 'Edge'
    : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Chrome|CriOS/.test(a) ? 'Chrome'
    : /Safari/.test(a) ? 'Safari' : 'Navegador'
  return `${sistema}, ${nav}`
}

export interface Autor {
  nombre: string
  rol: string
}

/** Nunca falla ni detiene la acción que se está anotando. */
export async function anotar(tipo: Tipo, detalle: string, autor?: Autor | null) {
  try {
    await addDoc(collection(db, 'registro'), {
      tipo,
      detalle: detalle.slice(0, 200),
      usuario: autor?.nombre.slice(0, 80) ?? '',
      rol: autor?.rol ?? '',
      equipo: idEquipo(),
      aparato: aparato(),
      fecha: serverTimestamp(),
    })
  } catch {
    // Sin reglas publicadas o sin conexión no se anota, y la aplicación sigue igual.
  }
}
