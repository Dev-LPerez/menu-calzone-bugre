import type { Importador } from '../aplicacion/puertos'
import { ErrorNegocio } from '../dominio/modelo'

export const importador: Importador = {
  plantilla: async () => (await import('./plantillaExcel')).crearPlantilla(),
  async leer(archivo) {
    if (archivo.size > 5_000_000) throw new ErrorNegocio('El archivo es demasiado grande.')
    const { leerExcel } = await import('./lectorExcel')
    return leerExcel(new Uint8Array(await archivo.arrayBuffer()))
  },
}
