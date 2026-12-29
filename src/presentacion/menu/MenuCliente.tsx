import { ArrowDown, Utensils, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dinero } from '../../dominio/formato'
import { precioDesde, precioLista, seccionesDe, type Seccion } from '../../dominio/menu'
import type { Negocio, Producto } from '../../dominio/modelo'
import { Foto } from '../componentes/Foto'
import { SinConexion } from '../componentes/SinConexion'
import { Cargando, Vacio } from '../componentes/ui'
import { useLectura } from '../contexto'
import { useConexion, useObservado } from '../ganchos'
import { conMovimiento, useAnimacion } from './animacion'
import { Detalle } from './Detalle'
import { BarraPedido, MiPedido } from './MiPedido'
import { useMiPedido } from './estadoPedido'
import { Pie } from './Pie'
import { Registrado } from './Registrado'

/** Cada categoría cambia de ambiente: masa, horno y corteza. */
const TONOS = ['tono-crema', 'tono-cacao', 'tono-trigo']

type Abrir = (id: string, origen: DOMRect) => void

export function MenuCliente() {
  const lectura = useLectura()
  const conectado = useConexion()
  const negocio = useObservado(lectura.observarNegocio)
  const { dato: menu, error } = useObservado(lectura.observarMenu)
  const secciones = menu ? conRecomendados(seccionesDe(menu), menu.productos) : []
  const [abierto, setAbierto] = useState<{
    id: string
    origen: DOMRect
    eleccionId?: string
  } | null>(null)
  const producto = menu?.productos.find((p) => p.id === abierto?.id)
  const previa = useMiPedido((s) => s.elecciones.find((e) => e.id === abierto?.eleccionId))
  const nombre = negocio.dato?.nombre
  const [verPedido, setVerPedido] = useState(false)
  const conPedido = useMiPedido((s) => s.elecciones.length > 0)

  useEffect(() => {
    if (nombre) document.title = nombre
  }, [nombre])

  // La entrada espera al nombre para no mostrar uno provisional.
  const listo = !!menu && (negocio.dato !== undefined || !!negocio.error)

  return (
    <>
      <SinConexion>Sin conexión. Los precios pueden haber cambiado.</SinConexion>
      {!listo && !error && <Cargando />}
      {(error || (listo && !secciones.length && !conectado)) && (
        <Vacio icono={WifiOff} titulo="No se pudo cargar el menú">
          Revise su conexión y vuelva a abrir la página.
        </Vacio>
      )}
      {listo && !error && (
        <>
          <Portada negocio={negocio.dato ?? null} secciones={secciones} />
          {!secciones.length && conectado && (
            <Vacio icono={Utensils} titulo="El menú estará aquí muy pronto" />
          )}
          {secciones.length > 0 && (
            <Carta secciones={secciones} alAbrir={(id, origen) => setAbierto({ id, origen })} />
          )}
          <Pie negocio={negocio.dato ?? null} />
          {/* Deja sitio para que la barra no tape el último producto. */}
          {conPedido && <div className="relative z-10 h-24 bg-cacao-hondo" />}
          {menu && <BarraPedido menu={menu} alAbrir={() => setVerPedido(true)} />}
        </>
      )}
      {menu && verPedido && (
        <MiPedido
          menu={menu}
          alCerrar={() => setVerPedido(false)}
          alEditar={(e, origen) => setAbierto({ id: e.productoId, origen, eleccionId: e.id })}
        />
      )}
      {menu && abierto && producto && (
        <Detalle
          key={abierto.eleccionId ?? producto.id}
          previa={previa}
          producto={producto}
          menu={menu}
          origen={abierto.origen}
          alCerrar={() => setAbierto(null)}
        />
      )}
      <Registrado />
    </>
  )
}

/** Lo que el negocio destaca va primero, además de estar en su categoría. */
const conRecomendados = (secciones: Seccion[], productos: Producto[]): Seccion[] => {
  const destacados = productos.filter((p) => p.recomendado && !p.agotado)
  return destacados.length
    ? [
        {
          categoria: { id: 'recomendados', nombre: 'La casa recomienda', orden: -1 },
          productos: destacados,
        },
        ...secciones,
      ]
    : secciones
}

const irA = (id: string) =>
  document
    .getElementById(`c-${id}`)
    ?.scrollIntoView({ behavior: conMovimiento() ? 'smooth' : 'auto' })

/** El letrero del local. Se queda quieto mientras la carta sube y lo cubre. */
function Portada({ negocio, secciones }: { negocio: Negocio | null; secciones: Seccion[] }) {
  const ref = useRef<HTMLElement>(null)
  const nombre = negocio?.nombre || 'Menú'

  useAnimacion(({ gsap }) => {
    if (!conMovimiento()) return
    gsap.to('[data-letrero]', {
      scale: 0.86,
      opacity: 0.15,
      yPercent: -8,
      ease: 'none',
      scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
    })
  }, ref)

  // El nombre entra letra por letra; cada palabra se mantiene entera.
  let letra = 0
  const palabras = nombre.split(' ').map((palabra) => [...palabra].map((c) => ({ c, i: letra++ })))
  const despues = (n: number) => ({ animationDelay: `${120 + letra * 22 + n * 70}ms` })

  return (
    <header
      ref={ref}
      className="madera sticky top-0 flex min-h-svh flex-col overflow-hidden text-crema"
    >
      <div data-letrero className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 pt-10 pb-10">
        {negocio?.logo && (
          <img
            src={negocio.logo}
            alt=""
            className="asoma sello mb-6 size-24 self-start object-cover"
          />
        )}
        <h1
          key={nombre}
          aria-label={nombre}
          className="my-auto pb-8 font-letrero text-[clamp(4.2rem,21vw,10rem)] leading-[0.92] font-bold text-balance"
        >
          {palabras.map((palabra, n) => (
            <span key={n} aria-hidden>
              {n > 0 && ' '}
              <span className="inline-block whitespace-nowrap">
                {palabra.map(({ c, i }) => (
                  <span key={i} className="letra" style={{ animationDelay: `${i * 28}ms` }}>
                    {c}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </h1>
        {secciones.length > 0 && (
          <nav aria-label="Ir a una categoría">
            {secciones.map(({ categoria }, n) => (
              <button
                key={categoria.id}
                style={despues(n)}
                type="button"
                onClick={() => irA(categoria.id)}
                className="asoma flex min-h-13 w-full items-center justify-between gap-4 text-left text-3xl font-extrabold text-trigo-claro hover:text-trigo"
              >
                {categoria.nombre}
                <ArrowDown className="size-6 shrink-0 text-trigo" aria-hidden />
              </button>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}

function Carta({ secciones, alAbrir }: { secciones: Seccion[]; alAbrir: Abrir }) {
  const ref = useRef<HTMLElement>(null)
  // Un cambio de precio no repite las entradas; solo un producto nuevo o quitado.
  const ids = secciones.flatMap((s) => s.productos.map((p) => s.categoria.id + p.id)).join()

  useAnimacion(
    ({ gsap, ScrollTrigger }) => {
      if (!conMovimiento()) return
      // Solo se esconde lo que todavía no se ve.
      const porVer = gsap.utils
        .toArray<HTMLElement>('[data-plato]')
        .filter((plato) => plato.getBoundingClientRect().top > window.innerHeight)
      if (porVer.length) {
        gsap.set(porVer, { opacity: 0, y: 28 })
        ScrollTrigger.batch(porVer, {
          start: 'top 92%',
          once: true,
          onEnter: (platos) =>
            gsap.to(platos, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.08 }),
        })
      }
      gsap.utils.toArray<HTMLElement>('[data-titulo]').forEach((titulo) =>
        gsap.from(titulo, {
          scale: 1.45,
          transformOrigin: 'left bottom',
          ease: 'none',
          scrollTrigger: { trigger: titulo, start: 'top 95%', end: 'top 45%', scrub: true },
        }),
      )
      ScrollTrigger.refresh()
    },
    ref,
    [ids],
  )

  return (
    <main ref={ref} className="relative z-10">
      <Indice secciones={secciones} />
      {secciones.map(({ categoria, productos }, i) => (
        <section
          key={categoria.id}
          id={`c-${categoria.id}`}
          aria-labelledby={`t-${categoria.id}`}
          className={`${i ? 'borde-repulgue' : ''} ${TONOS[i % TONOS.length]} scroll-mt-15 bg-(--fondo) text-(--texto) ${i === secciones.length - 1 ? 'min-h-[80svh] pb-24' : 'pb-16'}`}
        >
          <div className="mx-auto max-w-4xl overflow-x-clip px-6">
            <h2
              id={`t-${categoria.id}`}
              data-titulo
              className="w-fit max-w-full pt-12 pb-4 font-letrero text-[clamp(2.8rem,13vw,4.5rem)] leading-none font-bold"
            >
              {categoria.nombre}
            </h2>
            <ul className="grid gap-x-12 md:grid-cols-2">
              {productos.map((p) => (
                <Plato key={p.id} producto={p} alAbrir={alAbrir} />
              ))}
            </ul>
          </div>
        </section>
      ))}
    </main>
  )
}

function Indice({ secciones }: { secciones: Seccion[] }) {
  const [actual, setActual] = useState(secciones[0]!.categoria.id)
  const barra = useRef<HTMLDivElement>(null)
  const marca = useRef<HTMLSpanElement>(null)
  const ids = secciones.map((s) => s.categoria.id).join()

  useEffect(() => {
    const vigia = new IntersectionObserver(
      (entradas) => {
        const visible = entradas.find((e) => e.isIntersecting)
        if (visible) setActual(visible.target.id.slice(2))
      },
      { rootMargin: '-15% 0px -75% 0px' },
    )
    ids.split(',').forEach((id) => {
      const seccion = document.getElementById(`c-${id}`)
      if (seccion) vigia.observe(seccion)
    })
    return () => vigia.disconnect()
  }, [ids])

  useEffect(() => {
    const enlace = barra.current?.querySelector<HTMLElement>('[aria-current]')
    if (!enlace) return
    marca.current!.style.width = `${enlace.offsetWidth}px`
    marca.current!.style.transform = `translateX(${enlace.offsetLeft}px)`
    barra.current!.scrollTo({ left: enlace.offsetLeft - 24, behavior: 'smooth' })
  }, [actual, ids])

  return (
    <nav aria-label="Categorías" className="madera sticky top-0 z-20">
      <div
        ref={barra}
        className="relative mx-auto flex max-w-4xl overflow-x-auto px-3 py-2 [scrollbar-width:none]"
      >
        <span ref={marca} aria-hidden className="absolute top-2 left-0 h-11 rounded-full bg-trigo transition-[transform,width] duration-450 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none" />
        {secciones.map(({ categoria: { id, nombre } }) => (
          <button
            key={id}
            type="button"
            onClick={() => irA(id)}
            aria-current={id === actual ? 'true' : undefined}
            className="relative min-h-11 rounded-full px-4 font-extrabold whitespace-nowrap text-trigo-claro transition-colors aria-[current]:text-cacao"
          >
            {nombre}
          </button>
        ))}
      </div>
    </nav>
  )
}

function Plato({ producto: p, alAbrir }: { producto: Producto; alAbrir: Abrir }) {
  return (
    <li data-plato className="border-b border-(--linea)">
      <button
        type="button"
        onClick={(e) => alAbrir(p.id, e.currentTarget.getBoundingClientRect())}
        className="block w-full py-6 text-left transition-transform active:scale-[0.98]"
      >
        {!!p.fotoVersion && (
          <Foto
            producto={p}
            className={`mb-4 aspect-[4/3] w-full rounded-2xl ${p.agotado ? 'grayscale' : ''}`}
          />
        )}
        <span className={`block ${p.agotado ? 'opacity-55' : ''}`}>
          <span className="flex items-start justify-between gap-4">
            <span className="text-[1.6rem] leading-[1.1] font-extrabold text-balance">
              {p.nombre}
            </span>
            <span className="shrink-0 text-right">
              {p.tamanos.length > 1 && (
                <span className="block text-sm leading-none text-(--suave)">desde</span>
              )}
              {!!p.descuento && (
                <s className="block text-base leading-none text-(--suave) tabular-nums">
                  {dinero(precioLista(p))}
                </s>
              )}
              <span className="text-2xl font-extrabold text-(--precio) tabular-nums">
                {dinero(precioDesde(p))}
              </span>
              {!!p.descuento && (
                <span className="block text-sm font-extrabold text-(--precio)">
                  Descuento {p.descuento} %
                </span>
              )}
            </span>
          </span>
          {p.descripcion && <span className="mt-2 block text-(--suave)">{p.descripcion}</span>}
        </span>
        {p.agotado && (
          <span className="mt-3 inline-block rounded-full bg-tomate-claro px-3 py-1 text-sm font-bold text-tomate">
            Agotado por ahora
          </span>
        )}
      </button>
    </li>
  )
}
