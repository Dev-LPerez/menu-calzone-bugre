/** Hoja A4 con cuatro tarjetas iguales para recortar y poner en las mesas. */
import { jsPDF } from 'jspdf'
import type { TarjetaQr } from '../aplicacion/puertos'

const ANCHO = 105
const ALTO = 148.5
const BANDA = 50

export function crearTarjetas({ nombre, logo, url, qr }: TarjetaQr): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  for (const [x, y] of [[0, 0], [ANCHO, 0], [0, ALTO], [ANCHO, ALTO]] as const) {
    const centro = x + ANCHO / 2
    // La banda deja un borde blanco: las impresoras no llegan hasta la orilla.
    doc.setFillColor(58, 29, 11)
    doc.roundedRect(x + 6, y + 6, ANCHO - 12, BANDA, 4, 4, 'F')

    let conLogo = false
    if (logo)
      try {
        const { width, height } = doc.getImageProperties(logo)
        const escala = Math.min(40 / width, 22 / height)
        doc.addImage(logo, centro - (width * escala) / 2, y + 9, width * escala, height * escala, 'logo', 'FAST')
        conLogo = true
      } catch {
        // Un logo que no se puede leer no impide las tarjetas.
      }

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 252, 246)
    let tamano = 22
    let lineas: string[]
    // Un nombre largo se achica hasta caber en dos renglones.
    do {
      doc.setFontSize(tamano)
      lineas = doc.splitTextToSize(nombre, ANCHO - 22) as string[]
    } while (lineas.length > 2 && --tamano > 10)
    const renglon = tamano * 0.4
    const medio = conLogo ? y + 46 : y + 6 + BANDA / 2 + 2
    doc.text(lineas, centro, medio - ((lineas.length - 1) * renglon) / 2, { align: 'center' })

    doc.setTextColor(58, 29, 11)
    doc.setFontSize(16)
    doc.text('Escanee y vea nuestro menú', centro, y + 67, { align: 'center' })
    doc.addImage(qr, 'PNG', centro - 32, y + 70, 64, 64, 'qr', 'FAST')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(117, 71, 31)
    doc.text(doc.splitTextToSize(url, ANCHO - 16) as string[], centro, y + 140, { align: 'center' })
  }
  // Líneas de corte.
  doc.setDrawColor(190, 170, 140)
  doc.setLineDashPattern([2, 2], 0)
  doc.line(ANCHO, 0, ANCHO, ALTO * 2)
  doc.line(0, ALTO, ANCHO * 2, ALTO)
  return doc.output('blob')
}
