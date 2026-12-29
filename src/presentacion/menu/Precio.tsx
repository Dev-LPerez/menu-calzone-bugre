import { useRef } from 'react'
import { dinero } from '../../dominio/formato'
import { conMovimiento, gsap, useGSAP } from './animacion'

/** El número rueda hasta el valor nuevo. */
export function Precio({ valor, className }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const mostrado = useRef({ n: valor })
  useGSAP(
    () => {
      const terminar = () => {
        mostrado.current.n = valor
        ref.current!.textContent = dinero(valor)
      }
      if (!conMovimiento()) return terminar()
      gsap.to(mostrado.current, {
        n: valor,
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: () => {
          ref.current!.textContent = dinero(Math.round(mostrado.current.n / 100) * 100)
        },
        onComplete: terminar,
      })
    },
    { dependencies: [valor] },
  )
  return (
    <>
      <span ref={ref} aria-hidden className={`tabular-nums ${className ?? ''}`} />
      <span className="sr-only" aria-live="polite">
        {dinero(valor)}
      </span>
    </>
  )
}
