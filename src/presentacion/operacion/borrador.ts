import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Pedido } from '../../aplicacion/comandas'
import { nuevoId } from '../../aplicacion/id'
import type { Comanda, Linea } from '../../dominio/modelo'

interface Borrador {
  pedido: Pedido | null
  iniciar: (pedidoId?: string | null) => void
  cargar: (c: Comanda) => void
  cambiar: (lineas: Linea[]) => void
  nombrar: (referencia: string) => void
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
      iniciar: (pedidoId = null) =>
        set({
          pedido: {
            id: nuevoId(),
            numero: null,
            version: 0,
            lineas: [],
            guardadas: [],
            referencia: '',
            referenciaGuardada: '',
            pedidoId,
          },
        }),
      cargar: ({ id, numero, version, lineas, referencia, pedidoId }) =>
        set({
          pedido: {
            id,
            numero,
            version,
            lineas,
            guardadas: lineas,
            referencia,
            referenciaGuardada: referencia,
            pedidoId,
          },
        }),
      nombrar: (referencia) => set((s) => ({ pedido: s.pedido && { ...s.pedido, referencia } })),
      cambiar: (lineas) => set((s) => ({ pedido: s.pedido && { ...s.pedido, lineas } })),
      limpiar: () => set({ pedido: null }),
    }),
    { name: 'comanda-en-edicion', storage: createJSONStorage(() => sessionStorage) },
  ),
)
