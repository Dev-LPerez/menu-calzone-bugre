/** Esperas entre intentos, en milisegundos. */
const ESPERAS = [400, 900, 2000]

/**
 * Repite una lectura que falló porque el canal con la base se cortó un momento, algo común
 * en un celular. Cualquier otro error sale de una vez.
 */
export async function insistir<T>(leer: () => Promise<T>, esperas = ESPERAS): Promise<T> {
  for (let intento = 0; ; intento++) {
    try {
      return await leer()
    } catch (error) {
      const cortado = (error as { code?: string }).code === 'unavailable'
      if (!cortado || intento >= esperas.length) throw error
      await new Promise((listo) => setTimeout(listo, esperas[intento]))
    }
  }
}
