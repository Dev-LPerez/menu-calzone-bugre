import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nuevoId } from '../../aplicacion/id'
import type { Pagada, Registro } from '../../aplicacion/puertos'
import {
  agregarEleccion,
  descontar,
  eleccionDeLinea,
  vencida,
  type Eleccion,
} from '../../dominio/lista'

interface MiPedido {
  elecciones: Eleccion[]
  actualizada: number
  /** Identifica este pedido mientras no se vacíe, para no registrarlo dos veces. */
  pedidoId: string
  /** Ya se le mostró a la mesera: desde ahí se espera su confirmación. */
  mostrado: boolean
  registro: Registro | null
  /** Lo último que se le mostró a la mesera. */
  mostradas: Eleccion[]
  /** Lo que ella alcanzó a guardar; es lo que sale de la lista al cobrar. */
  registradas: Eleccion[]
  /** Comandas ya cobradas de esta visita. */
  pagadas: Pagada[]
  /** Las que el cliente quitó de la vista, para que no vuelvan a aparecer. */
  borradas: number[]
  borrarPagadas: () => void
  /** Último código pedido, para no crear otro mientras la lista no cambie. */
  compartida: { datos: string; codigo: string; cuando: number } | null
  agregar: (e: Omit<Eleccion, 'id'>) => void
  cambiar: (elecciones: Eleccion[]) => void
}

const nuevo = {
  pedidoId: '',
  mostrado: false,
  registro: null,
  mostradas: [] as Eleccion[],
  registradas: [] as Eleccion[],
}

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
        pagadas: [],
        borradas: [],
        borrarPagadas: () =>
          set((s) => ({
            pagadas: [],
            borradas: [...s.borradas, ...s.pagadas.map((p) => p.numero)],
          })),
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

export type Noticia = { numero: number; tipo: 'registrado' | 'actualizado' | 'pagado' }

/** Aplica lo que llega de la caja y dice qué contarle al cliente; null si ya lo sabía. */
export function recibirRegistro(registro: Registro): Noticia | null {
  const s = useMiPedido.getState()
  if (s.registro && s.registro.marca >= registro.marca) return null
  const actualizada = Date.now()
  const vistas = [...s.borradas, ...s.pagadas.map((p) => p.numero)]
  const nuevos = registro.cobros.filter((c) => !vistas.includes(c.numero))

  if (nuevos.length) {
    // Si la última comanda sigue abierta, solo sale lo que de verdad se cobró.
    const sigue = !registro.cobros.some((c) => c.numero === registro.numero)
    const yaLaVio = s.registro?.numero === registro.numero
    const pagado = sigue
      ? nuevos.flatMap((c) => c.lineas.map(eleccionDeLinea))
      : yaLaVio
        ? s.registradas
        : s.mostradas
    const elecciones = descontar(s.elecciones, pagado)
    useMiPedido.setState({
      actualizada,
      elecciones,
      pagadas: [...s.pagadas, ...nuevos],
      // Lo que quede es un pedido nuevo, salvo que ya tenga otra comanda abierta.
      ...(sigue
        ? { registro, registradas: s.mostradas }
        : { ...nuevo, pedidoId: elecciones.length ? nuevoId() : '' }),
    })
    return { numero: nuevos.at(-1)!.numero, tipo: 'pagado' }
  }

  useMiPedido.setState({ actualizada, registro, registradas: s.mostradas })
  const tipo = s.registro?.numero === registro.numero ? 'actualizado' : 'registrado'
  return { numero: registro.numero, tipo }
}
