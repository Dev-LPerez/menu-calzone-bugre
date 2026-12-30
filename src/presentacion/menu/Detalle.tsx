import { Check, X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { dinero } from '../../dominio/formato'
import { NOTA_MAXIMA, type Eleccion } from '../../dominio/lista'
import { adicionesDe, precioElegido, rebajar, sonTamanos } from '../../dominio/menu'
import type { Menu, Producto } from '../../dominio/modelo'
import { Cantidad } from '../componentes/Cantidad'
import { Foto } from '../componentes/Foto'
import { BotonIcono } from '../componentes/ui'
import { conMovimiento, useAnimacion } from './animacion'
import { useMiPedido } from './estadoPedido'
import { Precio } from './Precio'

const OPCION =
  'relative flex min-h-13 items-center justify-between gap-3 rounded-full border-2 border-linea px-5 has-checked:border-cacao has-checked:bg-trigo has-focus-visible:outline-3 has-focus-visible:outline-corteza'

/** Recorte que coincide con la fila de la que nace el detalle. */
const desdeFila = (panel: HTMLElement, fila: DOMRect) => {
  const p = panel.getBoundingClientRect()
  const arriba = Math.min(Math.max(fila.top - p.top, 0), Math.max(p.height - 80, 0))
  const abajo = Math.min(Math.max(p.bottom - fila.bottom, 0), Math.max(p.height - arriba - 80, 0))
  return `inset(${arriba}px 12px ${abajo}px 12px round 24px)`
}

export function Detalle({
  producto: p,
  menu,
  origen,
  previa,
  alCerrar,
}: {
  producto: Producto
  menu: Menu
  origen: DOMRect
  /** Lo que ya estaba en el pedido, si se está cambiando. */
  previa?: Eleccion
  alCerrar: () => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const asa = useRef<HTMLDivElement>(null)
  const cerrando = useRef(false)
  const idTitulo = useId()
  const [tamanoId, setTamanoId] = useState(previa?.tamanoId ?? p.tamanos[0]?.id ?? null)
  const [elegidas, setElegidas] = useState<string[]>(previa?.adiciones ?? [])
  const [cantidad, setCantidad] = useState(previa?.cantidad ?? 1)
  const [nota, setNota] = useState(previa?.nota ?? '')
  const { agregar, cambiar, elecciones } = useMiPedido()
  const adiciones = adicionesDe(p, menu)
  const total = precioElegido(p, tamanoId, adiciones, elegidas)

  useLayoutEffect(() => {
    const d = dialogo.current!
    if (!d.open) d.showModal()
  }, [])

  const motor = useAnimacion(({ gsap, Draggable }, aTiempo) => {
    const hoja = panel.current!
    if (aTiempo && conMovimiento()) {
      gsap.fromTo(
        hoja,
        { clipPath: desdeFila(hoja, origen) },
        {
          clipPath: 'inset(0px 0px 0px 0px round 24px)',
          duration: 0.55,
          ease: 'expo.out',
          clearProps: 'clipPath',
        },
      )
      const partes = gsap.utils.toArray('[data-parte]')
      if (partes.length)
        gsap.from(partes, {
          opacity: 0,
          y: 16,
          duration: 0.4,
          stagger: 0.05,
          delay: 0.08,
          clearProps: 'all',
        })
    }
    Draggable.create(hoja, {
      type: 'y',
      trigger: asa.current,
      bounds: { minY: 0, maxY: window.innerHeight },
      onDragEnd() {
        if (this.y > 110) cerrar()
        else gsap.to(hoja, { y: 0, duration: 0.3, ease: 'power3.out' })
      },
    })
  }, dialogo)

  function cerrar() {
    if (cerrando.current) return
    cerrando.current = true
    const terminar = () => {
      dialogo.current?.close()
      alCerrar()
    }
    if (!motor || !conMovimiento()) return terminar()
    motor.gsap.to(panel.current, {
      y: panel.current!.offsetHeight,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: terminar,
    })
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault()
        cerrar()
      }}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      className="m-0 mt-auto max-h-[94dvh] w-full max-w-none overflow-visible bg-transparent p-0 backdrop:bg-cacao-hondo/70 sm:m-auto sm:max-w-md"
    >
      <div
        ref={panel}
        className="flex max-h-[94dvh] flex-col overflow-clip rounded-t-3xl bg-crema text-cacao sm:rounded-3xl"
      >
        <div ref={asa} className="madera touch-none px-6 pt-3 pb-6 text-crema">
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-trigo sm:invisible" aria-hidden />
          <div className="flex items-start justify-between gap-3">
            <h2 id={idTitulo} className="font-letrero text-4xl leading-none font-bold text-balance">
              {p.nombre}
            </h2>
            <BotonIcono
              icono={X}
              nombre="Cerrar"
              onClick={cerrar}
              className="-mr-3 hover:bg-white/15!"
            />
          </div>
          {p.descripcion && <p data-sobra className="mt-2 text-trigo-claro">{p.descripcion}</p>}
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-6">
          {!!p.fotoVersion && (
            <div data-parte>
              <Foto producto={p} className="aspect-[4/3] w-full rounded-2xl" />
            </div>
          )}
          {p.tamanos.length > 0 && (
            <fieldset data-parte className="space-y-2">
              <legend className="mb-2 text-lg font-extrabold">
                {sonTamanos(p) ? 'Tamaño' : 'Opción'}
              </legend>
              {p.tamanos.map((t) => (
                <label key={t.id} className={OPCION}>
                  <input
                    type="radio"
                    name="tamano"
                    className="sr-only"
                    checked={t.id === tamanoId}
                    onChange={() => setTamanoId(t.id)}
                  />
                  <span className="font-bold">{t.nombre}</span>
                  <span className="text-right tabular-nums">
                    {!!p.descuento && (
                      <s className="mr-2 text-sm text-corteza">{dinero(t.precio)}</s>
                    )}
                    <span className="font-extrabold">{dinero(rebajar(t.precio, p))}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {adiciones.length > 0 && (
            <fieldset data-parte className="space-y-2">
              <legend className="mb-2 text-lg font-extrabold">Adiciones</legend>
              {adiciones.map((a) => (
                <label key={a.id} className={`group ${OPCION}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={elegidas.includes(a.id)}
                    onChange={(e) =>
                      setElegidas(
                        e.target.checked
                          ? [...elegidas, a.id]
                          : elegidas.filter((id) => id !== a.id),
                      )
                    }
                  />
                  <span className="flex items-center gap-2 font-bold">
                    <Check
                      className="size-5 w-0 transition-[width] group-has-checked:w-5"
                      aria-hidden
                    />
                    {a.nombre}
                  </span>
                  <span className="tabular-nums">+ {dinero(a.precio)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {!p.agotado && (
            <label data-parte className="block">
              <span className="mb-2 block text-lg font-extrabold">Nota</span>
              <input
                className="entrada"
                maxLength={NOTA_MAXIMA}
                placeholder="Sin cebolla"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
              />
            </label>
          )}
        </div>

        <div className="border-t border-linea px-6 py-4">
          {!!p.descuento && !p.agotado && (
            <p className="mb-2 text-center font-extrabold text-tomate">
              Descuento del {p.descuento} %
            </p>
          )}
          {p.agotado ? (
            <p className="text-center text-lg font-extrabold text-tomate">Agotado por ahora</p>
          ) : (
            <div className="flex items-center gap-3">
              <Cantidad valor={cantidad} minimo={1} alCambiar={setCantidad} />
              <button
                type="button"
                onClick={() => {
                  const eleccion = {
                    productoId: p.id,
                    tamanoId,
                    adiciones: elegidas,
                    cantidad,
                    nota: nota.trim(),
                  }
                  if (previa)
                    cambiar(
                      elecciones.map((e) =>
                        e.id === previa.id ? { ...eleccion, id: previa.id } : e,
                      ),
                    )
                  else agregar(eleccion)
                  cerrar()
                }}
                className="flex min-h-14 flex-1 items-center justify-between gap-3 rounded-full bg-cacao px-5 font-extrabold text-crema transition-transform active:scale-[0.97]"
              >
                <span>{previa ? 'Actualizar' : 'Agregar'}</span>
                <Precio valor={total * cantidad} className="text-2xl text-trigo" />
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
