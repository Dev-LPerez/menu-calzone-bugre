import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nuevoId } from '../../aplicacion/id'
import { agregarEleccion, vencida, type Eleccion } from '../../dominio/lista'

interface MiPedido {
  elecciones: Eleccion[]
  actualizada: number
  /** Último código pedido, para no crear otro mientras la lista no cambie. */
  compartida: { datos: string; codigo: string; cuando: number } | null
  agregar: (e: Omit<Eleccion, 'id'>) => void
  cambiar: (elecciones: Eleccion[]) => void
}

/** Vive solo en el celular del cliente y se olvida a las pocas horas. */
export const useMiPedido = create<MiPedido>()(
  persist(
    (set) => ({
      elecciones: [],
      actualizada: 0,
      compartida: null,
      agregar: (e) =>
        set((s) => ({
          elecciones: agregarEleccion(s.elecciones, { ...e, id: nuevoId() }),
          actualizada: Date.now(),
        })),
      cambiar: (elecciones) => set({ elecciones, actualizada: Date.now() }),
    }),
    {
      name: 'mi-pedido',
      merge: (guardado, actual) => {
        const previo = guardado as Partial<MiPedido> | undefined
        return previo?.actualizada && !vencida(previo.actualizada, Date.now())
          ? { ...actual, ...previo }
          : actual
      },
    },
  ),
)
