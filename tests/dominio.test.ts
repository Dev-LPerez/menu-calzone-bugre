import { billetes, partes } from '../src/dominio/cobro'
import { aplicarPedido, diferencias, loQueFalta } from '../src/dominio/pedido'
import { rebajar } from '../src/dominio/menu'
import { fechasDe, rangoAnterior } from '../src/dominio/tiempo'
import {
  agregarEleccion,
  codificarLista,
  descifrarLista,
  descontar,
  esPedido,
} from '../src/dominio/lista'
import { describe, expect, test } from 'vitest'
import { agregarLinea, armarLinea, noDisponibles, totalComanda } from '../src/dominio/comanda'
import { claveAdicion, claveProducto, claveTamano } from '../src/dominio/costos'
import { adicionesDe, precioElegido } from '../src/dominio/menu'
import type { Comanda, Linea, Menu, Producto } from '../src/dominio/modelo'
import { generarReporte, margen } from '../src/dominio/reportes'
import { diaSemana, fechaIso, horaDelDia, rangoDe, rangoEntre } from '../src/dominio/tiempo'

const producto = (cambios: Partial<Producto> = {}): Producto => ({
  id: 'p1',
  nombre: 'Uno',
  descripcion: '',
  categoriaId: 'c1',
  precio: 10_000,
  tamanos: [],
  adiciones: [{ id: 'propia', nombre: 'Propia', precio: 1_000 }],
  agotado: false,
  fotoVersion: 0,
  ...cambios,
})
const conTamanos = producto({
  id: 'p2',
  nombre: 'Dos',
  adiciones: [],
  tamanos: [
    { id: 'ch', nombre: 'Pequeño', precio: 8_000 },
    { id: 'gr', nombre: 'Grande', precio: 15_000 },
  ],
})
const menu: Menu = {
  categorias: [
    { id: 'c1', nombre: 'Primera', orden: 0 },
    { id: 'c2', nombre: 'Segunda', orden: 1 },
  ],
  productos: [producto(), conTamanos],
  adiciones: [
    { id: 'cat', nombre: 'Por categoría', precio: 2_000, categorias: ['c1'], productos: [] },
    { id: 'suelta', nombre: 'Solo dos', precio: 3_000, categorias: [], productos: ['p2'] },
    { id: 'otra', nombre: 'Otra', precio: 4_000, categorias: ['c2'], productos: [] },
  ],
}
const seleccion = { tamanoId: null, adiciones: [], cantidad: 1, nota: '' }

describe('menú', () => {
  test('junta las adiciones propias y las generales que aplican', () => {
    expect(adicionesDe(menu.productos[0]!, menu).map((a) => a.id)).toEqual(['propia', 'cat'])
    expect(adicionesDe(menu.productos[1]!, menu).map((a) => a.id)).toEqual(['cat', 'suelta'])
  })
})

describe('precio que ve el cliente', () => {
  test('suma el tamaño y solo las adiciones elegidas', () => {
    const adiciones = adicionesDe(conTamanos, menu)
    expect(precioElegido(conTamanos, 'gr', adiciones, ['suelta'])).toBe(18_000)
    expect(precioElegido(conTamanos, null, adiciones, [])).toBe(8_000)
  })
})

describe('pedido del cliente', () => {
  const eleccion = {
    id: 'a',
    productoId: conTamanos.id,
    tamanoId: 'gr',
    adiciones: ['suelta'],
    cantidad: 2,
    nota: 'sin cebolla. bien ~ asado',
  }
  test('lo que se codifica se recupera igual', () => {
    const { elecciones, perdidas } = descifrarLista(codificarLista([eleccion]), menu, () => 'a')
    expect(perdidas).toBe(0)
    expect(elecciones).toEqual([eleccion])
  })
  test('descarta lo que no está en el menú y lo cuenta', () => {
    const { items } = JSON.parse(codificarLista([{ ...eleccion, adiciones: ['fantasma'] }]))
    const texto = JSON.stringify({ items: [['noexis', '', [], 1, ''], ...items, 'basura'] })
    const { elecciones, perdidas } = descifrarLista(texto, menu, () => 'a')
    expect(elecciones).toHaveLength(1)
    expect(elecciones[0]!.adiciones).toEqual([])
    expect(perdidas).toBe(3)
  })
  test('el QR lleva solo datos y un QR ajeno no se acepta', () => {
    const texto = codificarLista([eleccion], 'abcdefghij0123456789')
    expect(texto).not.toContain('operacion')
    expect(esPedido(texto)).toBe(true)
    expect(esPedido('https://menu.example/')).toBe(false)
    expect(esPedido('null')).toBe(false)
    expect(descifrarLista(texto, menu, () => 'a').pedidoId).toBe('abcdefghij0123456789')
  })
  test('lo repetido suma cantidad', () => {
    const lista = agregarEleccion([eleccion], { ...eleccion, id: 'b', cantidad: 1 })
    expect(lista).toHaveLength(1)
    expect(lista[0]!.cantidad).toBe(3)
  })
})

describe('pedido', () => {
  test('suma tamaño, adiciones y cantidad', () => {
    const l = armarLinea('l1', conTamanos, menu, {
      tamanoId: 'gr',
      adiciones: ['cat', 'suelta'],
      cantidad: 2,
      nota: ' sin sal ',
    })
    expect(totalComanda([l])).toBe(40_000)
    expect(l.nota).toBe('sin sal')
  })

  test('exige el tamaño', () => {
    expect(() => armarLinea('l1', conTamanos, menu, seleccion)).toThrow('tamaño')
  })

  test('al editar una línea conserva los precios de cuando se pidió', () => {
    const vieja = armarLinea('l1', producto(), menu, { ...seleccion, adiciones: ['cat'] })
    const caro: Menu = {
      ...menu,
      productos: [producto({ precio: 99_000 })],
      adiciones: menu.adiciones.map((a) => ({ ...a, precio: 50_000 })),
    }
    const editada = armarLinea(
      'l1',
      caro.productos[0]!,
      caro,
      { ...seleccion, adiciones: ['cat'], cantidad: 3 },
      vieja,
    )
    expect(totalComanda([editada])).toBe(36_000)
  })

  test('une líneas iguales y separa las que tienen otra nota', () => {
    const a = armarLinea('a', producto(), menu, seleccion)
    const b = armarLinea('b', producto(), menu, { ...seleccion, cantidad: 2 })
    const c = armarLinea('c', producto(), menu, { ...seleccion, nota: 'sin cebolla' })
    const lineas = [a, b, c].reduce<Linea[]>(agregarLinea, [])
    expect(lineas.map((l) => l.cantidad)).toEqual([3, 1])
  })

  test('avisa lo agotado solo si se pide de más', () => {
    const l = armarLinea('l1', producto(), menu, seleccion)
    const sin: Menu = { ...menu, productos: [producto({ agotado: true })] }
    expect(noDisponibles([l], [], sin)).toEqual(['Uno'])
    expect(noDisponibles([l], [l], sin)).toEqual([])
    expect(noDisponibles([{ ...l, cantidad: 2 }], [l], sin)).toEqual(['Uno'])
  })
})

describe('tiempo en Bogotá', () => {
  // Lunes 28 a las 11:30 p. m. en Bogotá, que en UTC ya es martes 29.
  const noche = new Date('2026-12-29T04:30:00Z')
  test('usa el día local', () => {
    expect(fechaIso(noche)).toBe('2026-12-28')
    expect(horaDelDia(noche)).toBe(23)
    expect(diaSemana(noche)).toBe(0)
  })
  test('arma los rangos', () => {
    const manana = new Date('2026-12-29T05:00:00Z')
    const hoy = new Date('2026-12-28T05:00:00Z')
    expect(rangoDe('dia', noche)).toEqual({ desde: hoy, hasta: manana })
    expect(rangoDe('semana', noche)).toEqual({ desde: hoy, hasta: manana })
    expect(rangoDe('mes', noche).desde).toEqual(new Date('2026-12-01T05:00:00Z'))
    expect(rangoEntre('2026-12-28', '2026-12-27').desde).toEqual(new Date('2026-12-27T05:00:00Z'))
  })
})

describe('reporte', () => {
  const creada = new Date('2026-12-28T20:00:00Z')
  const comanda = (id: string, lineas: Linea[], cambios: Partial<Comanda> = {}): Comanda => ({
    id,
    numero: 1,
    estado: 'cerrada',
    lineas,
    total: totalComanda(lineas),
    meseraId: 'm1',
    mesera: 'Mesera',
    creada,
    version: 1,
    referencia: '',
    pedidoId: null,
    fin: new Date('2026-12-28T21:00:00Z'),
    finPorId: 'm1',
    finPor: 'Mesera',
    medioPago: 'efectivo',
    tieneComprobante: false,
    razon: null,
    ...cambios,
  })
  const simple = armarLinea('l1', producto(), menu, { ...seleccion, adiciones: ['cat'], cantidad: 2 })
  const grande = armarLinea('l2', conTamanos, menu, { ...seleccion, tamanoId: 'gr' })
  const antes = new Date('2026-12-01T00:00:00Z')
  const despues = new Date('2026-12-28T20:30:00Z')

  test('usa el costo vigente al crear la comanda', () => {
    const r = generarReporte(
      [comanda('a', [simple, grande])],
      [
        { clave: claveProducto('p1'), valor: 9_999, desde: despues },
        { clave: claveProducto('p1'), valor: 4_000, desde: antes },
        { clave: claveAdicion('cat'), valor: 500, desde: antes },
        { clave: claveTamano('p2', 'gr'), valor: 5_000, desde: antes },
      ],
      menu,
    )
    expect(r.ventas).toBe(39_000)
    // (12.000 - 4.500) x 2 + (15.000 - 5.000)
    expect(r.ganancia).toBe(25_000)
    expect(margen(r)).toBeCloseTo(25 / 39)
    expect(r.sinCosto).toEqual([])
  })

  test('deja fuera de la ganancia lo que no tenía costo y lo avisa', () => {
    const r = generarReporte(
      [comanda('a', [simple, grande])],
      [{ clave: claveTamano('p2', 'gr'), valor: 5_000, desde: antes }],
      menu,
    )
    expect(r.ganancia).toBe(10_000)
    expect(r.ventasConCosto).toBe(15_000)
    expect(r.sinCosto).toEqual(['Uno', 'Adición Por categoría'])
  })

  test('un costo registrado después de la venta la cubre', () => {
    const r = generarReporte(
      [comanda('a', [grande])],
      [{ clave: claveTamano('p2', 'gr'), valor: 5_000, desde: despues }],
      menu,
    )
    expect(r.sinCosto).toEqual([])
    expect(r.ganancia).toBe(10_000)
  })

  test('cada tamaño cuenta como un producto distinto', () => {
    const r = generarReporte([comanda('a', [grande])], [], menu)
    expect(r.productos.map((p) => [p.nombre, p.cantidad])).toEqual([
      ['Dos (Grande)', 1],
      ['Uno', 0],
      ['Dos (Pequeño)', 0],
    ])
  })

  test('ignora anuladas y abiertas, y agrupa el resto', () => {
    const r = generarReporte(
      [
        comanda('a', [simple]),
        comanda('b', [grande], { medioPago: 'transferencia', meseraId: 'm2', mesera: 'Otra' }),
        comanda('c', [grande], { estado: 'anulada' }),
        comanda('d', [grande], { estado: 'abierta', fin: null }),
      ],
      [],
      menu,
    )
    expect([r.comandas, r.ventas, r.ticket]).toEqual([2, 39_000, 19_500])
    expect(r.porMedio.map((g) => [g.id, g.ventas])).toEqual([
      ['efectivo', 24_000],
      ['transferencia', 15_000],
    ])
    expect(r.porMesera).toHaveLength(2)
    expect(r.porHora[16]!.cantidad).toBe(2)
    expect(r.porDia[0]!.ventas).toBe(39_000)
    expect(r.productos.map((p) => [p.id, p.cantidad])).toEqual([
      ['p1', 2],
      ['p2:gr', 1],
      ['p2:ch', 0],
    ])
    expect(r.adiciones.find((a) => a.id === 'otra')!.cantidad).toBe(0)
  })

  test('sin comandas da cero', () => {
    const r = generarReporte([], [], menu)
    expect([r.ventas, r.ticket, margen(r)]).toEqual([0, 0, null])
  })
})

describe('descuento', () => {
  test('rebaja y redondea a cien', () => {
    expect(rebajar(16_000, { descuento: 10 })).toBe(14_400)
    expect(rebajar(16_500, { descuento: 15 })).toBe(14_000)
    expect(rebajar(16_000, {})).toBe(16_000)
  })
})

describe('pedido repetido', () => {
  const l = (productoId: string, cantidad: number, precio = 1000) => ({
    id: productoId + cantidad,
    productoId,
    nombre: productoId,
    categoriaId: 'c',
    categoria: 'C',
    tamano: null,
    precio,
    adiciones: [],
    cantidad,
    nota: '',
  })
  test('muestra lo que cambia', () => {
    const cambios = diferencias([l('a', 1), l('b', 2)], [l('a', 3), l('c', 1)])
    expect(cambios.map((c) => [c.linea.productoId, c.antes, c.despues])).toEqual([
      ['a', 1, 3],
      ['b', 2, 0],
      ['c', 0, 1],
    ])
  })
  test('al aplicar conserva el precio que ya tenía', () => {
    expect(aplicarPedido([l('a', 1, 900)], [l('a', 2)])).toEqual([{ ...l('a', 1, 900), cantidad: 2 }])
  })
  test('lo cobrado no se vuelve a cobrar', () => {
    expect(loQueFalta([l('a', 2)], [l('a', 3), l('b', 1)]).map((x) => x.cantidad)).toEqual([1, 1])
    expect(loQueFalta([l('a', 2)], [l('a', 2)])).toEqual([])
  })
})

describe('período anterior', () => {
  const ahora = new Date('2026-12-29T15:00:00-05:00')
  test('ayer hasta la misma hora', () => {
    expect(rangoAnterior('dia', ahora)).toEqual({
      desde: new Date('2026-12-28T00:00:00-05:00'),
      hasta: new Date('2026-12-28T15:00:00-05:00'),
    })
  })
  test('un mes más corto no se sale de sí mismo', () => {
    const fin = new Date('2027-03-31T12:00:00-05:00')
    expect(rangoAnterior('mes', fin).hasta).toEqual(new Date('2027-03-01T00:00:00-05:00'))
  })
  test('lista las fechas del rango', () => {
    expect(fechasDe(rangoDe('semana', ahora))).toEqual(['2026-12-28', '2026-12-29'])
  })
})

test('las ventas por fecha suman lo mismo que el total', () => {
  const cerrada = (id: string, fin: string): Comanda => ({
    id,
    numero: 1,
    estado: 'cerrada',
    lineas: [],
    total: 5_000,
    referencia: '',
    pedidoId: null,
    meseraId: 'm',
    mesera: 'M',
    creada: new Date(fin),
    version: 1,
    fin: new Date(fin),
    finPorId: 'm',
    finPor: 'M',
    medioPago: 'efectivo',
    tieneComprobante: false,
    razon: null,
  })
  const r = generarReporte(
    [cerrada('a', '2026-12-28T20:00:00-05:00'), cerrada('b', '2026-12-29T09:00:00-05:00')],
    [],
    menu,
  )
  expect(r.porFecha.map((g) => g.id)).toEqual(['2026-12-28', '2026-12-29'])
  expect(r.porFecha.reduce((s, g) => s + g.ventas, 0)).toBe(r.ventas)
})

test('al cobrar solo sale de la lista lo que estaba registrado', () => {
  const e = (id: string, productoId: string, cantidad: number) => ({
    id,
    productoId,
    tamanoId: null,
    adiciones: [],
    cantidad,
    nota: '',
  })
  const resto = descontar([e('a', 'jugo', 3), e('b', 'plato', 1)], [e('x', 'jugo', 1), e('y', 'plato', 1)])
  expect(resto).toEqual([e('a', 'jugo', 2)])
})

test('billetes rápidos y reparto del pago combinado', () => {
  expect(billetes(37_000)).toEqual([40_000, 50_000, 100_000])
  expect(billetes(12_500)).toEqual([15_000, 20_000, 50_000, 100_000])
  expect(partes({ medioPago: 'mixto', total: 37_000, efectivo: 20_000 })).toEqual({
    efectivo: 20_000,
    transferencia: 17_000,
  })
})
