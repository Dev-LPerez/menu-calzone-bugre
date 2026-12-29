import { UtensilsCrossed } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Producto } from '../../dominio/modelo'
import { useLectura } from '../contexto'

/** Pide la foto solo cuando está por aparecer en pantalla (RNF02). */
export function Foto({
  producto,
  className = '',
}: {
  producto: Pick<Producto, 'id' | 'nombre' | 'fotoVersion'>
  className?: string
}) {
  const lectura = useLectura()
  const ref = useRef<HTMLDivElement>(null)
  const [datos, setDatos] = useState<string | null>(null)
  const { id, nombre, fotoVersion } = producto

  useEffect(() => {
    setDatos(null)
    if (!fotoVersion || !ref.current) return
    let vigente = true
    const vigia = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada?.isIntersecting) return
        vigia.disconnect()
        lectura
          .foto(id, fotoVersion)
          .then((d) => vigente && setDatos(d))
          .catch(() => {})
      },
      { rootMargin: '300px' },
    )
    vigia.observe(ref.current)
    return () => {
      vigente = false
      vigia.disconnect()
    }
  }, [lectura, id, fotoVersion])

  return (
    <div
      ref={ref}
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-trigo-claro text-corteza ${className}`}
    >
      {datos ? (
        <img src={datos} alt={nombre} className="size-full object-cover" />
      ) : (
        <UtensilsCrossed className="size-1/3" strokeWidth={1.5} aria-hidden />
      )}
    </div>
  )
}
