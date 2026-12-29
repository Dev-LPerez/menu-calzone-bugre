/** Lo mínimo para escribir libros de Excel. */
import { strToU8, zipSync } from 'fflate'
import type { Celda, Formato, Tabla } from '../dominio/informe'

export const xml = (t: string) =>
  t
    // Excel no abre un libro con caracteres de control.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const CABEZA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
export const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
export const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAQUETE = 'http://schemas.openxmlformats.org/package/2006/relationships'
export const TIPO = 'application/vnd.openxmlformats-officedocument'

// Índices en styles.xml.
export const ENCABEZADO = 1
export const TITULO = 5
export const ESTILO: Record<Formato, number> = { texto: 0, dinero: 2, entero: 3, porcentaje: 4 }

const ESTILOS = `${CABEZA}<styleSheet xmlns="${MAIN}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFCF6"/><name val="Calibri"/></font>
<font><b/><sz val="16"/><color rgb="FF3A1D0B"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF3A1D0B"/></patternFill></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="6"><xf/>
<xf fontId="1" fillId="2" applyFont="1" applyFill="1"/>
<xf numFmtId="164" applyNumberFormat="1"/>
<xf numFmtId="3" applyNumberFormat="1"/>
<xf numFmtId="9" applyNumberFormat="1"/>
<xf fontId="2" applyFont="1"/></cellXfs>
</styleSheet>`

export const letra = (n: number) => String.fromCharCode(65 + n)

export const celda = (col: number, fila: number, v: Celda, estilo: number) => {
  const r = `${letra(col)}${fila}`
  if (v === null) return ''
  return typeof v === 'number'
    ? `<c r="${r}" s="${estilo}"><v>${v}</v></c>`
    : `<c r="${r}" s="${estilo}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`
}

export const hoja = (filas: string[], anchos: number[], extra = '', fija = false) =>
  `${CABEZA}<worksheet xmlns="${MAIN}" xmlns:r="${REL}">` +
  (fija
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '') +
  `<cols>${anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols>` +
  `<sheetData>${filas.map((f, i) => `<row r="${i + 1}">${f}</row>`).join('')}</sheetData>${extra}</worksheet>`

export const hojaDeTabla = (t: Tabla) => {
  const anchos = t.columnas.map((c, i) =>
    Math.min(48, Math.max(c.titulo.length + 4, ...t.filas.map((f) => String(f[i] ?? '').length + 4))),
  )
  return hoja(
    [
      t.columnas.map((c, i) => celda(i, 1, c.titulo, ENCABEZADO)).join(''),
      ...t.filas.map((f, n) =>
        f.map((v, i) => celda(i, n + 2, v, ESTILO[t.columnas[i]!.formato])).join(''),
      ),
    ],
    anchos,
    `<autoFilter ref="A1:${letra(t.columnas.length - 1)}${t.filas.length + 1}"/>`,
    true,
  )
}

export const relaciones = (lista: [tipo: string, destino: string][]) =>
  `${CABEZA}<Relationships xmlns="${PAQUETE}">` +
  lista
    .map(([tipo, destino], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${tipo}" Target="${destino}"/>`)
    .join('') +
  '</Relationships>'

/** Arma el archivo .xlsx. `extra` son otras partes y `tipos` sus declaraciones. */
export function libro(
  hojas: { nombre: string; contenido: string }[],
  extra: Record<string, string> = {},
  tipos = '',
): Blob {
  const archivos: Record<string, string> = {
    '[Content_Types].xml': `${CABEZA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="${TIPO}.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="${TIPO}.spreadsheetml.styles+xml"/>
${hojas.map((_, n) => `<Override PartName="/xl/worksheets/sheet${n + 1}.xml" ContentType="${TIPO}.spreadsheetml.worksheet+xml"/>`).join('')}
${tipos}
</Types>`,
    '_rels/.rels': relaciones([['officeDocument', 'xl/workbook.xml']]),
    'xl/workbook.xml': `${CABEZA}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${hojas
      .map((h, n) => `<sheet name="${xml(h.nombre)}" sheetId="${n + 1}" r:id="rId${n + 1}"/>`)
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relaciones([
      ...hojas.map((_, n): [string, string] => ['worksheet', `worksheets/sheet${n + 1}.xml`]),
      ['styles', 'styles.xml'],
    ]),
    'xl/styles.xml': ESTILOS,
    ...extra,
  }
  hojas.forEach((h, n) => (archivos[`xl/worksheets/sheet${n + 1}.xml`] = h.contenido))
  const zip = zipSync(Object.fromEntries(Object.entries(archivos).map(([k, v]) => [k, strToU8(v)])))
  return new Blob([zip as BlobPart], { type: `${TIPO}.spreadsheetml.sheet` })
}
