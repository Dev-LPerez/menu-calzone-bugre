import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { dinero } from '../../dominio/formato'
import { escribir } from './escribir'

/** Un valor en pesos que rueda hasta el nuevo cuando cambia. */
export function Rodante({ valor, className = '' }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previo = useRef(valor)
  const quieto = useReducedMotion()
  useEffect(() => {
    const desde = previo.current
    previo.current = valor
    if (quieto || desde === valor) {
      escribir(ref.current!, dinero(valor))
      return
    }
    const animacion = animate(desde, valor, {
      duration: 0.4,
      ease: 'easeOut',
      onUpdate: (n) => escribir(ref.current!, dinero(Math.round(n / 100) * 100)),
      onComplete: () => escribir(ref.current!, dinero(valor)),
    })
    return () => animacion.stop()
  }, [valor, quieto])
  return <span ref={ref} className={`tabular-nums ${className}`} />
}
