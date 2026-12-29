/** Colombia usa UTC-5 todo el año. */
const DESFASE = 5 * 3_600_000
const DIA = 86_400_000

/** Corre la fecha para leer la hora de Bogotá con los métodos UTC. */
const enBogota = (d: Date) => new Date(d.getTime() - DESFASE)

export const DIAS_SEMANA = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
]

/** "2026-12-29" en hora de Bogotá. */
export const fechaIso = (d: Date) => enBogota(d).toISOString().slice(0, 10)
export const horaDelDia = (d: Date) => enBogota(d).getUTCHours()
/** 0 es lunes. */
export const diaSemana = (d: Date) => (enBogota(d).getUTCDay() + 6) % 7

const zona = { timeZone: 'America/Bogota' } as const
const formatoHora = new Intl.DateTimeFormat('es-CO', { ...zona, timeStyle: 'short' })
const formatoFecha = new Intl.DateTimeFormat('es-CO', {
  ...zona,
  dateStyle: 'medium',
  timeStyle: 'short',
})
export const hora = (d: Date) => formatoHora.format(d)
export const fechaHora = (d: Date) => formatoFecha.format(d)

/** `hasta` no se incluye. */
export interface Rango {
  desde: Date
  hasta: Date
}
export type Periodo = 'dia' | 'semana' | 'mes'

const inicio = (iso: string) => new Date(`${iso}T00:00:00-05:00`)

/** Rango entre dos fechas ISO, ambas incluidas. */
export const rangoEntre = (a: string, b: string): Rango => {
  const [desde, hasta] = a <= b ? [a, b] : [b, a]
  return { desde: inicio(desde), hasta: new Date(inicio(hasta).getTime() + DIA) }
}

/** Período en curso: hoy, esta semana desde el lunes o este mes. */
export const rangoDe = (periodo: Periodo, ahora: Date): Rango => {
  const hoy = fechaIso(ahora)
  const manana = new Date(inicio(hoy).getTime() + DIA)
  if (periodo === 'dia') return { desde: inicio(hoy), hasta: manana }
  if (periodo === 'semana')
    return { desde: new Date(inicio(hoy).getTime() - diaSemana(ahora) * DIA), hasta: manana }
  return { desde: inicio(`${hoy.slice(0, 8)}01`), hasta: manana }
}
