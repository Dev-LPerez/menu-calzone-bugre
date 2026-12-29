import {
  collection,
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
import type { RepoComandas } from '../aplicacion/puertos'
import { mismoPedido } from '../dominio/comanda'
import { ErrorNegocio, type Comanda, type Id, type Linea } from '../dominio/modelo'
import { db } from './firebase'

const POR_PAGINA = 20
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
    meseraId: d.meseraId,
    mesera: d.mesera,
    creada: d.creada.toDate(),
    version: d.version,
    fin: d.fin?.toDate() ?? null,
    finPorId: d.finPorId ?? null,
    finPor: d.finPor ?? null,
    medioPago: d.medioPago ?? null,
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
    const s = await getDocFromServer(doc(comandas, id))
    return s.exists() ? aComanda(s) : null
  },

  crear: (id, lineas, total, autor) =>
    runTransaction(db, async (tx) => {
      const ref = doc(comandas, id)
      const [previa, ultimo] = [await tx.get(ref), await tx.get(contador)]
      if (previa.exists()) {
        // Es un reintento: el primer envío sí llegó (RNF06).
        const c = aComanda(previa)
        if (!mismoPedido(c.lineas, lineas)) {
          exigirAbierta(c)
          exigirVersion(c, 1)
          tx.update(ref, { lineas, total, version: 2 })
        }
        return c.numero
      }
      const numero = (ultimo.data()?.ultimo ?? 0) + 1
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
      })
      return numero
    }),

  editar: (id, version, lineas: Linea[], total) =>
    runTransaction(db, async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      exigirAbierta(comanda)
      if (comanda.version === version + 1 && mismoPedido(comanda.lineas, lineas)) return
      exigirVersion(comanda, version)
      tx.update(ref, { lineas, total, version: version + 1 })
    }),

  cerrar: (id, version, medioPago, comprobante, autor) =>
    runTransaction(db, async (tx) => {
      const { ref, comanda } = await leer(tx, id)
      if (
        comanda.estado === 'cerrada' &&
        comanda.finPorId === autor.id &&
        comanda.medioPago === medioPago &&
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
        tieneComprobante: comprobante !== null,
      })
    }),

  anular: (id, razon, autor) =>
    runTransaction(db, async (tx) => {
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
    }),

  async historial(estado, desde, hasta, cursor) {
    const s = await getDocsFromServer(
      query(
        comandas,
        ...entre(estado, desde, hasta),
        ...(cursor ? [startAfter(cursor as QueryDocumentSnapshot)] : []),
        limit(POR_PAGINA),
      ),
    )
    return {
      comandas: s.docs.map(aComanda),
      siguiente: s.size === POR_PAGINA ? s.docs[s.size - 1]! : null,
    }
  },

  async cerradasEntre(desde, hasta) {
    return (await getDocsFromServer(query(comandas, ...entre('cerrada', desde, hasta)))).docs.map(
      aComanda,
    )
  },

  async comprobante(id) {
    const s = await getDocFromServer(doc(db, 'comprobantes', id))
    return (s.data()?.datos as string | undefined) ?? null
  },
}
