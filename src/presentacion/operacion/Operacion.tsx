import {
  ChartNoAxesColumn,
  ClipboardList,
  Coins,
  Ellipsis,
  History,
  LogOut,
  Settings,
  Store,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import { domMax, LazyMotion, MotionConfig } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { SinConexion } from '../componentes/SinConexion'
import { Aviso, Boton, Encabezado } from '../componentes/ui'
import { ContextoDatos, useDatos, useLectura, useServicios } from '../contexto'
import { useAccion, useObservado } from '../ganchos'
import { Avisos } from './avisos'
import { useBorrador } from './borrador'
import { Comandas } from './Comandas'
import { Configuracion } from './Configuracion'
import { Costos } from './Costos'
import { EditorComanda } from './EditorComanda'
import { Entrar } from './Entrar'
import { Esperando } from './Esperando'
import { Equipo } from './Equipo'
import { Historial } from './Historial'
import { MenuOperacion } from './MenuOperacion'
import { NegocioYQr } from './NegocioYQr'
import { Recibir } from './Recibir'
import { Reportes } from './Reportes'
import { useSesion, useUsuario } from './sesion'

interface Enlace {
  a: string
  nombre: string
  icono: LucideIcon
}

const COMANDAS: Enlace = { a: '/operacion', nombre: 'Comandas', icono: ClipboardList }
const MENU: Enlace = { a: '/operacion/menu', nombre: 'Menú', icono: Utensils }
const HISTORIAL: Enlace = { a: '/operacion/historial', nombre: 'Historial', icono: History }
const REPORTES: Enlace = { a: '/operacion/reportes', nombre: 'Reportes', icono: ChartNoAxesColumn }
const SECUNDARIOS: Enlace[] = [
  { a: '/operacion/costos', nombre: 'Costos', icono: Coins },
  { a: '/operacion/equipo', nombre: 'Equipo', icono: Users },
  { a: '/operacion/negocio', nombre: 'Negocio y QR', icono: Store },
  { a: '/operacion/configuracion', nombre: 'Configuración', icono: Settings },
]

export function Operacion() {
  // Quien pide menos movimiento en su equipo ve los cambios directos.
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Sesionada />
      </MotionConfig>
    </LazyMotion>
  )
}

function Sesionada() {
  const servicios = useServicios()
  const lectura = useLectura()
  const sesion = useSesion((s) => s.sesion)
  const negocio = useObservado(lectura.observarNegocio)
  const menu = useObservado(lectura.observarMenu)

  useEffect(
    () => servicios.sesion.observar((sesion) => useSesion.setState({ sesion })),
    [servicios],
  )
  // Un pedido a medias no pasa a la siguiente persona que entre en este equipo.
  useEffect(() => {
    if (sesion.tipo === 'fuera') useBorrador.getState().limpiar()
  }, [sesion.tipo])
  useEffect(() => {
    document.title = ['Operación', negocio.dato?.nombre].filter(Boolean).join(' - ')
  }, [negocio.dato])

  if (sesion.tipo === 'cargando') return <Esperando />
  if (sesion.tipo === 'fuera')
    return <Entrar negocio={negocio.dato ?? null} motivo={sesion.motivo} />
  if (menu.error)
    return (
      <div className="p-4">
        <Aviso>{menu.error}</Aviso>
      </div>
    )
  if (!menu.dato) return <Esperando />

  return (
    <ContextoDatos value={{ menu: menu.dato, negocio: negocio.dato ?? null }}>
      <SinConexion>Sin conexión. No se puede guardar ni cobrar.</SinConexion>
      <Armazon />
      <Avisos />
    </ContextoDatos>
  )
}

function Armazon() {
  const esAdmin = useUsuario().rol === 'admin'
  const { pathname } = useLocation()
  return (
    <div className="lg:flex">
      <Barra />
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 pt-5 pb-28 lg:px-8 lg:pb-10">
        {/* Solo opacidad: un desplazamiento movería los botones fijos de la pantalla. */}
        <m.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22 }}
        >
        <Routes>
          <Route index element={<Comandas />} />
          <Route path="comanda/:id" element={<EditorComanda />} />
          <Route path="recibir" element={<Recibir />} />
          <Route path="menu" element={<MenuOperacion />} />
          <Route path="mas" element={<Mas />} />
          <Route path="historial" element={<Historial />} />
          {esAdmin && (
            <>
              <Route path="reportes" element={<Reportes />} />
              <Route path="costos" element={<Costos />} />
              <Route path="equipo" element={<Equipo />} />
              <Route path="negocio" element={<NegocioYQr />} />
              <Route path="configuracion" element={<Configuracion />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/operacion" replace />} />
        </Routes>
        </m.div>
      </main>
    </div>
  )
}

function Barra() {
  const { negocio } = useDatos()
  const usuario = useUsuario()
  const { pathname } = useLocation()
  const principales =
    usuario.rol === 'admin' ? [COMANDAS, HISTORIAL, REPORTES, MENU] : [COMANDAS, HISTORIAL, MENU]
  const enCelular = [
    ...principales,
    { a: '/operacion/mas', nombre: usuario.rol === 'admin' ? 'Más' : 'Mi cuenta', icono: Ellipsis },
  ]
  return (
    <>
      <nav
        aria-label="Principal"
        className="no-imprimir fixed inset-x-0 bottom-0 z-20 flex border-t border-linea bg-crema pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {enCelular.map(({ a, nombre, icono: Icono }) => (
          <NavLink
            key={a}
            to={a}
            end={a === '/operacion'}
            className="group flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold text-corteza aria-[current=page]:text-cacao"
          >
            <span className="relative rounded-full px-4 py-1">
              {(a === '/operacion' ? pathname === a : pathname.startsWith(a)) && (
                <m.span layoutId="marca-barra" className="absolute inset-0 rounded-full bg-trigo" />
              )}
              <Icono className="relative size-5" aria-hidden />
            </span>
            {nombre}
          </NavLink>
        ))}
      </nav>
      <nav
        aria-label="Principal"
        className="no-imprimir madera sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 p-4 text-crema lg:flex"
      >
        <div className="mb-5 flex items-center gap-3 px-2 pt-2">
          {negocio?.logo && (
            <img src={negocio.logo} alt="" className="sello size-11 object-cover" />
          )}
          <span className="font-letrero text-2xl leading-tight font-bold">
            {negocio?.nombre || 'Operación'}
          </span>
        </div>
        {[...principales, ...(usuario.rol === 'admin' ? SECUNDARIOS : [])].map(
          ({ a, nombre, icono: Icono }) => (
            <NavLink
              key={a}
              to={a}
              end={a === '/operacion'}
              className="flex min-h-11 items-center gap-3 rounded-full px-4 font-bold hover:bg-white/10 aria-[current=page]:bg-trigo aria-[current=page]:text-cacao"
            >
              <Icono className="size-5" aria-hidden />
              {nombre}
            </NavLink>
          ),
        )}
        <div className="mt-auto border-t border-white/20 pt-3">
          <p className="px-4 pb-1 font-bold">{usuario.nombre}</p>
          <Salir className="w-full justify-start! px-4 hover:bg-white/10" />
        </div>
      </nav>
    </>
  )
}

function Salir({ className }: { className?: string }) {
  const { sesion } = useServicios()
  const { ejecutar, ocupado } = useAccion()
  return (
    <Boton
      variante="suave"
      icono={LogOut}
      ocupado={ocupado}
      onClick={() => ejecutar(sesion.salir)}
      className={className}
    >
      Cerrar sesión
    </Boton>
  )
}

function Mas() {
  const usuario = useUsuario()
  return (
    <>
      <Encabezado titulo={usuario.nombre} />
      {usuario.rol === 'admin' && (
        <ul className="mb-6 divide-y divide-linea border-y border-linea">
          {SECUNDARIOS.map(({ a, nombre, icono: Icono }) => (
            <li key={a}>
              <NavLink to={a} className="flex min-h-14 items-center gap-3 text-lg font-bold">
                <Icono className="size-6 text-corteza" aria-hidden />
                {nombre}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
      <Salir className="border border-[#b99b74]" />
    </>
  )
}
