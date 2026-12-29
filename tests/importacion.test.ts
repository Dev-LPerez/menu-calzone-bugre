import { expect, test } from 'vitest'
import { planImportacion, PLANTILLA, type Hojas } from '../src/dominio/importacion'
import type { Menu } from '../src/dominio/modelo'
import { leerExcel } from '../src/infraestructura/lectorExcel'
import { crearPlantilla } from '../src/infraestructura/plantillaExcel'

const vacio: Menu = { categorias: [], productos: [], adiciones: [] }
const hojas = (productos: string[][] = [], adiciones: string[][] = []): Hojas => ({
  Negocio: [PLANTILLA.Negocio, ['Negocio']],
  Categorias: [PLANTILLA.Categorias, ['Primera']],
  Productos: [PLANTILLA.Productos, ...productos],
  Adiciones: [PLANTILLA.Adiciones, ...adiciones],
})
let n = 0
const id = () => `id${++n}`
const plan = (h: Hojas, menu = vacio) => planImportacion(h, menu, '', new Map(), id)

test('la plantilla se lee y no trae datos', async () => {
  const leidas = leerExcel(new Uint8Array(await crearPlantilla().arrayBuffer()))
  expect(leidas.Productos).toEqual([PLANTILLA.Productos])
  expect(plan(leidas).errores).toEqual([])
  expect(plan(leidas).productos).toEqual([])
})

test('arma tamaños, costos y adiciones, y repetir no duplica', () => {
  const h = hojas(
    [
      ['Primera', 'Uno', 'Chico', '10.000', '4000', 'Rico', '10', 'Si'],
      ['primera', 'uno ', 'Grande', '$18.000', '', '', '', ''],
      ['Segunda', 'Dos', '', '5000'],
    ],
    [['Extra', '2000', '500', 'Primera', 'Dos']],
  )
  const a = plan(h)
  expect(a.errores).toEqual([])
  expect(a.categorias.map((c) => c.nombre)).toEqual(['Primera', 'Segunda'])
  expect(a.productos.map((p) => [p.nombre, p.precio, p.tamanos.length])).toEqual([
    ['Uno', 10000, 2],
    ['Dos', 5000, 0],
  ])
  expect(a.costos.map((c) => c.valor)).toEqual([4000, 500])
  const b = plan(h, { categorias: a.categorias, productos: a.productos, adiciones: a.adiciones })
  expect(b.categorias).toEqual([])
  expect(b.productos.map((p) => p.id)).toEqual(a.productos.map((p) => p.id))
  expect(b.productos[0]!.tamanos).toEqual(a.productos[0]!.tamanos)
  expect(b.resumen.map((r) => r.nuevos)).toEqual([0, 0, 0])
})

test('señala la fila de cada error', () => {
  const e = plan(
    hojas(
      [
        ['Primera', 'Uno', '', '12,5'],
        ['Primera', 'Dos', '', ''],
      ],
      [['Extra', '100', '', 'No está', '']],
    ),
  ).errores
  expect(e).toHaveLength(3)
  expect(e[0]).toContain('Productos, fila 2')
  expect(e[2]).toContain('Adiciones, fila 2')
})
