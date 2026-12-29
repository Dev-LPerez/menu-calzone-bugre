/** GSAP se descarga aparte, para que el menú aparezca sin esperarlo. */
import gsap from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger, Draggable)

export { Draggable, gsap, ScrollTrigger }
