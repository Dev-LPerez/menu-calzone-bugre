import comprimir from 'browser-image-compression'
import type { Fotos, UsoFoto } from '../aplicacion/puertos'
import { ErrorNegocio } from '../dominio/modelo'

const LIMITES: Record<UsoFoto, { maxSizeMB: number; maxWidthOrHeight: number }> = {
  producto: { maxSizeMB: 0.12, maxWidthOrHeight: 800 },
  logo: { maxSizeMB: 0.15, maxWidthOrHeight: 400 },
  comprobante: { maxSizeMB: 0.4, maxWidthOrHeight: 1600 },
}

/** Un documento de Firestore admite 1 MiB; se deja margen para los demás campos. */
const MAXIMO = 900_000

export const fotos: Fotos = {
  async preparar(archivo, uso) {
    let datos: string
    try {
      const lista = await comprimir(archivo, {
        ...LIMITES[uso],
        // El modo con worker descarga un script de otro sitio.
        useWebWorker: false,
        // Un logo puede tener fondo transparente.
        fileType: uso === 'logo' && archivo.type === 'image/png' ? 'image/png' : 'image/jpeg',
      })
      datos = await comprimir.getDataUrlFromFile(lista)
    } catch {
      throw new ErrorNegocio('No se pudo leer esa imagen. Pruebe con una foto JPG o PNG.')
    }
    if (datos.length > MAXIMO)
      throw new ErrorNegocio('La imagen sigue siendo muy pesada. Pruebe con otra.')
    return datos
  },
}
