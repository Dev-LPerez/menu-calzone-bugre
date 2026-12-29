import type { Permisos, Usuario } from './modelo'

export const PERMISOS_INICIALES: Permisos = { comandas: true, cobrar: true, agotados: false }
export const CLAVE_MINIMA = 6

export const puede = (u: Usuario, permiso: keyof Permisos) =>
  u.activo && (u.rol === 'admin' || u.permisos[permiso])

export const normalizarUsuario = (texto: string) => texto.trim().toLowerCase()

export const usuarioValido = (usuario: string) => /^[a-z0-9]{3,20}$/.test(usuario)

/** Cada contraseña nueva usa otra cuenta, por eso el correo interno lleva versión. */
export const correoInterno = (usuario: string, version: number) =>
  `${usuario}${version > 1 ? `.${version}` : ''}@operacion.local`
