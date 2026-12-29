import { assertFails } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, serverTimestamp, updateDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import type { RepoComandas } from '../src/aplicacion/puertos'
import { cambioDe } from '../src/dominio/correccion'
import type { Linea } from '../src/dominio/modelo'
import { crearEntorno, dbDe, GENTE, preparar, type Entorno, type Nombre } from './entorno'

// Prueba el repositorio real contra el emulador, con las reglas activas.
let e: Entorno
const bases = {} as Record<Nombre, Firestore>
const repos = {} as Record<Nombre, RepoComandas>

beforeAll(async () => {
  e = await crearEntorno('demo-comandas')
  for (const nombre of Object.keys(GENTE) as Nombre[]) {
    const db = (bases[nombre] = dbDe(e, nombre))
    vi.resetModules()
    vi.doMock('../src/infraestructura/firebase', () => ({ db }))
    repos[nombre] = (await import('../src/infraestructura/repoComandas')).repoComandas
  }
})
beforeEach(() => preparar(e))
afterAll(() => e?.cleanup())

const linea = (cantidad = 1): Linea => ({
  id: 'l1',
  productoId: 'p1',
  nombre: 'Uno',
  categoriaId: 'c1',
  categoria: 'Primera',
  tamano: null,
  precio: 10_000,
  adiciones: [{ id: 'a1', nombre: 'Extra', precio: 1_000 }],
  cantidad,
  nota: '',
})
const { ana, bea, jefe, sinpermisos } = GENTE
const crear = (id = 'x') => repos.ana.crear(id, [linea()], 11_000, ana)
const RANGO = [new Date(Date.now() - 86_400_000), new Date(Date.now() + 86_400_000)] as const

test('un reintento no crea otra comanda ni gasta otro número', async () => {
  expect(await crear()).toBe(1)
  expect(await crear()).toBe(1)
  expect(await crear('y')).toBe(2)
})

test('un reintento con el pedido cambiado guarda el cambio', async () => {
  await crear()
  expect(await repos.ana.crear('x', [linea(2)], 22_000, ana)).toBe(1)
  expect((await repos.ana.obtener('x'))!.total).toBe(22_000)
})

test('los números no se repiten con varias meseras a la vez', async () => {
  const numeros = await Promise.all([
    crear('a'),
    repos.bea.crear('b', [linea()], 11_000, bea),
    crear('c'),
    repos.bea.crear('d', [linea()], 11_000, bea),
  ])
  expect(numeros.sort()).toEqual([1, 2, 3, 4])
})

test('no deja pisar los cambios de otra persona', async () => {
  await crear()
  await repos.ana.editar('x', 1, [linea(2)], 22_000)
  // Un reintento del mismo cambio sí pasa.
  await repos.ana.editar('x', 1, [linea(2)], 22_000)
  await expect(repos.bea.editar('x', 1, [linea(3)], 33_000)).rejects.toThrow('Otra persona')
  await expect(repos.bea.cerrar('x', 1, 'efectivo', null, bea)).rejects.toThrow('Otra persona')
})

test('cerrada no se puede cambiar, volver a cerrar, anular ni borrar', async () => {
  await crear()
  await repos.bea.cerrar('x', 1, 'transferencia', 'data:foto', bea)
  await repos.bea.cerrar('x', 1, 'transferencia', 'data:foto', bea)
  await expect(repos.ana.cerrar('x', 1, 'efectivo', null, ana)).rejects.toThrow('ya está cerrada')
  await expect(repos.ana.editar('x', 1, [linea(5)], 55_000)).rejects.toThrow('ya está cerrada')
  await expect(repos.ana.anular('x', 'me equivoqué', ana)).rejects.toThrow('ya está cerrada')
  await assertFails(updateDoc(doc(bases.jefe, 'comandas/x'), { total: 1 }))
  await assertFails(deleteDoc(doc(bases.jefe, 'comandas/x')))

  const [c] = await repos.jefe.cerradasEntre(...RANGO)
  expect(c).toMatchObject({ mesera: ana.nombre, finPor: bea.nombre, tieneComprobante: true })
  expect(await repos.jefe.comprobante('x')).toBe('data:foto')
  expect(await repos.ana.comprobante('x')).toBe('data:foto')
  await assertFails(repos.inactiva.comprobante('x'))
})

test('la anulación guarda quién, cuándo y por qué, y la ve el administrador', async () => {
  await crear()
  await repos.bea.anular('x', 'El cliente se fue', bea)
  const { comandas } = await repos.jefe.historial('anulada', ...RANGO)
  expect(comandas[0]).toMatchObject({
    estado: 'anulada',
    finPor: bea.nombre,
    razon: 'El cliente se fue',
  })
  expect(comandas[0]!.fin).toBeInstanceOf(Date)
  expect(await repos.jefe.cerradasEntre(...RANGO)).toEqual([])
  // El historial también lo consultan las meseras (RF44).
  expect((await repos.ana.historial('anulada', ...RANGO)).comandas).toHaveLength(1)
})

test('las reglas exigen razón y no dejan anular a nombre de otra', async () => {
  await crear()
  const anulacion = {
    estado: 'anulada',
    fin: serverTimestamp(),
    finPorId: ana.id,
    finPor: ana.nombre,
    razon: 'razón válida',
  }
  const ref = doc(bases.ana, 'comandas/x')
  await assertFails(updateDoc(ref, { ...anulacion, razon: '' }))
  await assertFails(updateDoc(ref, { ...anulacion, finPorId: bea.id, finPor: bea.nombre }))
  await updateDoc(ref, anulacion)
})

test('sin permisos no crea, no cobra y no anula', async () => {
  await crear()
  await assertFails(repos.sinpermisos.crear('z', [linea()], 11_000, sinpermisos))
  await assertFails(repos.sinpermisos.cerrar('x', 1, 'efectivo', null, sinpermisos))
  await assertFails(repos.sinpermisos.anular('x', 'porque sí', sinpermisos))
})

test('el historial llega por páginas', async () => {
  for (let i = 0; i < 21; i++) {
    await repos.jefe.crear(`c${i}`, [linea()], 11_000, jefe)
    await repos.jefe.cerrar(`c${i}`, 1, 'efectivo', null, jefe)
  }
  const primera = await repos.jefe.historial('cerrada', ...RANGO)
  expect(primera.comandas).toHaveLength(20)
  const segunda = await repos.jefe.historial('cerrada', ...RANGO, primera.siguiente)
  expect(segunda.comandas.map((c) => c.numero)).toEqual([1])
  expect(segunda.siguiente).toBeNull()
})

test('una comanda que viene de un cliente deja constancia y se puede volver a ubicar', async () => {
  const pedidoId = 'abcdefghij0123456789'
  await repos.ana.crear('z', [linea()], 11_000, ana, { referencia: 'Mesa 4', pedidoId })
  await repos.ana.editar('z', 1, [linea(2)], 22_000, { referencia: 'Mesa 5', pedidoId })
  const [c, ...otras] = await repos.bea.delPedido(pedidoId)
  expect(otras).toEqual([])
  expect([c!.referencia, c!.total, c!.pedidoId]).toEqual(['Mesa 5', 22_000, pedidoId])
})

test('una referencia demasiado larga se rechaza', async () => {
  await expect(
    repos.ana.crear('w', [linea()], 11_000, ana, { referencia: 'x'.repeat(61) }),
  ).rejects.toThrow()
}, 20_000)

test('al cobrar, el celular del cliente recibe lo pagado', async () => {
  const pedidoId = 'abcdefghij0123456780'
  await repos.ana.crear('p', [linea()], 11_000, ana, { pedidoId })
  await repos.ana.cerrar('p', 1, 'efectivo', null, ana)
  const recibo = (await getDoc(doc(bases.ana, 'recibos', pedidoId))).data()!
  expect([recibo.cobros[0].numero, recibo.cobros[0].total, recibo.comandas]).toEqual([1, 11_000, ['p']])
})

test('un segundo cobro del mismo pedido no borra el primero', async () => {
  const pedidoId = 'abcdefghij0123456781'
  for (const id of ['q', 'r']) {
    await repos.ana.crear(id, [linea()], 11_000, ana, { pedidoId })
    await repos.ana.cerrar(id, 1, 'efectivo', null, ana)
  }
  const recibo = (await getDoc(doc(bases.ana, 'recibos', pedidoId))).data()!
  expect(recibo.cobros.map((c: { numero: number }) => c.numero)).toEqual([1, 2])
})

test('el pago combinado guarda la parte en efectivo y la exige válida', async () => {
  await crear('m')
  await expect(repos.ana.cerrar('m', 1, 'mixto', null, ana, 11_000)).rejects.toThrow()
  await expect(repos.ana.cerrar('m', 1, 'efectivo', null, ana, 5_000)).rejects.toThrow()
  await repos.ana.cerrar('m', 1, 'mixto', 'data:foto', ana, 5_000)
  const c = (await repos.jefe.obtener('m'))!
  expect([c.medioPago, c.efectivo, c.tieneComprobante]).toEqual(['mixto', 5_000, true])
}, 20_000)

test('solo el administrador corrige una cobrada, y queda cómo estaba', async () => {
  await crear('k')
  await repos.ana.cerrar('k', 1, 'efectivo', null, ana)
  const vieja = (await repos.jefe.obtener('k'))!
  const cambio = { ...cambioDe(vieja), medioPago: 'transferencia' as const, lineas: [linea(2)] }
  await assertFails(repos.ana.corregir(vieja, cambio, 'no fue efectivo', ana))
  await repos.jefe.corregir(vieja, cambio, 'no fue efectivo', jefe)
  const nueva = (await repos.jefe.obtener('k'))!
  expect([nueva.medioPago, nueva.total, nueva.correcciones]).toEqual(['transferencia', 22_000, 1])
  const [c] = await repos.ana.correcciones('k')
  expect([c!.nota, c!.antes.medioPago, c!.antes.total]).toEqual(['no fue efectivo', 'efectivo', 11_000])

  await repos.jefe.corregir(nueva, { ...cambioDe(nueva), anular: true }, 'cobrada por error', jefe)
  const anulada = (await repos.jefe.obtener('k'))!
  expect([anulada.estado, anulada.razon, anulada.finPor]).toEqual(['anulada', 'cobrada por error', jefe.nombre])
  expect(await repos.jefe.correcciones('k')).toHaveLength(2)
}, 30_000)

test('no se cambia una cobrada sin dejar la constancia', async () => {
  await crear('s')
  await repos.ana.cerrar('s', 1, 'efectivo', null, ana)
  await assertFails(
    updateDoc(doc(bases.jefe, 'comandas/s'), { total: 1, version: 2, correcciones: 1 }),
  )
}, 20_000)
