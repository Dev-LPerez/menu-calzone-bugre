/** Escribe un libro de Excel con gráficos propios de Excel, que se pueden editar. */
import { strToU8, zipSync } from 'fflate'
import type { Celda, Formato, Grafico, Informe, Tabla } from '../dominio/informe'

const xml = (t: string) =>
  t
    // Excel no abre un libro con caracteres de control.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const CABEZA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAQUETE = 'http://schemas.openxmlformats.org/package/2006/relationships'
const TIPO = 'application/vnd.openxmlformats-officedocument'

// Índices en styles.xml.
const ENCABEZADO = 1
const TITULO = 5
const ESTILO: Record<Formato, number> = { texto: 0, dinero: 2, entero: 3, porcentaje: 4 }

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

const letra = (n: number) => String.fromCharCode(65 + n)

const celda = (col: number, fila: number, v: Celda, estilo: number) => {
  const r = `${letra(col)}${fila}`
  if (v === null) return ''
  return typeof v === 'number'
    ? `<c r="${r}" s="${estilo}"><v>${v}</v></c>`
    : `<c r="${r}" s="${estilo}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`
}

const hoja = (filas: string[], anchos: number[], extra = '', fija = false) =>
  `${CABEZA}<worksheet xmlns="${MAIN}" xmlns:r="${REL}">` +
  (fija
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '') +
  `<cols>${anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols>` +
  `<sheetData>${filas.map((f, i) => `<row r="${i + 1}">${f}</row>`).join('')}</sheetData>${extra}</worksheet>`

const hojaDeTabla = (t: Tabla) => {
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

const cache = (etiqueta: 'strCache' | 'numCache', valores: (string | number)[]) =>
  `<c:${etiqueta}><c:ptCount val="${valores.length}"/>` +
  valores.map((v, i) => `<c:pt idx="${i}"><c:v>${xml(String(v))}</c:v></c:pt>`).join('') +
  `</c:${etiqueta}>`

function grafico(g: Grafico, t: Tabla) {
  const filas = t.filas.slice(0, g.filas)
  const rango = (col: number) => `'${t.titulo}'!$${letra(col)}$2:$${letra(col)}$${filas.length + 1}`
  const texto = (s: string) =>
    `<c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr><a:r><a:rPr lang="es-CO" sz="1300" b="1"/><a:t>${xml(s)}</a:t></a:r></a:p></c:rich></c:tx>`
  return `${CABEZA}<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">
<c:roundedCorners val="0"/><c:chart><c:title>${texto(g.titulo)}<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>
<c:barChart><c:barDir val="${g.horizontal ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>
<c:ser><c:idx val="0"/><c:order val="0"/><c:spPr><a:solidFill><a:srgbClr val="75471F"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>
<c:cat><c:strRef><c:f>${xml(rango(0))}</c:f>${cache('strCache', filas.map((f) => String(f[0])))}</c:strRef></c:cat>
<c:val><c:numRef><c:f>${xml(rango(g.columna))}</c:f>${cache('numCache', filas.map((f) => Number(f[g.columna])))}</c:numRef></c:val></c:ser>
<c:gapWidth val="50"/><c:axId val="1"/><c:axId val="2"/></c:barChart>
<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="${g.horizontal ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${g.horizontal ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="2"/><c:crosses val="autoZero"/></c:catAx>
<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${g.horizontal ? 't' : 'l'}"/><c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="E8DBC6"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="&quot;$&quot;#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="1"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>
</c:plotArea><c:plotVisOnly val="1"/></c:chart></c:chartSpace>`
}

const ALTO_GRAFICO = 18

const ancla = (i: number, desde: number) => `<xdr:twoCellAnchor>
<xdr:from><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${desde}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
<xdr:to><xdr:col>13</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${desde + ALTO_GRAFICO}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Grafico ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">
<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`

const relaciones = (lista: [tipo: string, destino: string][]) =>
  `${CABEZA}<Relationships xmlns="${PAQUETE}">` +
  lista
    .map(([tipo, destino], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${tipo}" Target="${destino}"/>`)
    .join('') +
  '</Relationships>'

export function crearExcel(i: Informe): Blob {
  const resumen = hoja(
    [
      celda(0, 1, i.negocio || 'Informe de ventas', TITULO),
      celda(0, 2, `Informe de ventas. ${i.periodo}`, 0),
      celda(0, 3, `Generado el ${i.generado}`, 0),
      '',
      celda(0, 5, 'Indicador', ENCABEZADO) + celda(1, 5, 'Valor', ENCABEZADO),
      ...i.cifras.map((c, n) => celda(0, n + 6, c.nombre, 0) + celda(1, n + 6, c.valor, ESTILO[c.formato])),
    ],
    [34, 18, 3],
    i.graficos.length ? '<drawing r:id="rId1"/>' : '',
  )
  const hojas = [{ nombre: 'Resumen', contenido: resumen }].concat(
    i.tablas.map((t) => ({ nombre: t.titulo, contenido: hojaDeTabla(t) })),
  )

  const archivos: Record<string, string> = {
    '[Content_Types].xml': `${CABEZA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="${TIPO}.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="${TIPO}.spreadsheetml.styles+xml"/>
${hojas.map((_, n) => `<Override PartName="/xl/worksheets/sheet${n + 1}.xml" ContentType="${TIPO}.spreadsheetml.worksheet+xml"/>`).join('')}
${i.graficos.length ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="${TIPO}.drawing+xml"/>` : ''}
${i.graficos.map((_, n) => `<Override PartName="/xl/charts/chart${n + 1}.xml" ContentType="${TIPO}.drawingml.chart+xml"/>`).join('')}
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
  }
  hojas.forEach((h, n) => (archivos[`xl/worksheets/sheet${n + 1}.xml`] = h.contenido))
  if (i.graficos.length) {
    archivos['xl/worksheets/_rels/sheet1.xml.rels'] = relaciones([['drawing', '../drawings/drawing1.xml']])
    archivos['xl/drawings/drawing1.xml'] =
      `${CABEZA}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">` +
      i.graficos.map((_, n) => ancla(n, n * (ALTO_GRAFICO + 1))).join('') +
      '</xdr:wsDr>'
    archivos['xl/drawings/_rels/drawing1.xml.rels'] = relaciones(
      i.graficos.map((_, n): [string, string] => ['chart', `../charts/chart${n + 1}.xml`]),
    )
    i.graficos.forEach((g, n) => {
      archivos[`xl/charts/chart${n + 1}.xml`] = grafico(g, i.tablas.find((t) => t.titulo === g.tabla)!)
    })
  }
  const zip = zipSync(Object.fromEntries(Object.entries(archivos).map(([k, v]) => [k, strToU8(v)])))
  return new Blob([zip as BlobPart], { type: `${TIPO}.spreadsheetml.sheet` })
}
