import { createContext, useContext } from 'react'
import type { CompartirLista, LecturaMenu, ServiciosOperacion } from '../aplicacion/puertos'
import type { Menu, Negocio } from '../dominio/modelo'

export const ContextoLectura = createContext<LecturaMenu | null>(null)
export const ContextoCompartir = createContext<CompartirLista | null>(null)
export const ContextoOperacion = createContext<ServiciosOperacion | null>(null)
/** Menú y negocio en vivo, compartidos por todas las pantallas de la operación. */
export const ContextoDatos = createContext<{ menu: Menu; negocio: Negocio | null } | null>(null)

function exigir<T>(valor: T | null): T {
  if (!valor) throw new Error('Falta el proveedor de contexto')
  return valor
}

export const useLectura = () => exigir(useContext(ContextoLectura))
export const useCompartir = () => exigir(useContext(ContextoCompartir))
export const useServicios = () => exigir(useContext(ContextoOperacion))
export const useDatos = () => exigir(useContext(ContextoDatos))
