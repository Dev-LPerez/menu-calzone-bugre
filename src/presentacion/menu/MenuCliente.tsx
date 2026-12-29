import { ChevronDown, UtensilsCrossed, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dinero } from '../../dominio/formato'
import { adicionesDe, seccionesDe, type Seccion } from '../../dominio/menu'
import type { Menu, Opcion, Producto } from '../../dominio/modelo'
import { Foto } from '../componentes/Foto'
import { SinConexion } from '../componentes/SinConexion'
import { Cargando, Vacio } from '../componentes/ui'
import { useLectura } from '../contexto'
import { useConexion, useObservado } from '../ganchos'

export function MenuCliente() {
  const lectura = useLectura()
  const conectado = useConexion()
  const { dato: negocio } = useObservado(lectura.observarNegocio)
  const { dato: menu, error } = useObservado(lectura.observarMenu)
  const secciones = menu ? seccionesDe(menu) : []

  useEffect(() => {
    if (negocio?.nombre) document.title = negocio.nombre
  }, [negocio])

  return (
    <>
      <SinConexion>Sin conexión. Los precios pueden haber cambiado.</SinConexion>
      <header className="madera repulgue px-5 pt-9 pb-12 text-crema">
        <div className="mx-auto flex max-w-4xl items-center gap-6">
          {negocio?.logo && (
            <img
              src={negocio.logo}
              alt=""
              className="sello size-24 shrink-0 object-cover sm:size-32"
            />
          )}
          <h1 className="font-letrero text-5xl leading-[0.95] font-bold text-balance sm:text-7xl">
            {negocio?.nombre || 'Menú'}
          </h1>
        </div>
      </header>
      {secciones.length > 1 && <Indice secciones={secciones} />}
      <main className="mx-auto max-w-4xl px-5 pb-16">
        {!menu && !error && <Cargando />}
        {(error || (menu && !secciones.length && !conectado)) && (
          <Vacio icono={WifiOff} titulo="No se pudo cargar el menú">
            Revise su conexión y vuelva a abrir la página.
          </Vacio>
        )}
        {menu && !secciones.length && conectado && (
          <Vacio icono={UtensilsCrossed} titulo="El menú estará aquí muy pronto" />
        )}
        {menu &&
          secciones.map(({ categoria, productos }) => (
            <section
              key={categoria.id}
              id={`c-${categoria.id}`}
              aria-labelledby={`t-${categoria.id}`}
              className="scroll-mt-16 pt-9"
            >
              <h2 id={`t-${categoria.id}`} className="mb-2 font-letrero text-4xl font-bold">
                {categoria.nombre}
              </h2>
              <ul className="grid gap-x-10 md:grid-cols-2">
                {productos.map((p) => (
                  <Plato key={p.id} producto={p} menu={menu} />
                ))}
              </ul>
            </section>
          ))}
      </main>
    </>
  )
}

function Indice({ secciones }: { secciones: Seccion[] }) {
  const [actual, setActual] = useState(secciones[0]!.categoria.id)
  const barra = useRef<HTMLDivElement>(null)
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
    if (enlace && barra.current)
      barra.current.scrollTo({ left: enlace.offsetLeft - 20, behavior: 'smooth' })
  }, [actual])

  return (
    <nav aria-label="Categorías" className="sticky top-0 z-10 border-b border-linea bg-crema">
      <div
        ref={barra}
        className="relative mx-auto flex max-w-4xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]"
      >
        {secciones.map(({ categoria: { id, nombre } }) => (
          <a
            key={id}
            href={`#c-${id}`}
            aria-current={id === actual ? 'true' : undefined}
            className="flex min-h-11 items-center rounded-full px-4 font-bold whitespace-nowrap text-corteza aria-[current]:bg-trigo aria-[current]:text-cacao"
          >
            {nombre}
          </a>
        ))}
      </div>
    </nav>
  )
}

function Plato({ producto: p, menu }: { producto: Producto; menu: Menu }) {
  const adiciones = adicionesDe(p, menu)
  return (
    <li className="flex gap-4 border-b border-linea py-5">
      <Foto
        producto={p}
        className={`size-24 rounded-full ${p.agotado ? 'opacity-60 grayscale' : ''}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={`text-lg leading-snug font-extrabold ${p.agotado ? 'text-corteza' : ''}`}>
            {p.nombre}
          </h3>
          {!p.tamanos.length && (
            <p className="text-lg font-extrabold tabular-nums">{dinero(p.precio)}</p>
          )}
        </div>
        {p.agotado && (
          <p className="my-1 inline-block rounded-full bg-tomate-claro px-3 py-0.5 text-sm font-bold text-tomate">
            Agotado por ahora
          </p>
        )}
        {p.descripcion && <p className="mt-0.5 text-corteza">{p.descripcion}</p>}
        {p.tamanos.length > 0 && <Precios opciones={p.tamanos} fuerte />}
        {adiciones.length > 0 && (
          <details className="group mt-1">
            <summary className="flex min-h-11 list-none items-center gap-1 font-bold [&::-webkit-details-marker]:hidden">
              Adiciones
              <ChevronDown
                className="size-5 transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <Precios opciones={adiciones} />
          </details>
        )}
      </div>
    </li>
  )
}

function Precios({ opciones, fuerte }: { opciones: Opcion[]; fuerte?: boolean }) {
  return (
    <ul className="mt-2 space-y-1">
      {opciones.map((o) => (
        <li key={o.id} className="flex justify-between gap-3">
          <span>{o.nombre}</span>
          <span className={`tabular-nums ${fuerte ? 'font-extrabold' : 'font-semibold'}`}>
            {dinero(o.precio)}
          </span>
        </li>
      ))}
    </ul>
  )
}
