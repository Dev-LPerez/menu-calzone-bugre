/**
 * Solo el menú público se guarda en el dispositivo (RNF03). La operación usa memoria:
 * si compartiera la base guardada con una pestaña del menú, sus consultas saldrían por
 * esa pestaña, que no tiene sesión, y no dejaría entrar.
 */
export const guardaEnDispositivo = (ruta: string) => !/^\/operacion(\/|$)/i.test(ruta)
