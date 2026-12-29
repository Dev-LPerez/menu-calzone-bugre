import { RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Boton, Cargando } from '../componentes/ui'

const DEMASIADO = 12_000

/** Carga de la operación: si la conexión se atasca, ofrece una salida en vez de girar sin fin. */
export function Esperando() {
  const [tarda, setTarda] = useState(false)
  useEffect(() => {
    const espera = setTimeout(() => setTarda(true), DEMASIADO)
    return () => clearTimeout(espera)
  }, [])
  return (
    <div className="flex flex-col items-center gap-3 px-6 text-center">
      <Cargando />
      {tarda && (
        <>
          <p>Está tardando más de lo normal. Revise el internet.</p>
          <Boton icono={RotateCw} onClick={() => window.location.reload()}>
            Volver a cargar
          </Boton>
        </>
      )}
    </div>
  )
}
