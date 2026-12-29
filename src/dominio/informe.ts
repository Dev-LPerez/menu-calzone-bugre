/** El reporte como documento: cifras, gráficos y tablas, sin saber si saldrá en PDF o Excel. */
import { partes } from './cobro'
import { contarProductos } from './comanda'
import type { Comanda, MedioPago } from './modelo'
import { margen, type Grupo, type Reporte } from './reportes'
import { fechaHora } from './tiempo'

export type Formato = 'texto' | 'dinero' | 'entero' | 'porcentaje'
export type Celda = string | number | null

export interface Columna {
  titulo: string
  formato: Formato
}

export interface Tabla {
  /** También nombra la hoja de Excel: corto y sin símbolos. */
  titulo: string
  columnas: Columna[]
  filas: Celda[][]
}

export interface Grafico {
  titulo: string
  /** Título de la tabla de donde salen los datos. */
  tabla: string
  columna: number
  filas: number
  /** Barras acostadas, para nombres largos. */
  horizontal: boolean
}

export interface Informe {
  negocio: string
  logo: string | null
  periodo: string
  generado: string
  cifras: { nombre: string; valor: number | null; formato: Formato }[]
  graficos: Grafico[]
  tablas: Tabla[]
}

export const MEDIOS: Record<MedioPago, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  mixto: 'Combinado',
}

const texto = (titulo: string): Columna => ({ titulo, formato: 'texto' })
const dinero = (titulo: string): Columna => ({ titulo, formato: 'dinero' })
const entero = (titulo: string): Columna => ({ titulo, formato: 'entero' })
const porciento = (titulo: string): Columna => ({ titulo, formato: 'porcentaje' })

const mediana = (valores: number[]) => {
  if (!valores.length) return 0
  const v = [...valores].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m]! : Math.round((v[m - 1]! + v[m]!) / 2)
}

export function armarInforme({
  negocio,
  logo,
  periodo,
  dias,
  reporte: r,
  cerradas,
  anuladas,
  antes,
  generado,
}: {
  negocio: string
  logo: string | null
  periodo: string
  /** Fechas del rango, con el nombre con que se muestran. */
  dias: { id: string; nombre: string }[]
  reporte: Reporte
  cerradas: Comanda[]
  anuladas: Comanda[]
  /** Ventas del período anterior, si se puede comparar. */
  antes: number | null
  generado: Date
}): Informe {
  const parte = (valor: number) => (r.ventas ? valor / r.ventas : 0)
  const unidades = cerradas.reduce((s, c) => s + contarProductos(c.lineas), 0)
  const efectivo = cerradas.reduce((s, c) => s + partes(c).efectivo, 0)
  const conVentas = r.porFecha.length

  const porGrupo = (titulo: string, nombre: string, grupos: Grupo[], cuenta: string): Tabla => ({
    titulo,
    columnas: [texto(nombre), entero(cuenta), dinero('Ventas'), porciento('% de las ventas')],
    filas: grupos.map((g) => [g.nombre, g.cantidad, g.ventas, parte(g.ventas)]),
  })

  const productos: Tabla = {
    titulo: 'Productos',
    columnas: [
      texto('Producto'),
      entero('Unidades'),
      dinero('Ventas'),
      porciento('% de las ventas'),
      dinero('Ganancia'),
      porciento('Margen'),
    ],
    filas: [...r.productos].sort((a, b) => b.ventas - a.ventas).map((p) => [
      p.nombre,
      p.cantidad,
      p.ventas,
      parte(p.ventas),
      p.ventasConCosto ? p.ganancia : null,
      margen(p),
    ]),
  }
  const horas = r.porHora.filter((h) => h.cantidad > 0)
  const fechas = dias.map((d) => ({
    ...(r.porFecha.find((g) => g.id === d.id) ?? { id: d.id, ventas: 0, cantidad: 0 }),
    nombre: d.nombre,
  }))
  const tiempo =
    dias.length > 1
      ? porGrupo('Por fecha', 'Fecha', fechas, 'Comandas')
      : porGrupo('Por hora', 'Hora', horas, 'Comandas')

  const tablas: Tabla[] = [
    productos,
    porGrupo('Medio de pago', 'Medio', r.porMedio, 'Comandas'),
    porGrupo('Categorías', 'Categoría', r.porCategoria, 'Unidades'),
    porGrupo('Adiciones', 'Adición', r.adiciones.filter((a) => a.cantidad > 0), 'Unidades'),
    porGrupo('Personal', 'Quien tomó el pedido', r.porMesera, 'Comandas'),
    tiempo,
    ...(dias.length > 1 ? [porGrupo('Por hora', 'Hora', horas, 'Comandas')] : []),
    ...(dias.length > 1
      ? [porGrupo('Día de la semana', 'Día', r.porDia, 'Comandas')]
      : []),
    {
      titulo: 'Comandas',
      columnas: [
        entero('Número'),
        texto('Cobrada'),
        texto('Para quién'),
        texto('Tomó el pedido'),
        texto('Cobró'),
        texto('Medio'),
        entero('Productos'),
        dinero('Total'),
        texto('Corregida'),
      ],
      filas: [...cerradas]
        .sort((a, b) => a.numero - b.numero)
        .map((c) => [
          c.numero,
          c.fin ? fechaHora(c.fin) : '',
          c.referencia,
          c.mesera,
          c.finPor ?? '',
          c.medioPago ? MEDIOS[c.medioPago] : '',
          contarProductos(c.lineas),
          c.total,
          c.correcciones ? 'Sí' : '',
        ]),
    },
    {
      titulo: 'Anuladas',
      columnas: [
        entero('Número'),
        texto('Anulada'),
        texto('Quién'),
        texto('Razón'),
        dinero('Total'),
      ],
      filas: [...anuladas]
        .sort((a, b) => a.numero - b.numero)
        .map((c) => [c.numero, c.fin ? fechaHora(c.fin) : '', c.finPor ?? '', c.razon ?? '', c.total]),
    },
  ].filter((t) => t.filas.length > 0)

  const cifra = (nombre: string, valor: number | null, formato: Formato = 'dinero') => ({
    nombre,
    valor,
    formato,
  })
  const graficos: Grafico[] = [
    {
      titulo: dias.length > 1 ? 'Ventas por fecha' : 'Ventas por hora',
      tabla: tiempo.titulo,
      columna: 2,
      filas: 62,
      horizontal: false,
    },
    {
      titulo: 'Productos con más ventas',
      tabla: 'Productos',
      columna: 2,
      // Los que no se vendieron no aportan al gráfico.
      filas: Math.min(10, r.productos.filter((p) => p.ventas > 0).length),
      horizontal: true,
    },
    { titulo: 'Ventas por medio de pago', tabla: 'Medio de pago', columna: 2, filas: 3, horizontal: false },
    { titulo: 'Ventas por categoría', tabla: 'Categorías', columna: 2, filas: 10, horizontal: true },
  ]

  return {
    negocio,
    logo,
    periodo,
    generado: fechaHora(generado),
    cifras: [
      cifra('Ventas', r.ventas),
      cifra('Ventas del período anterior', antes),
      cifra('Cambio frente al anterior', antes ? (r.ventas - antes) / antes : null, 'porcentaje'),
      cifra('Comandas cobradas', r.comandas, 'entero'),
      cifra('Ticket promedio', r.ticket),
      cifra('Ticket mediano', mediana(cerradas.map((c) => c.total))),
      cifra('Comanda más alta', Math.max(0, ...cerradas.map((c) => c.total))),
      cifra('Productos vendidos', unidades, 'entero'),
      cifra('Promedio por día con ventas', conVentas ? Math.round(r.ventas / conVentas) : 0),
      cifra('Recibido en efectivo', efectivo),
      cifra('Recibido por transferencia', r.ventas - efectivo),
      cifra('Ganancia', r.ventasConCosto ? r.ganancia : null),
      cifra('Margen', margen(r), 'porcentaje'),
      cifra('Ventas sin costo registrado', r.ventas - r.ventasConCosto),
      cifra('Comandas anuladas', anuladas.length, 'entero'),
      cifra('Valor anulado', anuladas.reduce((s, c) => s + c.total, 0)),
    ],
    graficos: graficos.filter((g) => tablas.some((t) => t.titulo === g.tabla)),
    tablas,
  }
}
