/**
 * Mantiene a la vista lo que se está escribiendo. Android encoge la página al abrir el teclado;
 * el iPhone lo pone encima, así que se mide lo que queda visible.
 */
const CAMPO = 'input:not([type=checkbox], [type=radio], [type=range], [type=file]), textarea'

export function seguirTeclado() {
  const vista = window.visualViewport
  if (!vista) return
  const raiz = document.documentElement
  let alto = vista.height
  let ancho = vista.width

  const medir = () => {
    // Al girar el celular se vuelve a tomar la medida.
    if (Math.abs(vista.width - ancho) > 1) alto = 0
    ancho = vista.width
    alto = Math.max(alto, vista.height)
    const abierto = !!document.activeElement?.matches(CAMPO) && vista.height < alto * 0.75
    raiz.toggleAttribute('data-teclado', abierto)
    const tapado = Math.max(0, window.innerHeight - vista.height - vista.offsetTop)
    raiz.style.setProperty('--tapado', `${abierto ? tapado : 0}px`)
    raiz.style.setProperty('--visible', `${vista.height}px`)
    return abierto
  }

  const mostrar = () => {
    if (medir()) document.activeElement!.scrollIntoView({ block: 'center' })
  }

  vista.addEventListener('resize', () => requestAnimationFrame(mostrar))
  vista.addEventListener('scroll', medir)
  // El teclado tarda un momento en salir o esconderse.
  document.addEventListener('focusin', () => setTimeout(mostrar, 300))
  document.addEventListener('focusout', () => setTimeout(medir, 100))
}
