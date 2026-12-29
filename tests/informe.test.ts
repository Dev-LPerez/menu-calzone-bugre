import { unzipSync, strFromU8 } from 'fflate'
import { expect, test } from 'vitest'
import { armarInforme } from '../src/dominio/informe'
import type { Comanda, Menu } from '../src/dominio/modelo'
import { generarReporte } from '../src/dominio/reportes'
import { crearExcel } from '../src/infraestructura/informeExcel'
import { crearPdf } from '../src/infraestructura/informePdf'

const comanda = (numero: number, dia: string, total: number): Comanda => ({
  id: String(numero),
  numero,
  estado: 'cerrada',
  total,
  lineas: [
    {
      id: 'l',
      productoId: 'p',
      nombre: 'Plato & <especial>',
      categoriaId: 'c',
      categoria: 'Primera',
      tamano: null,
      precio: total,
      adiciones: [],
      cantidad: 1,
      nota: '',
    },
  ],
  referencia: '',
  pedidoId: null,
  meseraId: 'm',
  mesera: 'Mesera',
  creada: new Date(`${dia}T12:00:00-05:00`),
  version: 1,
  fin: new Date(`${dia}T13:00:00-05:00`),
  finPorId: 'm',
  finPor: 'Mesera',
  medioPago: 'efectivo',
  tieneComprobante: false,
  razon: null,
})

const menu: Menu = { categorias: [], productos: [], adiciones: [] }
const cerradas = [comanda(1, '2026-12-28', 10_000), comanda(2, '2026-12-29', 30_000)]
const informe = armarInforme({
  negocio: 'Negocio',
  logo: null,
  periodo: '2026-12-28 a 2026-12-29',
  dias: [
    { id: '2026-12-28', nombre: 'lun 28' },
    { id: '2026-12-29', nombre: 'mar 29' },
  ],
  reporte: generarReporte(cerradas, [], menu),
  cerradas,
  anuladas: [],
  antes: 20_000,
  generado: new Date(),
})

test('el informe resume y compara', () => {
  const cifra = (n: string) => informe.cifras.find((c) => c.nombre === n)!.valor
  expect([cifra('Ventas'), cifra('Ticket mediano'), cifra('Cambio frente al anterior')]).toEqual([
    40_000, 20_000, 1,
  ])
  expect(informe.graficos.map((g) => g.tabla)).toContain('Por fecha')
})

test('el Excel trae sus hojas y gráficos', async () => {
  const zip = unzipSync(new Uint8Array(await crearExcel(informe).arrayBuffer()))
  expect(Object.keys(zip).filter((n) => n.startsWith('xl/charts/'))).toHaveLength(
    informe.graficos.length,
  )
  expect(strFromU8(zip['xl/worksheets/sheet2.xml']!)).toContain('Plato &amp; &lt;especial&gt;')
})

test('el PDF se genera', async () => {
  expect(await crearPdf(informe).slice(0, 5).text()).toBe('%PDF-')
})
