import type { Cambio } from '../dominio/correccion'
import type { Hojas } from '../dominio/importacion'
import type { Informe } from '../dominio/informe'
import type {
  AdicionGeneral,
  Categoria,
  Comanda,
  Id,
  Linea,
  MedioPago,
  Menu,
  Negocio,
  Permisos,
  Producto,
  RegistroCosto,
  Usuario,
} from '../dominio/modelo'

type Cancelar = () => void
type AlFallar = (error: Error) => void

/** Lo único que necesita el cliente. */
export interface LecturaMenu {
  observarNegocio(alCambiar: (n: Negocio | null) => void, alFallar: AlFallar): Cancelar
  observarMenu(alCambiar: (m: Menu) => void, alFallar: AlFallar): Cancelar
  foto(productoId: Id, version: number): Promise<string | null>
}

export interface Registro {
  /** Número de la comanda más reciente. */
  numero: number
  /** Cambia con cada guardado. */
  marca: number
  /** Todas las comandas de este pedido que ya se cobraron. */
  cobros: Pagada[]
}

export interface Pagada {
  numero: number
  total: number
  lineas: Linea[]
}

/** Lo que acompaña a las líneas de una comanda. */
export interface Datos {
  referencia?: string
  pedidoId?: Id | null
}

export interface CompartirLista {
  /** Guarda el pedido del cliente y devuelve el código para dictarlo. */
  publicar(datos: string): Promise<string>
  /** Avisa cuando la mesera guarda la comanda de este pedido, también al volver la conexión. */
  observarRegistro(pedidoId: Id, alCambiar: (r: Registro) => void): Cancelar
}

export interface RepoListas {
  /** El pedido guardado con ese código, o null si no existe o venció. */
  leer(codigo: string): Promise<string | null>
}

export interface LectorQr {
  /** El texto del QR que se ve en la imagen, o null. */
  leer(imagen: CanvasImageSource, ancho: number, alto: number): Promise<string | null>
}

export interface EdicionMenu {
  /** Cambia solo los datos que recibe. */
  guardarNegocio(n: Partial<Negocio>): Promise<void>
  guardarCategorias(c: Categoria[]): Promise<void>
  eliminarCategoria(id: Id): Promise<void>
  /** `foto`: data URL para cambiarla, null para quitarla, undefined para dejarla igual. */
  guardarProducto(p: Producto, foto?: string | null): Promise<void>
  eliminarProducto(id: Id): Promise<void>
  guardarAdicion(a: AdicionGeneral): Promise<void>
  eliminarAdicion(id: Id): Promise<void>
  marcarAgotado(productoId: Id, agotado: boolean): Promise<void>
}

export type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'fuera'; motivo?: string }
  | { tipo: 'dentro'; usuario: Usuario }

export interface Sesion {
  observar(alCambiar: (e: EstadoSesion) => void): Cancelar
  entrar(usuario: string, clave: string): Promise<void>
  salir(): Promise<void>
}

export interface Pagina {
  comandas: Comanda[]
  /** Se pasa de vuelta para pedir la página siguiente. */
  siguiente: unknown | null
}

export interface Correccion {
  numero: number
  nota: string
  fecha: Date
  por: string
  antes: {
    lineas: Linea[]
    total: number
    medioPago: MedioPago | null
    efectivo: number | null
  }
}

export interface RepoComandas {
  observarAbiertas(alCambiar: (c: Comanda[]) => void, alFallar: AlFallar): Cancelar
  obtener(id: Id): Promise<Comanda | null>
  /** Devuelve el número. Repetirla con el mismo id no crea otra comanda. */
  crear(id: Id, lineas: Linea[], total: number, autor: Usuario, datos?: Datos): Promise<number>
  editar(id: Id, version: number, lineas: Linea[], total: number, datos?: Datos): Promise<void>
  /** Las comandas que han salido de un pedido de cliente. */
  delPedido(pedidoId: Id): Promise<Comanda[]>
  cerrar(
    id: Id,
    version: number,
    medio: MedioPago,
    comprobante: string | null,
    autor: Usuario,
    /** Solo en el pago combinado. */
    efectivo?: number,
  ): Promise<void>
  anular(id: Id, razon: string, autor: Usuario): Promise<void>
  /** Cambia una comanda cobrada dejando constancia de cómo estaba. Solo el administrador. */
  corregir(comanda: Comanda, cambio: Cambio, nota: string, autor: Usuario): Promise<void>
  correcciones(id: Id): Promise<Correccion[]>
  historial(
    estado: 'cerrada' | 'anulada',
    desde: Date,
    hasta: Date,
    cursor?: unknown,
  ): Promise<Pagina>
  cerradasEntre(desde: Date, hasta: Date): Promise<Comanda[]>
  comprobante(id: Id): Promise<string | null>
}

export interface RepoUsuarios {
  observarMeseras(alCambiar: (u: Usuario[]) => void, alFallar: AlFallar): Cancelar
  crearMesera(nombre: string, usuario: string, clave: string, permisos: Permisos): Promise<void>
  actualizar(id: Id, cambios: Partial<Pick<Usuario, 'nombre' | 'permisos' | 'activo'>>): Promise<void>
  cambiarClave(usuario: Usuario, clave: string): Promise<void>
}

export interface RepoCostos {
  listar(): Promise<RegistroCosto[]>
  registrar(costos: { clave: string; valor: number }[]): Promise<void>
}

export type UsoFoto = 'producto' | 'logo' | 'comprobante'

export interface Fotos {
  /** Comprime la imagen y la devuelve como data URL. */
  preparar(archivo: File, uso: UsoFoto): Promise<string>
}

export interface TarjetaQr {
  nombre: string
  logo: string | null
  url: string
  /** El código ya dibujado, como data URL en PNG. */
  qr: string
}

export interface Exportador {
  tarjetasQr(datos: TarjetaQr): Promise<Blob>
  pdf(informe: Informe): Promise<Blob>
  excel(informe: Informe): Promise<Blob>
}

export interface Importador {
  plantilla(): Promise<Blob>
  leer(archivo: File): Promise<Hojas>
}

export interface ServiciosOperacion {
  importador: Importador
  exportador: Exportador
  sesion: Sesion
  edicion: EdicionMenu
  comandas: RepoComandas
  usuarios: RepoUsuarios
  costos: RepoCostos
  fotos: Fotos
  listas: RepoListas
  lectorQr: LectorQr
}
