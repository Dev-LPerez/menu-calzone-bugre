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

/** El mismo tramo del período anterior, hasta la misma hora, para comparar parejo. */
export const rangoAnterior = (periodo: Periodo, ahora: Date): Rango => {
  const { desde } = rangoDe(periodo, ahora)
  const transcurrido = ahora.getTime() - desde.getTime()
  const inicioPrevio =
    periodo === 'mes'
      ? rangoDe('mes', new Date(desde.getTime() - DIA)).desde
      : new Date(desde.getTime() - (periodo === 'dia' ? 1 : 7) * DIA)
  // Un mes corto no se pasa al siguiente.
  const hasta = Math.min(inicioPrevio.getTime() + transcurrido, desde.getTime())
  return { desde: inicioPrevio, hasta: new Date(hasta) }
}

/** Cada fecha ISO del rango, en orden. */
export const fechasDe = ({ desde, hasta }: Rango) => {
  const fechas: string[] = []
  for (let t = desde.getTime(); t < hasta.getTime() && fechas.length < 400; t += DIA)
    fechas.push(fechaIso(new Date(t)))
  return fechas
}

const diaCorto = new Intl.DateTimeFormat('es-CO', { ...zona, weekday: 'short', day: 'numeric' })
const diaMes = new Intl.DateTimeFormat('es-CO', { ...zona, day: 'numeric', month: 'short' })
/** "lun 28" dentro de una semana; "28 dic" en tramos largos, donde "mar" parecería marzo. */
export const nombreFecha = (iso: string, conMes = false) =>
  (conMes ? diaMes : diaCorto)
    .format(inicio(iso))
    .replace(/[.,]/g, '')
    .replace(' de ', ' ')

const diaLargo = new Intl.DateTimeFormat('es-CO', { ...zona, dateStyle: 'long' })
/** "29 de diciembre de 2026" */
export const fechaLarga = (iso: string) => diaLargo.format(inicio(iso))
