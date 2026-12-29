import type { LectorQr } from '../aplicacion/puertos'

// Una foto grande con muare a veces solo se lee reducida: se prueban varios tamaños.
const LADOS = [1000, 1600, 640]

const lienzo = document.createElement('canvas')

export const lectorQr: LectorQr = {
  async leer(imagen, ancho, alto) {
    // Se descarga solo al escanear.
    const { default: jsQR } = await import('jsqr')
    const contexto = lienzo.getContext('2d', { willReadFrequently: true })!
    let anterior = 0
    for (const lado of LADOS) {
      const escala = Math.min(1, lado / Math.max(ancho, alto))
      if (escala === anterior) continue
      anterior = escala
      lienzo.width = Math.round(ancho * escala)
      lienzo.height = Math.round(alto * escala)
      contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
      const { data, width, height } = contexto.getImageData(0, 0, lienzo.width, lienzo.height)
      const qr = jsQR(data, width, height, { inversionAttempts: 'dontInvert' })
      if (qr) return qr.data
    }
    return null
  },
}
