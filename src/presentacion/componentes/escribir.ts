/**
 * Cambia el texto sin reemplazar el nodo: Safari descarta el toque si desaparece lo que
 * había bajo el dedo, y un precio rodando está dentro de botones.
 */
export function escribir(donde: HTMLElement, texto: string) {
  if (donde.firstChild) donde.firstChild.nodeValue = texto
  else donde.textContent = texto
}
