import { Camera, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import type { UsoFoto } from '../../aplicacion/puertos'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { Aviso, Boton } from './ui'

export function SelectorFoto({
  uso,
  texto,
  puedeQuitar,
  camara,
  alElegir,
  alOcupar,
}: {
  uso: UsoFoto
  texto: string
  puedeQuitar: boolean
  /** Abre la cámara del celular en vez de la galería. */
  camara?: boolean
  alElegir: (datos: string | null) => void
  alOcupar?: (ocupado: boolean) => void
}) {
  const { fotos } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const entrada = useRef<HTMLInputElement>(null)
  return (
    <div className="space-y-2">
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        capture={camara ? 'environment' : undefined}
        hidden
        onChange={async (e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          if (!archivo) return
          alOcupar?.(true)
          await ejecutar(async () => alElegir(await fotos.preparar(archivo, uso)))
          alOcupar?.(false)
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Boton
          variante="secundario"
          icono={Camera}
          ocupado={ocupado}
          onClick={() => entrada.current?.click()}
        >
          {texto}
        </Boton>
        {puedeQuitar && (
          <Boton variante="suave" icono={Trash2} onClick={() => alElegir(null)}>
            Quitar
          </Boton>
        )}
      </div>
      <Aviso>{error}</Aviso>
    </div>
  )
}
