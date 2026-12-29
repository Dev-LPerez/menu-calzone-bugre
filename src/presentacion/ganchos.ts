import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ErrorNegocio } from '../dominio/modelo'

const suscribirConexion = (avisar: () => void) => {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

export const useConexion = () => useSyncExternalStore(suscribirConexion, () => navigator.onLine)

const mensajeDe = (e: unknown) => {
  if (e instanceof ErrorNegocio) return e.message
  const codigo = (e as { code?: string })?.code ?? ''
  if (codigo.includes('permission-denied')) return 'No tiene permiso para hacer esto.'
  if (codigo.includes('unavailable') || codigo.includes('network'))
    return 'No hay conexión con el servidor. Nada se guardó; intente de nuevo.'
  console.error(e)
  return 'No se pudo completar. Revise la conexión e intente de nuevo.'
}

/** Bloquea la acción mientras corre (RNF07) y no la deja empezar sin conexión (RNF14). */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const corriendo = useRef(false)

  const ejecutar = useCallback(async (accion: () => Promise<unknown>): Promise<boolean> => {
    if (corriendo.current) return false
    if (!navigator.onLine) {
      setError('No hay conexión. Nada se guardó; intente cuando vuelva.')
      return false
    }
    corriendo.current = true
    setOcupado(true)
    setError(null)
    try {
      await accion()
      return true
    } catch (e) {
      setError(mensajeDe(e))
      return false
    } finally {
      corriendo.current = false
      setOcupado(false)
    }
  }, [])

  return { ejecutar, ocupado, error, setError }
}

/** Se suscribe a un dato en vivo. `iniciar` debe ser estable. */
export function useObservado<T>(
  iniciar: (alCambiar: (v: T) => void, alFallar: (e: Error) => void) => () => void,
) {
  const [estado, setEstado] = useState<{ dato?: T; error?: string }>({})
  useEffect(
    () =>
      iniciar(
        (dato) => setEstado({ dato }),
        (e) => setEstado({ error: mensajeDe(e) }),
      ),
    [iniciar],
  )
  return estado
}
