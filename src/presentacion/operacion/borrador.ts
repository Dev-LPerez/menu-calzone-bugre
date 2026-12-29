import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Pedido } from '../../aplicacion/comandas'
import { nuevoId } from '../../aplicacion/id'
import type { Comanda, Linea } from '../../dominio/modelo'

interface Borrador {
  pedido: Pedido | null
  iniciar: () => void
  cargar: (c: Comanda) => void
  cambiar: (lineas: Linea[]) => void
  limpiar: () => void
}

/**
 * Comanda en edición. El identificador nace aquí, antes de guardar (RNF06), y
 * sobrevive a una recarga de la página.
 */
export const useBorrador = create<Borrador>()(
  persist(
    (set) => ({
      pedido: null,
      iniciar: () =>
        set({ pedido: { id: nuevoId(), numero: null, version: 0, lineas: [], guardadas: [] } }),
      cargar: ({ id, numero, version, lineas }) =>
        set({ pedido: { id, numero, version, lineas, guardadas: lineas } }),
      cambiar: (lineas) => set((s) => ({ pedido: s.pedido && { ...s.pedido, lineas } })),
      limpiar: () => set({ pedido: null }),
    }),
    { name: 'comanda-en-edicion', storage: createJSONStorage(() => sessionStorage) },
  ),
)
