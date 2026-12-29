import { ArrowLeft, ChevronDown, Pencil, Trash2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { contarProductos, resumenLinea, totalComanda, totalLinea } from '../../dominio/comanda'
import { dinero, plural } from '../../dominio/formato'
import {
  codificarLista,
  enlaceDePedido,
  lineaDeEleccion,
  vencida,
  type Eleccion,
} from '../../dominio/lista'
import type { Pagada } from '../../aplicacion/puertos'
import type { Linea, Menu } from '../../dominio/modelo'
import { Cantidad } from '../componentes/Cantidad'
import { DetalleLineas } from '../componentes/DetalleLineas'
import { Boton, BotonIcono } from '../componentes/ui'
import { useCompartir } from '../contexto'
import { useConexion } from '../ganchos'
import { useMiPedido } from './estadoPedido'
import { Precio } from './Precio'

/** Las elecciones del cliente con los precios de hoy. */
export function lineasDelPedido(menu: Menu) {
  return useMiPedido
    .getState()
    .elecciones.map((e) => ({ eleccion: e, linea: lineaDeEleccion(e, menu) }))
}

const agotada = (l: Linea, menu: Menu) =>
  menu.productos.find((p) => p.id === l.productoId)?.agotado !== false

/** Barra fija con lo que lleva el cliente. */
export function BarraPedido({ menu, alAbrir }: { menu: Menu; alAbrir: () => void }) {
  const pendientes = useMiPedido((s) => s.elecciones.length)
  const pagadas = useMiPedido((s) => s.pagadas)
  const lineas = lineasDelPedido(menu).flatMap(({ linea }) =>
    linea && !agotada(linea, menu) ? [linea] : [],
  )
  if (!pendientes && !pagadas.length) return null
  const cuantos = contarProductos(lineas)
  const pagado = pagadas.reduce((suma, p) => suma + p.total, 0)
  return (
    <button
      key={cuantos}
      type="button"
      onClick={alAbrir}
      className="asoma fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex min-h-16 max-w-md items-center justify-between gap-3 rounded-full border-2 border-trigo bg-cacao-hondo px-6 text-crema shadow-xl"
    >
      <span className="text-left leading-tight">
        <span className="block text-lg font-extrabold">Ver mi pedido</span>
        <span className="text-sm text-trigo-claro">
          {pendientes ? plural(cuantos, 'producto', 'productos') : 'Ya pagado'}
        </span>
      </span>
      <Precio
        valor={pendientes ? totalComanda(lineas) : pagado}
        className="text-2xl font-extrabold text-trigo"
      />
    </button>
  )
}

export function MiPedido({
  menu,
  alCerrar,
  alEditar,
}: {
  menu: Menu
  alCerrar: () => void
  alEditar: (e: Eleccion, origen: DOMRect) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { elecciones, cambiar, registro, pagadas, borrarPagadas } = useMiPedido()
  const [pidioMostrar, setMostrando] = useState(false)
  // Si se cobra mientras se muestra, ya no queda nada que mostrar.
  const mostrando = pidioMostrar && elecciones.length > 0
  const filas = lineasDelPedido(menu)
  const validas = filas.filter(({ linea }) => linea && !agotada(linea, menu))
  const lineas = validas.map(({ linea }) => linea!)

  useLayoutEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="mi-pedido"
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
      onClick={(e) => e.target === e.currentTarget && alCerrar()}
      className="m-0 mt-auto max-h-[94dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-crema p-0 text-cacao backdrop:bg-cacao-hondo/70 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="flex max-h-[94dvh] flex-col">
        <header className="madera flex items-center gap-2 px-4 py-3 text-crema">
          {mostrando && (
            <BotonIcono
              icono={ArrowLeft}
              nombre="Volver a mi pedido"
              onClick={() => setMostrando(false)}
              className="hover:bg-white/15!"
            />
          )}
          <h2 id="mi-pedido" className="flex-1 px-2 font-letrero text-4xl leading-none font-bold">
            Mi pedido
          </h2>
          <BotonIcono icono={X} nombre="Cerrar" onClick={alCerrar} className="hover:bg-white/15!" />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-2">
          {!elecciones.length && (
            <p className="py-10 text-center">
              {pagadas.length ? 'No tiene nada por pagar.' : 'Su pedido está vacío.'}
            </p>
          )}
          {mostrando ? (
            <ParaLaMesera lineas={lineas} />
          ) : (
            <ul className="divide-y divide-linea">
              {filas.map(({ eleccion: e, linea: l }) => (
                <li key={e.id} className="py-4">
                  <div className="flex justify-between gap-3 text-lg font-extrabold">
                    <p className={l && !agotada(l, menu) ? '' : 'opacity-55'}>
                      {l
                        ? `${l.nombre}${l.tamano ? ` (${l.tamano.nombre})` : ''}`
                        : 'Un producto que ya no está en el menú'}
                    </p>
                    {l && <span className="tabular-nums">{dinero(totalLinea(l))}</span>}
                  </div>
                  {!!l?.adiciones.length && <p>Con {l.adiciones.map((a) => a.nombre).join(', ')}</p>}
                  {e.nota && <p className="text-corteza">Nota: {e.nota}</p>}
                  {l && agotada(l, menu) && (
                    <p className="font-bold text-tomate">Agotado por ahora. No suma al total.</p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <Cantidad
                      valor={e.cantidad}
                      minimo={1}
                      alCambiar={(cantidad) =>
                        cambiar(elecciones.map((x) => (x.id === e.id ? { ...x, cantidad } : x)))
                      }
                    />
                    <div className="flex">
                      {l && (
                        <BotonIcono
                          icono={Pencil}
                          nombre={`Editar ${l.nombre}`}
                          onClick={(ev) => alEditar(e, ev.currentTarget.getBoundingClientRect())}
                        />
                      )}
                      <BotonIcono
                        icono={Trash2}
                        nombre={`Quitar ${l?.nombre ?? 'producto'}`}
                        onClick={() => cambiar(elecciones.filter((x) => x.id !== e.id))}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!mostrando && pagadas.map((p) => <YaPagado key={p.numero} pagada={p} />)}
          {!mostrando && pagadas.length > 0 && (
            <button
              type="button"
              className="mb-2 min-h-11 w-full font-bold text-corteza underline"
              onClick={borrarPagadas}
            >
              Borrar lo ya pagado
            </button>
          )}
        </div>

        {elecciones.length > 0 && (
          <footer className="space-y-3 border-t border-linea px-6 py-4">
            <div className="flex items-baseline justify-between text-2xl font-extrabold">
              <span>{pagadas.length ? 'Por pagar' : 'Total'}</span>
              <Precio valor={totalComanda(lineas)} className="text-3xl" />
            </div>
            {!mostrando && (
              <>
                <Boton
                  className="min-h-13 w-full text-lg"
                  disabled={!lineas.length}
                  onClick={() => {
                    useMiPedido.setState({ mostrado: true })
                    setMostrando(true)
                  }}
                >
                  Mostrar a la mesera
                </Boton>
                <button
                  type="button"
                  className="min-h-11 w-full font-bold text-corteza underline"
                  onClick={() => cambiar([])}
                >
                  Vaciar mi pedido
                </button>
              </>
            )}
            <p className="text-center text-sm text-corteza">
              {registro
                ? `Registrado en la comanda ${registro.numero}. Si cambia algo, muéstrelo otra vez.`
                : 'Su pedido queda hecho cuando la mesera lo tome.'}
            </p>
          </footer>
        )}
      </div>
    </dialog>
  )
}

/** Lo cobrado queda aparte y cerrado, por si quiere revisarlo. */
function YaPagado({ pagada }: { pagada: Pagada }) {
  return (
    <details className="group my-3 rounded-xl border border-linea bg-white">
      <summary className="flex min-h-14 list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
        <span className="flex-1 font-extrabold">Ya pagado (comanda {pagada.numero})</span>
        <span className="font-extrabold text-corteza tabular-nums">{dinero(pagada.total)}</span>
        <ChevronDown
          className="size-5 shrink-0 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="border-t border-linea p-4">
        <DetalleLineas lineas={pagada.lineas} />
      </div>
    </details>
  )
}

/** Letra grande, QR y código. El QR lleva el pedido dentro y no necesita internet. */
function ParaLaMesera({ lineas }: { lineas: Linea[] }) {
  const compartir = useCompartir()
  const conectado = useConexion()
  const { elecciones, compartida, pedidoId } = useMiPedido()
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    useMiPedido.setState({ mostradas: elecciones })
  }, [elecciones])
  const datos = codificarLista(elecciones, pedidoId)
  const vigente =
    compartida?.datos === datos && !vencida(compartida.cuando, Date.now())
      ? compartida.codigo
      : null

  useEffect(() => {
    if (vigente || !conectado) return
    let visible = true
    compartir.publicar(datos).then(
      (codigo) => useMiPedido.setState({ compartida: { datos, codigo, cuando: Date.now() } }),
      () => visible && setFallo(true),
    )
    return () => {
      visible = false
    }
  }, [datos, vigente, conectado, compartir])

  return (
    <div className="space-y-5 py-3">
      <div className="flex flex-col items-center gap-3 text-center">
        <QRCodeSVG
          value={enlaceDePedido(window.location.origin, datos)}
          size={232}
          marginSize={2}
          title="Código QR con su pedido"
          className="h-auto max-w-full rounded-xl bg-white"
        />
        {vigente ? (
          <p className="leading-tight">
            o dígale el código
            <span className="block text-6xl font-extrabold tracking-widest tabular-nums">
              {vigente}
            </span>
          </p>
        ) : (
          <p className="text-corteza">
            {!conectado || fallo
              ? 'Sin código por ahora. La mesera puede escanear el QR o leer la lista.'
              : 'Pidiendo un código...'}
          </p>
        )}
      </div>
      <ul className="divide-y divide-linea border-t border-linea">
        {lineas.map((l) => (
          <li key={l.id} className="py-2 text-xl font-extrabold">
            {resumenLinea(l)}
            {(l.adiciones.length > 0 || l.nota) && (
              <span className="block text-base font-normal">
                {[...l.adiciones.map((a) => `con ${a.nombre}`), l.nota].filter(Boolean).join(', ')}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
