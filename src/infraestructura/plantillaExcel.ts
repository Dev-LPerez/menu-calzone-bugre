import { INSTRUCCIONES, PLANTILLA } from '../dominio/importacion'
import { celda, ENCABEZADO, hoja, libro, TITULO } from './libroExcel'

const ancho = (titulo: string) => Math.max(18, titulo.length + 6)

export function crearPlantilla(): Blob {
  const instrucciones = hoja(
    [
      celda(0, 1, 'Plantilla para importar el menú', TITULO),
      '',
      ...INSTRUCCIONES.map((texto, i) => celda(0, i + 3, texto, 0)),
    ],
    [100],
  )
  return libro([
    { nombre: 'Instrucciones', contenido: instrucciones },
    ...Object.entries(PLANTILLA).map(([nombre, titulos]) => ({
      nombre,
      contenido: hoja(
        [titulos.map((t, i) => celda(i, 1, t, ENCABEZADO)).join('')],
        titulos.map(ancho),
        '',
        true,
      ),
    })),
  ])
}
