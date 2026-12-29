import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DependencyList,
  type RefObject,
} from 'react'

export type Motor = typeof import('./motor')

/** Con movimiento reducido todo se muestra ya terminado. */
export const conMovimiento = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

let motor: Motor | null = null
let carga: Promise<Motor | null> | null = null

// Si la descarga falla, el menú sigue funcionando sin animaciones.
const cargar = () =>
  (carga ??= import('./motor').then(
    (m) => (motor = m),
    () => null,
  ))

/** Espera a que el navegador termine de pintar antes de pedir el motor. */
const enCalma = (tarea: () => void) =>
  'requestIdleCallback' in window
    ? requestIdleCallback(tarea, { timeout: 1500 })
    : setTimeout(tarea, 300)

/** El motor de animación, o null mientras no haya llegado. */
function useMotor() {
  const [listo, setListo] = useState(motor)
  useEffect(() => {
    if (!listo) enCalma(() => void cargar().then(setListo))
  }, [listo])
  return listo
}

/**
 * Corre una animación cuando el motor está disponible y la deshace al cambiar las dependencias.
 * `aTiempo` indica si ya estaba al montar: las entradas no se repiten sobre algo ya visible.
 */
export function useAnimacion(
  animar: (m: Motor, aTiempo: boolean) => void,
  alcance: RefObject<Element | null>,
  dependencias: DependencyList = [],
) {
  const m = useMotor()
  const aTiempo = useRef(motor !== null)
  useLayoutEffect(() => {
    if (!m) return
    const contexto = m.gsap.context(() => animar(m, aTiempo.current), alcance.current ?? undefined)
    return () => contexto.revert()
  }, [m, ...dependencias])
  return m
}
