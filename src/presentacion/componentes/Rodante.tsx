import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { dinero } from '../../dominio/formato'

/** Un valor en pesos que rueda hasta el nuevo cuando cambia. */
export function Rodante({ valor, className = '' }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previo = useRef(valor)
  const quieto = useReducedMotion()
  useEffect(() => {
    const desde = previo.current
    previo.current = valor
    if (quieto || desde === valor) {
      ref.current!.textContent = dinero(valor)
      return
    }
    const animacion = animate(desde, valor, {
      duration: 0.4,
      ease: 'easeOut',
      onUpdate: (n) => (ref.current!.textContent = dinero(Math.round(n / 100) * 100)),
      onComplete: () => (ref.current!.textContent = dinero(valor)),
    })
    return () => animacion.stop()
  }, [valor, quieto])
  return <span ref={ref} className={`tabular-nums ${className}`} />
}
