import type { ServiciosOperacion } from './aplicacion/puertos'
import { edicionMenu } from './infraestructura/edicionMenu'
import { exportador } from './infraestructura/exportador'
import { fotos } from './infraestructura/fotos'
import { importador } from './infraestructura/importador'
import { lectorQr } from './infraestructura/lectorQr'
import { repoComandas } from './infraestructura/repoComandas'
import { repoCostos } from './infraestructura/repoCostos'
import { repoListas } from './infraestructura/repoListas'
import { repoUsuarios } from './infraestructura/repoUsuarios'
import { sesion } from './infraestructura/sesion'

/** Todo lo que el cliente no necesita. Se descarga solo al entrar a /operacion. */
export const serviciosOperacion: ServiciosOperacion = {
  sesion,
  edicion: edicionMenu,
  comandas: repoComandas,
  exportador,
  importador,
  usuarios: repoUsuarios,
  costos: repoCostos,
  fotos,
  listas: repoListas,
  lectorQr,
}
