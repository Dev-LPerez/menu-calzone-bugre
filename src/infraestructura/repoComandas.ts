import {
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
  type Transaction,
} from 'firebase/firestore'
import type { Datos, RepoComandas } from '../aplicacion/puertos'
import { mismoPedido, totalComanda } from '../dominio/comanda'
import { ErrorNegocio, type Comanda, type Id, type Linea } from '../dominio/modelo'
import { insistir } from './insistir'
import { db } from './firebase'

const POR_PAGINA = 20

/**
 * Si dos personas guardan a la vez, las reglas ven el dato ya cambiado y rechazan a la
 * segunda como si no tuviera permiso; Firebase no reintenta ese error. Al repetir se lee
 * el dato nuevo: o se guarda con el número siguiente, o se explica qué cambió.
 */
async function transaccion<T>(accion: (tx: Transaction) => Promise<T>, intentos = 6): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await runTransaction(db, accion)
    } catch (e) {
      if ((e as { code?: string }).code !== 'permission-denied' || i >= intentos) throw e
      await new Promise((seguir) => setTimeout(seguir, Math.random() * 150 * i))
    }
  }
}

const comandas = collection(db, 'comandas')
const contador = doc(db, 'contadores', 'comandas')

const aComanda = (s: DocumentSnapshot): Comanda => {
  const d = s.data() as DocumentData
  return {
    id: s.id,
    numero: d.numero,
    estado: d.estado,
    lineas: d.lineas,
    total: d.total,
    referencia: d.referencia ?? '',
    pedidoId: d.pedidoId ?? null,
    meseraId: d.meseraId,
    mesera: d.mesera,
    creada: d.creada.toDate(),
    version: d.version,
    fin: d.fin?.toDate() ?? null,
    finPorId: d.finPorId ?? null,
    finPor: d.finPor ?? null,
    medioPago: d.medioPago ?? null,
    efectivo: d.efectivo ?? null,
    correcciones: d.correcciones ?? 0,
    tieneComprobante: d.tieneComprobante ?? false,
    razon: d.razon ?? null,
  }
}

async function leer(tx: Transaction, id: Id) {
  const ref = doc(comandas, id)
  const s = await tx.get(ref)
  if (!s.exists()) throw new ErrorNegocio('Esa comanda no existe.')
  return { ref, comanda: aComanda(s) }
}

function exigirAbierta(c: Comanda) {
  if (c.estado !== 'abierta')
    throw new ErrorNegocio(`La comanda ${c.numero} ya está ${c.estado}.`)
}

function exigirVersion(c: Comanda, version: number) {
  if (c.version !== version)
    throw new ErrorNegocio('Otra persona cambió esta comanda. Vuelva a abrirla para ver el pedido.')
}

const recibo = (pedidoId: Id) => doc(db, 'recibos', pedidoId)

/**
 * Deja constancia para el celular del cliente. Lee antes de que la transacción escriba
 * y devuelve la escritura, para que ambas cosas ocurran juntas.
 */
async function anotar(tx: Transaction, pedidoId: Id | null | undefined, comandaId: Id) {
  if (!pedidoId) return () => {}
  const anterior = (await tx.get(recibo(pedidoId))).data()
  const previo = anterior?.comandas as Id[] | undefined
  const lista = [...(previo ?? []).filter((id) => id !== comandaId), comandaId].slice(-20)
  return (numero: number) =>
    void tx.set(recibo(pedidoId), {
      comandas: lista,
      numero,
      actualizado: serverTimestamp(),
      // Los cobros anteriores no se pierden si el celular aún no los ha visto.
      ...(anterior?.cobros && { cobros: anterior.cobros }),
    })
}

/** Solo se guardan los datos que existen. */
const extras = ({ referencia, pedidoId }: Datos) => ({
  ...(referencia !== undefined && { referencia }),
  ...(pedidoId && { pedidoId }),
})

const entre = (estado: string, desde: Date, hasta: Date) => [
  where('estado', '==', estado),
  where('fin', '>=', desde),
  where('fin', '<', hasta),
  orderBy('fin', 'desc'),
]

export const repoComandas: RepoComandas = {
  observarAbiertas: (alCambiar, alFallar) =>
    onSnapshot(
      query(comandas, where('estado', '==', 'abierta')),
      (s) => alCambiar(s.docs.map(aComanda).sort((a, b) => a.numero - b.numero)),
      alFallar,
    ),

  async obtener(id) {
    const s = await insistir(() => getDocFromServer(doc(comandas, id)))
    return s.exists() ? aComanda(s) : null
  },

  async delPedido(pedidoId) {
    const ids = (await insistir(() => getDocFromServer(recibo(pedidoId)))).data()?.comandas
    const todas = await Promise.all(
      ((ids as Id[] | undefined) ?? []).map((id) =>
        insistir(() => getDocFromServer(doc(comandas, id))),
      ),
    )
    return todas.filter((s) => s.exists()).map(aComanda)
  },

  crear: (id, lineas, total, autor, datos = {}) =>
    transaccion(async (tx) => {
      const ref = doc(comandas, id)
      const [previa, ultimo] = [await tx.get(ref), await tx.get(contador)]
      if (previa.exists()) {
        // Es un reintento: el primer envío sí llegó (RNF06).
        const c = aComanda(previa)
        if (!mismoPedido(c.lineas, lineas)) {
          exigirAbierta(c)
          exigirVersion(c, 1)
          tx.update(ref, { lineas, total, version: 2, ...extras(datos) })
        }
        return c.numero
      }
      const numero = (ultimo.data()?.ultimo ?? 0) + 1
      const anotarRecibo = await anotar(tx, datos.pedidoId, id)
      anotarRecibo(numero)
      tx.set(contador, { ultimo: numero })
      tx.set(ref, {
        numero,
        estado: 'abierta',
        lineas,
        total,
        meseraId: autor.id,
        mesera: autor.nombre,
        creada: serverTimestamp(),
        version: 1,
        ...extras(datos),
      })
      return numero
    }),

  editar: (id, version, lineas: Linea[], total, datos = {}) =>
    transaccion(async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      exigirAbierta(comanda)
      const referencia = datos.referencia ?? comanda.referencia
      if (
        comanda.version === version + 1 &&
        comanda.referencia === referencia &&
        mismoPedido(comanda.lineas, lineas)
      )
        return
      exigirVersion(comanda, version)
      const anotarRecibo = await anotar(tx, datos.pedidoId, id)
      anotarRecibo(comanda.numero)
      tx.update(ref, { lineas, total, version: version + 1, ...extras(datos) })
    }, 2),

  cerrar: (id, version, medioPago, comprobante, autor, efectivo) =>
    transaccion(async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      if (
        comanda.estado === 'cerrada' &&
        comanda.finPorId === autor.id &&
        comanda.medioPago === medioPago &&
        comanda.efectivo === (efectivo ?? null) &&
        comanda.version === version
      )
        return
      exigirAbierta(comanda)
      exigirVersion(comanda, version)
      if (comprobante) tx.set(doc(db, 'comprobantes', id), { datos: comprobante })
      tx.update(ref, {
        estado: 'cerrada',
        fin: serverTimestamp(),
        finPorId: autor.id,
        finPor: autor.nombre,
        medioPago,
        ...(efectivo !== undefined && { efectivo }),
        tieneComprobante: comprobante !== null,
      })
      // El celular del cliente pasa esto a "Ya pagado".
      if (comanda.pedidoId)
        tx.set(
          recibo(comanda.pedidoId),
          {
            comandas: arrayUnion(id),
            numero: comanda.numero,
            actualizado: serverTimestamp(),
            cobros: arrayUnion({
              numero: comanda.numero,
              total: comanda.total,
              lineas: comanda.lineas,
            }),
          },
          { merge: true },
        )
    }, 2),

  anular: (id, razon, autor) =>
    transaccion(async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      if (
        comanda.estado === 'anulada' &&
        comanda.finPorId === autor.id &&
        comanda.razon === razon
      )
        return
      exigirAbierta(comanda)
      tx.update(ref, {
        estado: 'anulada',
        fin: serverTimestamp(),
        finPorId: autor.id,
        finPor: autor.nombre,
        razon,
      })
    }, 2),

  corregir: ({ id, version }, cambio, nota, autor) =>
    transaccion(async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      if (comanda.estado !== 'cerrada')
        throw new ErrorNegocio(`La comanda ${comanda.numero} ya está ${comanda.estado}.`)
      exigirVersion(comanda, version)
      const n = (comanda.correcciones ?? 0) + 1
      tx.set(doc(ref, 'correcciones', String(n)), {
        nota,
        fecha: serverTimestamp(),
        porId: autor.id,
        por: autor.nombre,
        antes: {
          lineas: comanda.lineas,
          total: comanda.total,
          medioPago: comanda.medioPago,
          efectivo: comanda.efectivo ?? null,
        },
      })
      const comun = { version: version + 1, correcciones: n }
      if (cambio.anular)
        tx.update(ref, {
          ...comun,
          estado: 'anulada',
          razon: nota,
          fin: serverTimestamp(),
          finPorId: autor.id,
          finPor: autor.nombre,
        })
      else
        tx.update(ref, {
          ...comun,
          lineas: cambio.lineas,
          total: totalComanda(cambio.lineas),
          medioPago: cambio.medioPago,
          efectivo: cambio.medioPago === 'mixto' ? cambio.efectivo : deleteField(),
        })
    }, 2),

  async correcciones(id) {
    const s = await insistir(() => getDocsFromServer(collection(doc(comandas, id), 'correcciones')))
    return s.docs
      .map((d) => {
        const c = d.data()
        return {
          numero: Number(d.id),
          nota: c.nota,
          por: c.por,
          fecha: c.fecha.toDate(),
          antes: c.antes,
        }
      })
      .sort((a, b) => a.numero - b.numero)
  },

  async historial(estado, desde, hasta, cursor) {
    const s = await insistir(() => getDocsFromServer(
      query(
        comandas,
        ...entre(estado, desde, hasta),
        ...(cursor ? [startAfter(cursor as QueryDocumentSnapshot)] : []),
        limit(POR_PAGINA),
      ),
    ))
    return {
      comandas: s.docs.map(aComanda),
      siguiente: s.size === POR_PAGINA ? s.docs[s.size - 1]! : null,
    }
  },

  async cerradasEntre(desde, hasta) {
    return (await insistir(() => getDocsFromServer(query(comandas, ...entre('cerrada', desde, hasta))))).docs.map(
      aComanda,
    )
  },

  async comprobante(id) {
    const s = await insistir(() => getDocFromServer(doc(db, 'comprobantes', id)))
    return (s.data()?.datos as string | undefined) ?? null
  },
}
