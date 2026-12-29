import type { Exportador } from '../aplicacion/puertos'

// Las librerías se descargan solo cuando alguien pide el archivo.
export const exportador: Exportador = {
  tarjetasQr: async (datos) => (await import('./tarjetasPdf')).crearTarjetas(datos),
  pdf: async (informe) => (await import('./informePdf')).crearPdf(informe),
  excel: async (informe) => (await import('./informeExcel')).crearExcel(informe),
}
