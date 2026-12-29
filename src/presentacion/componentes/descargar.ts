export function descargar(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  // Safari necesita que la dirección siga viva un momento.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
