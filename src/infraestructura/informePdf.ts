import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import type { Celda, Formato, Informe } from '../dominio/informe'
import { dinero } from '../dominio/formato'

// Colores de la marca, los mismos de la aplicación.
const CACAO: [number, number, number] = [58, 29, 11]
const CORTEZA: [number, number, number] = [117, 71, 31]
const TRIGO: [number, number, number] = [216, 171, 98]
const CLARO: [number, number, number] = [243, 228, 200]

const MARGEN = 14
const ANCHO = 210 - MARGEN * 2
const FONDO = 297 - 16

const escribir = (v: Celda, f: Formato) => {
  if (v === null) return 'Sin dato'
  if (typeof v === 'string') return v
  if (f === 'dinero') return dinero(v)
  if (f === 'porcentaje') return `${Math.round(v * 100)} %`
  return String(v)
}

export function crearPdf(i: Informe): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  let y = 0

  const fuente = (tamano: number, negrita = false, color = CACAO) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal')
    doc.setFontSize(tamano)
    doc.setTextColor(...color)
  }
  /** Pasa de hoja si lo que sigue no cabe. */
  const asegurar = (alto: number) => {
    if (y + alto <= FONDO) return
    doc.addPage()
    y = MARGEN
  }
  const titulo = (texto: string, alto: number) => {
    asegurar(alto + 10)
    fuente(13, true)
    doc.text(texto, MARGEN, y + 5)
    doc.setDrawColor(...TRIGO)
    doc.setLineWidth(0.6)
    doc.line(MARGEN, y + 7.5, MARGEN + ANCHO, y + 7.5)
    y += 12
  }

  // Encabezado
  doc.setFillColor(...CACAO)
  doc.rect(0, 0, 210, 34, 'F')
  let x = MARGEN
  if (i.logo) {
    try {
      const { width, height } = doc.getImageProperties(i.logo)
      const ancho = Math.min(32, (22 * width) / height)
      doc.addImage(i.logo, x, 6, ancho, (ancho * height) / width)
      x += ancho + 6
    } catch {
      // Un logo que no se puede leer no impide el informe.
    }
  }
  fuente(18, true, [255, 252, 246])
  doc.text(i.negocio || 'Informe de ventas', x, 15)
  fuente(11, false, TRIGO)
  doc.text(`Informe de ventas. ${i.periodo}`, x, 22)
  doc.text(`Generado el ${i.generado}`, x, 27.5)
  y = 42

  // Cifras en cuatro columnas
  titulo('Resumen', 80)
  const celda = ANCHO / 4
  i.cifras.forEach((c, n) => {
    const cx = MARGEN + (n % 4) * celda
    const cy = y + Math.floor(n / 4) * 17
    doc.setFillColor(...CLARO)
    doc.roundedRect(cx + 0.5, cy, celda - 1, 15, 1.5, 1.5, 'F')
    fuente(7.5, false, CORTEZA)
    doc.text(c.nombre, cx + 3, cy + 5)
    fuente(13, true)
    doc.text(escribir(c.valor, c.formato), cx + 3, cy + 11.5)
  })
  y += Math.ceil(i.cifras.length / 4) * 17 + 4

  // Gráficos dibujados como vectores
  for (const g of i.graficos) {
    const tabla = i.tablas.find((t) => t.titulo === g.tabla)!
    const datos = tabla.filas
      .slice(0, g.filas)
      .map((f) => ({ nombre: String(f[0]), valor: Number(f[g.columna]) }))
    const mayor = Math.max(1, ...datos.map((d) => d.valor))
    if (g.horizontal) {
      titulo(g.titulo, datos.length * 7)
      for (const d of datos) {
        fuente(8.5)
        doc.text(doc.splitTextToSize(d.nombre, 58)[0] as string, MARGEN, y + 3.8)
        const largo = (d.valor / mayor) * 90
        doc.setFillColor(...CORTEZA)
        if (largo > 0) doc.rect(MARGEN + 62, y, largo, 5, 'F')
        fuente(8.5, true)
        doc.text(dinero(d.valor), MARGEN + 64 + largo, y + 3.8)
        y += 7
      }
    } else {
      const alto = 45
      titulo(g.titulo, alto + 12)
      const paso = ANCHO / datos.length
      const ancho = Math.min(paso * 0.7, 26)
      const cada = Math.ceil(datos.length / 12)
      datos.forEach((d, n) => {
        const h = (d.valor / mayor) * alto
        const cx = MARGEN + n * paso + (paso - ancho) / 2
        doc.setFillColor(...(d.valor === mayor ? CACAO : TRIGO))
        if (h > 0) doc.rect(cx, y + 6 + alto - h, ancho, h, 'F')
        if (datos.length <= 8 || d.valor === mayor) {
          fuente(7.5, true)
          doc.text(dinero(d.valor), cx + ancho / 2, y + 4 + alto - h, { align: 'center' })
        }
        if (n % cada === 0) {
          fuente(7, false, CORTEZA)
          doc.text(d.nombre, cx + ancho / 2, y + alto + 10, { align: 'center' })
        }
      })
      doc.setDrawColor(...CACAO)
      doc.setLineWidth(0.3)
      doc.line(MARGEN, y + alto + 6, MARGEN + ANCHO, y + alto + 6)
      y += alto + 14
    }
    y += 4
  }

  // Tablas de detalle
  for (const t of i.tablas) {
    titulo(t.titulo, 22)
    autoTable(doc, {
      startY: y,
      margin: { left: MARGEN, right: MARGEN, bottom: 18 },
      head: [t.columnas.map((c) => c.titulo)],
      body: t.filas.map((f) => f.map((v, n) => escribir(v, t.columnas[n]!.formato))),
      styles: { fontSize: 8, textColor: CACAO, cellPadding: 1.8 },
      headStyles: { fillColor: CACAO, textColor: [255, 252, 246] },
      alternateRowStyles: { fillColor: [251, 245, 234] },
      didParseCell: (d) => {
        if (t.columnas[d.column.index]?.formato !== 'texto') d.cell.styles.halign = 'right'
      },
    })
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  }

  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    fuente(8, false, CORTEZA)
    doc.text(`${i.negocio} · ${i.periodo}`, MARGEN, 290)
    doc.text(`Página ${p} de ${paginas}`, MARGEN + ANCHO, 290, { align: 'right' })
  }
  return doc.output('blob')
}
