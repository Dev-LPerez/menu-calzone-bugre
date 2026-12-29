/** Saca el texto de cada celda de un .xlsx. No lee fórmulas sin calcular ni formatos. */
import { strFromU8, unzipSync } from 'fflate'
import type { Hojas } from '../dominio/importacion'
import { ErrorNegocio } from '../dominio/modelo'

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const texto = (xml: string) =>
  xml.replace(/&(#x?[0-9a-f]+|\w+);/gi, (todo, e: string) =>
    e[0] === '#'
      ? String.fromCodePoint(Number(e[1] === 'x' ? `0x${e.slice(2)}` : e.slice(1)))
      : (ENTIDADES[e] ?? todo),
  )

/** El contenido de cada etiqueta con ese nombre, y sus atributos. */
const etiquetas = (xml: string, nombre: string) =>
  [...xml.matchAll(new RegExp(`<${nombre}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</${nombre}>)`, 'g'))].map(
    (m) => ({ atributos: m[1] ?? '', dentro: m[2] ?? '' }),
  )

const atributo = (atributos: string, nombre: string) =>
  new RegExp(`\\s${nombre}="([^"]*)"`).exec(atributos)?.[1]

const unir = (xml: string) =>
  // La guía de pronunciación no hace parte del texto.
  etiquetas(xml.replace(/<rPh[\s\S]*?<\/rPh>/g, ''), 't')
    .map((t) => texto(t.dentro))
    .join('')

/** "C7" es la columna 2. */
const columna = (ref: string) =>
  [...ref.replace(/\d/g, '')].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1

export function leerExcel(bytes: Uint8Array): Hojas {
  try {
    const zip = unzipSync(bytes)
    // Algunos programas anteponen un prefijo a las etiquetas.
    const parte = (ruta: string) =>
      zip[ruta] ? strFromU8(zip[ruta]).replace(/<(\/?)\w+:(?=\w)/g, '<$1') : ''
    const comunes = etiquetas(parte('xl/sharedStrings.xml'), 'si').map((s) => unir(s.dentro))
    const destinos = new Map(
      etiquetas(parte('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [
        atributo(r.atributos, 'Id'),
        atributo(r.atributos, 'Target'),
      ]),
    )
    const hojas: Hojas = {}
    for (const { atributos } of etiquetas(parte('xl/workbook.xml'), 'sheet')) {
      const destino = destinos.get(atributo(atributos, 'r:id'))!
      const xml = parte(destino.startsWith('/') ? destino.slice(1) : `xl/${destino}`)
      const filas: string[][] = []
      for (const fila of etiquetas(xml, 'row')) {
        const n = Number(atributo(fila.atributos, 'r') ?? filas.length + 1)
        // Una fila perdida muy abajo no debe llenar la memoria.
        if (n > 5000) break
        while (filas.length < n) filas.push([])
        etiquetas(fila.dentro, 'c').forEach((c, i) => {
          const ref = atributo(c.atributos, 'r')
          const tipo = atributo(c.atributos, 't')
          const v = texto(etiquetas(c.dentro, 'v')[0]?.dentro ?? '')
          filas[n - 1]![ref ? columna(ref) : i] =
            tipo === 's'
              ? (comunes[Number(v)] ?? '')
              : tipo === 'inlineStr'
                ? unir(c.dentro)
                : // Excel guarda 0,1 como 0.10000000000000001.
                  (!tipo || tipo === 'n') && v
                  ? String(Number(Number(v).toPrecision(12)))
                  : v
        })
      }
      hojas[texto(atributo(atributos, 'name')!)] = Array.from(filas, (f) =>
        Array.from(f, (v) => v ?? ''),
      )
    }
    return hojas
  } catch {
    throw new ErrorNegocio('No se pudo leer el archivo. Debe ser un Excel (.xlsx).')
  }
}
