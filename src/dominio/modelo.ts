export type Id = string

export interface Permisos {
  /** Crear, editar y anular comandas. */
  comandas: boolean
  /** Cerrar comandas registrando el pago. */
  cobrar: boolean
  /** Marcar productos agotados o disponibles. */
  agotados: boolean
}

export interface Usuario {
  id: Id
  nombre: string
  usuario: string
  rol: 'admin' | 'mesera'
  permisos: Permisos
  activo: boolean
  /** Cuenta de acceso vigente. */
  uid: string
}

export interface Negocio {
  nombre: string
  /** Imagen en data URL, o null si no se ha cargado. */
  logo: string | null
  /** Usuario del perfil, sin arroba. */
  instagram?: string
  /** Lo que va después de facebook.com/ */
  facebook?: string
  /** Usuario de TikTok, sin arroba. */
  tiktok?: string
  /** Número con indicativo, solo dígitos. */
  whatsapp?: string
}

export interface Categoria {
  id: Id
  nombre: string
  orden: number
}

export interface Opcion {
  id: Id
  nombre: string
  precio: number
}

export interface Producto {
  id: Id
  nombre: string
  descripcion: string
  categoriaId: Id
  /** Precio sin tamaños. Con tamaños, el precio es el del tamaño elegido. */
  precio: number
  tamanos: Opcion[]
  adiciones: Opcion[]
  agotado: boolean
  /** El negocio lo destaca en el menú. */
  recomendado?: boolean
  /** Porcentaje que se rebaja del precio, de 0 a 90. */
  descuento?: number
  /** Cambia con cada foto nueva. 0 significa sin foto. */
  fotoVersion: number
}

/** Aplica a categorías completas y a productos sueltos. */
export interface AdicionGeneral extends Opcion {
  categorias: Id[]
  productos: Id[]
}

export interface Menu {
  categorias: Categoria[]
  productos: Producto[]
  adiciones: AdicionGeneral[]
}

/** Copia de lo vendido con los precios del momento. */
export interface Linea {
  id: Id
  productoId: Id
  nombre: string
  categoriaId: Id
  categoria: string
  tamano: { id: Id; nombre: string } | null
  precio: number
  adiciones: Opcion[]
  cantidad: number
  nota: string
}

export type EstadoComanda = 'abierta' | 'cerrada' | 'anulada'
export type MedioPago = 'efectivo' | 'transferencia' | 'mixto'

export interface Comanda {
  id: Id
  numero: number
  estado: EstadoComanda
  lineas: Linea[]
  total: number
  /** Para quién es: una mesa o una seña. Puede ir vacío. */
  referencia: string
  /** El pedido del cliente del que salió, si vino de su celular. */
  pedidoId: Id | null
  meseraId: Id
  mesera: string
  creada: Date
  version: number
  /** Momento del cierre o de la anulación. */
  fin: Date | null
  finPorId: Id | null
  finPor: string | null
  medioPago: MedioPago | null
  /** En un pago combinado, la parte en efectivo; el resto fue transferencia. */
  efectivo?: number | null
  /** Cuántas veces la corrigió el administrador después de cobrada. */
  correcciones?: number
  tieneComprobante: boolean
  razon: string | null
}

export interface RegistroCosto {
  clave: string
  valor: number
  desde: Date
}

/** Error con un mensaje pensado para mostrarse a la persona. */
export class ErrorNegocio extends Error {}
