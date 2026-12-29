import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nuevoId } from '../../aplicacion/id'
import type { Registro } from '../../aplicacion/puertos'
import { agregarEleccion, vencida, type Eleccion } from '../../dominio/lista'

interface MiPedido {
  elecciones: Eleccion[]
  actualizada: number
  /** Identifica este pedido mientras no se vacíe, para no registrarlo dos veces. */
  pedidoId: string
  /** Ya se le mostró a la mesera: desde ahí se espera su confirmación. */
  mostrado: boolean
  registro: Registro | null
  /** Último código pedido, para no crear otro mientras la lista no cambie. */
  compartida: { datos: string; codigo: string; cuando: number } | null
  agregar: (e: Omit<Eleccion, 'id'>) => void
  cambiar: (elecciones: Eleccion[]) => void
}

const nuevo = { pedidoId: '', mostrado: false, registro: null }

/** Vive solo en el celular del cliente y se olvida a las pocas horas. */
export const useMiPedido = create<MiPedido>()(
  persist(
    (set) => {
      const poner = (s: MiPedido, elecciones: Eleccion[]) => ({
        elecciones,
        actualizada: Date.now(),
        ...(!elecciones.length ? nuevo : { pedidoId: s.pedidoId || nuevoId() }),
      })
      return {
        elecciones: [],
        actualizada: 0,
        ...nuevo,
        compartida: null,
        agregar: (e) =>
          set((s) => poner(s, agregarEleccion(s.elecciones, { ...e, id: nuevoId() }))),
        cambiar: (elecciones) => set((s) => poner(s, elecciones)),
      }
    },
    {
      name: 'mi-pedido',
      merge: (guardado, actual) => {
        const previo = guardado as Partial<MiPedido> | undefined
        return previo?.actualizada && !vencida(previo.actualizada, Date.now())
          ? { ...actual, ...previo, pedidoId: previo.pedidoId || nuevoId() }
          : actual
      },
    },
  ),
)
