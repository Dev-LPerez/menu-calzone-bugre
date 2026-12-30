/**
 * Registro de actividad para el desarrollador. Es temporal: ver docs/etapas.md para quitarlo.
 */
export const TIPOS = {
  visita: 'Visitas',
  pedido: 'Pedidos del cliente',
  ingreso: 'Ingresos',
  comanda: 'Comandas',
  menu: 'Menú',
  costo: 'Costos',
  usuario: 'Usuarios',
  negocio: 'Negocio',
}

export type Tipo = keyof typeof TIPOS

export interface Evento {
  id: string
  tipo: Tipo
  detalle: string
  /** Vacío cuando es un cliente del menú. */
  usuario: string
  rol: string
  /** Identificador al azar de cada navegador, para distinguir un equipo de otro. */
  equipo: string
  /** Sistema y navegador, por ejemplo "Android, Chrome". */
  aparato: string
  fecha: Date
}

export interface Equipo {
  id: string
  aparato: string
  usuarios: string[]
  acciones: number
  primera: Date
  ultima: Date
}

/** Un renglón por navegador, el más reciente primero. */
export function equiposDe(eventos: Evento[]): Equipo[] {
  const por = new Map<string, Equipo>()
  for (const e of eventos) {
    const q = por.get(e.equipo) ?? {
      id: e.equipo,
      aparato: e.aparato,
      usuarios: [],
      acciones: 0,
      primera: e.fecha,
      ultima: e.fecha,
    }
    q.acciones++
    if (e.usuario && !q.usuarios.includes(e.usuario)) q.usuarios.push(e.usuario)
    if (e.fecha < q.primera) q.primera = e.fecha
    if (e.fecha > q.ultima) q.ultima = e.fecha
    por.set(e.equipo, q)
  }
  return [...por.values()].sort((a, b) => b.ultima.getTime() - a.ultima.getTime())
}
