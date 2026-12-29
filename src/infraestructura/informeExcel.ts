/** Escribe un libro de Excel con gráficos propios de Excel, que se pueden editar. */
import type { Grafico, Informe, Tabla } from '../dominio/informe'
import {
  CABEZA,
  celda,
  ENCABEZADO,
  ESTILO,
  hoja,
  hojaDeTabla,
  letra,
  libro,
  REL,
  relaciones,
  TIPO,
  TITULO,
  xml,
} from './libroExcel'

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

  const extra: Record<string, string> = {}
  if (i.graficos.length) {
    extra['xl/worksheets/_rels/sheet1.xml.rels'] = relaciones([['drawing', '../drawings/drawing1.xml']])
    extra['xl/drawings/drawing1.xml'] =
      `${CABEZA}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">` +
      i.graficos.map((_, n) => ancla(n, n * (ALTO_GRAFICO + 1))).join('') +
      '</xdr:wsDr>'
    extra['xl/drawings/_rels/drawing1.xml.rels'] = relaciones(
      i.graficos.map((_, n): [string, string] => ['chart', `../charts/chart${n + 1}.xml`]),
    )
    i.graficos.forEach((g, n) => {
      extra[`xl/charts/chart${n + 1}.xml`] = grafico(g, i.tablas.find((t) => t.titulo === g.tabla)!)
    })
  }
  const tipos =
    (i.graficos.length ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="${TIPO}.drawing+xml"/>` : '') +
    i.graficos.map((_, n) => `<Override PartName="/xl/charts/chart${n + 1}.xml" ContentType="${TIPO}.drawingml.chart+xml"/>`).join('')
  return libro(hojas, extra, tipos)
}
