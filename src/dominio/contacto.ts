/** Se guarda solo el usuario y el número; la dirección se arma al mostrarla. */

/** Acepta "@usuario", "usuario" o el enlace del perfil. "" si está vacío; null si no sirve. */
export function usuarioInstagram(texto: string): string | null {
  const limpio = texto.trim()
  if (!limpio) return ''
  const usuario = limpio
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(usuario) ? usuario : null
}

/** Acepta el enlace de la página, también el de tipo "profile.php?id=", o solo su nombre. */
export function paginaFacebook(texto: string): string | null {
  const limpio = texto.trim()
  if (!limpio) return ''
  const ruta = limpio.replace(/^(https?:\/\/)?((www|m|web)\.)?(facebook|fb)\.com\//i, '').replace(/^@/, '')
  const perfil = /^profile\.php\?id=(\d+)/.exec(ruta)
  if (perfil) return `profile.php?id=${perfil[1]}`
  const pagina = ruta.replace(/[?#].*$/, '').replace(/\/+$/, '')
  return /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(pagina) && pagina.length <= 120 ? pagina : null
}

/** Acepta "@usuario", "usuario" o el enlace del perfil. */
export function usuarioTiktok(texto: string): string | null {
  const limpio = texto.trim()
  if (!limpio) return ''
  const usuario = limpio
    .replace(/^(https?:\/\/)?(www\.)?tiktok\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
  return /^[A-Za-z0-9._]{2,24}$/.test(usuario) ? usuario : null
}

/** Un celular colombiano de 10 dígitos recibe el 57; otro país se escribe con su indicativo. */
export function numeroWhatsapp(texto: string): string | null {
  const limpio = texto.trim()
  if (!limpio) return ''
  if (!/^\+?[\d\s()-]+$/.test(limpio)) return null
  const digitos = limpio.replace(/\D/g, '')
  if (/^3\d{9}$/.test(digitos)) return `57${digitos}`
  return /^\d{11,15}$/.test(digitos) ? digitos : null
}

export const enlaceInstagram = (usuario: string) => `https://www.instagram.com/${usuario}/`
export const enlaceFacebook = (pagina: string) => `https://www.facebook.com/${pagina}`
export const enlaceTiktok = (usuario: string) => `https://www.tiktok.com/@${usuario}`
export const enlaceWhatsapp = (numero: string) => `https://wa.me/${numero}`
