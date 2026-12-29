import { useLayoutEffect, useRef } from 'react'
import { dinero } from '../../dominio/formato'
import { escribir } from '../componentes/escribir'
import { conMovimiento } from './animacion'

const DURACION = 450

/** El número rueda hasta el valor nuevo. */
export function Precio({ valor, className }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const mostrado = useRef(valor)

  useLayoutEffect(() => {
    const desde = mostrado.current
    const pintar = (n: number) => {
      mostrado.current = n
      escribir(ref.current!, dinero(n))
    }
    if (desde === valor || !conMovimiento()) return pintar(valor)
    const inicio = performance.now()
    let cuadro = requestAnimationFrame(function avanzar(ahora) {
      const t = Math.min((ahora - inicio) / DURACION, 1)
      const suave = 1 - (1 - t) ** 3
      pintar(t === 1 ? valor : Math.round((desde + (valor - desde) * suave) / 100) * 100)
      if (t < 1) cuadro = requestAnimationFrame(avanzar)
    })
    return () => cancelAnimationFrame(cuadro)
  }, [valor])

  return (
    <>
      <span
        ref={ref}
        aria-hidden
        className={`pointer-events-none tabular-nums ${className ?? ''}`}
      />
      <span className="sr-only" aria-live="polite">
        {dinero(valor)}
      </span>
    </>
  )
}
