import type { Comanda } from './modelo'

/** Con qué billetes es probable que paguen un total: el siguiente de cada denominación. */
export const billetes = (total: number) =>
  [...new Set([5_000, 10_000, 20_000, 50_000, 100_000].map((b) => Math.ceil(total / b) * b))]
    .filter((v) => v > total)
    .slice(0, 4)

/** Cuánto de una comanda cobrada entró por cada medio. */
export const partes = (c: Pick<Comanda, 'medioPago' | 'total' | 'efectivo'>) => {
  const efectivo =
    c.medioPago === 'mixto' ? (c.efectivo ?? 0) : c.medioPago === 'efectivo' ? c.total : 0
  return { efectivo, transferencia: c.medioPago ? c.total - efectivo : 0 }
}
