import { create } from 'zustand'
import type { EstadoSesion } from '../../aplicacion/puertos'

export const useSesion = create<{ sesion: EstadoSesion }>(() => ({ sesion: { tipo: 'cargando' } }))

/** Solo para pantallas que ya están detrás del inicio de sesión. */
export const useUsuario = () => {
  const sesion = useSesion((s) => s.sesion)
  if (sesion.tipo !== 'dentro') throw new Error('No hay sesión')
  return sesion.usuario
}
