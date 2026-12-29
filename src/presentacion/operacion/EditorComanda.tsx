import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ArrowLeft, ClipboardList, Pencil, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { guardarPedido, type Pedido } from '../../aplicacion/comandas'
import {
  agregarLinea,
  contarProductos,
  mismoPedido,
  noDisponibles,
  resumenLinea,
  totalComanda,
  totalLinea,
} from '../../dominio/comanda'
import { dinero, plural } from '../../dominio/formato'
import { buscarProductos, precioDesde, seccionesDe } from '../../dominio/menu'
import { ErrorNegocio, type Linea, type Producto } from '../../dominio/modelo'
import { puede } from '../../dominio/usuarios'
import { Cantidad } from '../componentes/Cantidad'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, BotonIcono, Campo, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { Rodante } from '../componentes/Rodante'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { avisar } from './avisos'
import { useBorrador } from './borrador'
import { OpcionesProducto } from './OpcionesProducto'
import { useUsuario } from './sesion'

export function EditorComanda() {
  const { id = '' } = useParams()
  const usuario = useUsuario()
  const { comandas } = useServicios()
  const { pedido, iniciar, cargar } = useBorrador()
  const { ejecutar, error } = useAccion()
  const esNueva = id === 'nueva'
  const [abierta, setAbierta] = useState<string | null>(null)
  // Cambios que trae el cliente para una comanda que ya existe.
  const propuesta = (useLocation().state as { propuesta?: Linea[] } | null)?.propuesta

  useEffect(() => {
    if (esNueva) {
      const actual = useBorrador.getState().pedido
      if (!actual || actual.numero !== null) iniciar()
      return
    }
    void ejecutar(async () => {
      const c = await comandas.obtener(id)
      if (!c) throw new ErrorNegocio('Esa comanda no existe.')
      if (c.estado !== 'abierta')
        throw new ErrorNegocio(`La comanda ${c.numero} ya está ${c.estado}.`)
      cargar(c)
      if (propuesta) useBorrador.getState().cambiar(propuesta)
      setAbierta(id)
    })
  }, [id, esNueva, comandas, cargar, iniciar, ejecutar, propuesta])

  if (!puede(usuario, 'comandas')) return <Navigate to="/operacion" replace />
  if (error)
    return (
      <div className="space-y-4">
        <Aviso>{error}</Aviso>
        <Link to="/operacion" className="font-bold underline">
          Volver a las comandas
        </Link>
      </div>
    )
  const listo = pedido && (esNueva ? pedido.numero === null : abierta === id && pedido.id === id)
  return listo ? <Edicion key={pedido.id} pedido={pedido} /> : <Cargando />
}

function Edicion({ pedido }: { pedido: Pedido }) {
  const { menu } = useDatos()
  const ir = useNavigate()
  const { cambiar, limpiar } = useBorrador()
  const [texto, setTexto] = useState('')
  const [eligiendo, setEligiendo] = useState<{ producto: Producto; linea: Linea | null } | null>(
    null,
  )
  // Un pedido que viene del cliente se abre directo en la lista, para leérselo.
  const delCliente = useLocation().state as { revisar?: boolean; perdidas?: number } | null
  const [verPedido, setVerPedido] = useState(
    () => !!delCliente?.revisar && !window.matchMedia('(min-width: 1024px)').matches,
  )
  const { lineas, numero } = pedido
  const secciones = seccionesDe(menu, buscarProductos(menu, texto))

  const recibir = (l: Linea) => {
    cambiar(
      eligiendo?.linea ? lineas.map((x) => (x.id === l.id ? l : x)) : agregarLinea(lineas, l),
    )
    setEligiendo(null)
  }
  const editar = (linea: Linea) => {
    const producto = menu.productos.find((p) => p.id === linea.productoId)
    if (producto) setEligiendo({ producto, linea })
  }
  const panel = <PanelPedido pedido={pedido} alEditar={editar} />

  return (
    <>
      <div className="mb-3 flex items-center gap-1">
        <BotonIcono
          icono={ArrowLeft}
          nombre="Volver a las comandas"
          className="-ml-3"
          onClick={() => {
            // Una comanda nueva con productos se conserva; los cambios sin guardar de otra, no.
            if (numero !== null || lineas.length === 0) limpiar()
            void ir('/operacion')
          }}
        />
        <div className="-mb-5 flex-1">
          <Encabezado titulo={numero === null ? 'Nueva comanda' : `Comanda ${numero}`} />
        </div>
      </div>
      {!!delCliente?.perdidas && (
        <div className="mb-3">
          <Aviso>
            Algo del pedido del cliente ya no está en el menú. Confírmelo antes de guardar.
          </Aviso>
        </div>
      )}
      <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:gap-8">
        <div className="pb-20 lg:pb-0">
          <label className="relative block">
            <span className="sr-only">Buscar producto</span>
            <Search
              className="pointer-events-none absolute top-3 left-3 size-5 text-corteza"
              aria-hidden
            />
            <input
              type="search"
              className="entrada pl-10!"
              placeholder="Buscar producto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          {secciones.length === 0 && (
            <Vacio
              icono={Search}
              titulo={texto ? 'Ningún producto coincide' : 'El menú está vacío'}
            />
          )}
          {secciones.map(({ categoria, productos }) => (
            <section key={categoria.id} className="pt-5">
              <h2 className="mb-2 text-lg font-extrabold">{categoria.nombre}</h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {productos.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={p.agotado}
                      onClick={() => setEligiendo({ producto: p, linea: null })}
                      className="flex size-full min-h-20 flex-col justify-between gap-2 rounded-xl border border-linea bg-white p-3 text-left hover:border-trigo disabled:bg-transparent disabled:text-corteza"
                    >
                      <span className="leading-tight font-bold">{p.nombre}</span>
                      {p.agotado ? (
                        <span className="text-sm font-bold text-tomate">Agotado</span>
                      ) : (
                        <span className="tabular-nums">
                          {p.tamanos.length > 0 && 'Desde '}
                          {dinero(precioDesde(p))}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-6 rounded-xl border border-linea bg-white p-4">{panel}</div>
        </aside>
      </div>
      {lineas.length > 0 && (
        <m.button
          type="button"
          key={contarProductos(lineas)}
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          onClick={() => setVerPedido(true)}
          data-flotante
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex min-h-14 items-center justify-between rounded-full bg-cacao px-6 font-extrabold text-crema shadow-lg lg:hidden"
        >
          <span>Ver {plural(contarProductos(lineas), 'producto', 'productos')}</span>
          <span className="tabular-nums">{dinero(totalComanda(lineas))}</span>
        </m.button>
      )}
      <AnimatePresence>
      {verPedido && (
        <Hoja
          titulo={numero === null ? 'Pedido' : `Pedido ${numero}`}
          alCerrar={() => setVerPedido(false)}
        >
          {panel}
        </Hoja>
      )}
      </AnimatePresence>
      <AnimatePresence>
      {eligiendo && (
        <OpcionesProducto
          key={eligiendo.linea?.id ?? eligiendo.producto.id}
          {...eligiendo}
          alListo={recibir}
          alCerrar={() => setEligiendo(null)}
        />
      )}
      </AnimatePresence>
    </>
  )
}

function PanelPedido({ pedido, alEditar }: { pedido: Pedido; alEditar: (l: Linea) => void }) {
  const { menu } = useDatos()
  const { comandas } = useServicios()
  const usuario = useUsuario()
  const ir = useNavigate()
  const { cambiar, limpiar, nombrar } = useBorrador()
  const { ejecutar, ocupado, error } = useAccion()
  const { lineas, numero, guardadas, referencia, referenciaGuardada } = pedido
  const sinCambios =
    numero !== null && referencia === referenciaGuardada && mismoPedido(lineas, guardadas)
  const faltan = noDisponibles(lineas, guardadas, menu)

  if (lineas.length === 0)
    return (
      <Vacio icono={ClipboardList} titulo="Pedido vacío">
        {numero === null
          ? 'Toque un producto para agregarlo.'
          : 'Agregue un producto, o vuelva y anule la comanda.'}
      </Vacio>
    )

  return (
    <>
      <ul className="divide-y divide-linea">
        <AnimatePresence initial={false}>
        {lineas.map((l) => (
          <m.li
            key={l.id}
            layout
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            className="py-3 first:pt-0"
          >
            <div className="flex justify-between gap-3">
              <p className="font-bold">{resumenLinea(l)}</p>
              <span className="tabular-nums">{dinero(totalLinea(l))}</span>
            </div>
            {l.adiciones.length > 0 && (
              <p className="text-sm">Con {l.adiciones.map((a) => a.nombre).join(', ')}</p>
            )}
            {l.nota && <p className="text-sm text-corteza">Nota: {l.nota}</p>}
            <div className="mt-2 flex items-center">
              <Cantidad
                valor={l.cantidad}
                minimo={1}
                alCambiar={(cantidad) =>
                  cambiar(lineas.map((x) => (x.id === l.id ? { ...x, cantidad } : x)))
                }
              />
              <span className="flex-1" />
              {menu.productos.some((p) => p.id === l.productoId) && (
                <BotonIcono
                  icono={Pencil}
                  nombre={`Editar ${l.nombre}`}
                  onClick={() => alEditar(l)}
                />
              )}
              <BotonIcono
                icono={Trash2}
                nombre={`Quitar ${l.nombre}`}
                onClick={() => cambiar(lineas.filter((x) => x.id !== l.id))}
              />
            </div>
          </m.li>
        ))}
        </AnimatePresence>
      </ul>
      <div className="mt-2 flex items-baseline justify-between border-t-2 border-cacao pt-3 text-2xl font-extrabold">
        <span>Total</span>
        <Rodante valor={totalComanda(lineas)} />
      </div>
      <div className="mt-4 space-y-2">
        <Campo etiqueta="Para quién es (opcional)">
          <input
            className="entrada"
            maxLength={60}
            placeholder="Mesa 4, joven de gorra..."
            value={referencia ?? ''}
            onChange={(e) => nombrar(e.target.value)}
          />
        </Campo>
        {!error && faltan.length > 0 && <Aviso>Agotado: {faltan.join(', ')}.</Aviso>}
        <Aviso>{error}</Aviso>
        <Boton
          className="w-full"
          ocupado={ocupado}
          disabled={sinCambios}
          onClick={async () => {
            const guardada = await ejecutar(async () => {
              const n = await guardarPedido(comandas, pedido, menu, usuario)
              avisar(`Comanda ${n} guardada`)
            })
            if (guardada) {
              limpiar()
              void ir('/operacion')
            }
          }}
        >
          {numero === null ? 'Guardar comanda' : sinCambios ? 'Sin cambios' : 'Guardar cambios'}
        </Boton>
        {numero === null && (
          <Boton
            variante="suave"
            className="w-full"
            disabled={ocupado}
            onClick={() => {
              limpiar()
              void ir('/operacion')
            }}
          >
            Descartar pedido
          </Boton>
        )}
      </div>
    </>
  )
}
