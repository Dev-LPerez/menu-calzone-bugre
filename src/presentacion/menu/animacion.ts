import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Draggable)

/** Con movimiento reducido todo se muestra ya terminado. */
export const conMovimiento = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export { Draggable, gsap, ScrollTrigger, SplitText, useGSAP }
