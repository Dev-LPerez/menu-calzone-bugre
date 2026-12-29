const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** No usa crypto.randomUUID: no existe al abrir la app por http desde un celular. */
export const nuevoId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(20)), (n) => LETRAS[n % 36]).join('')
