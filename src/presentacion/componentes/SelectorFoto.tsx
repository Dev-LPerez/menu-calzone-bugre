import { Camera, Images, Trash2 } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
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
  /** Texto del botón que abre los archivos o la galería. */
  texto: string
  puedeQuitar: boolean
  /** Agrega un botón que abre la cámara del celular. */
  camara?: boolean
  alElegir: (datos: string | null) => void
  alOcupar?: (ocupado: boolean) => void
}) {
  const { fotos } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const galeria = useRef<HTMLInputElement>(null)
  const camaraRef = useRef<HTMLInputElement>(null)

  const recibir = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    alOcupar?.(true)
    await ejecutar(async () => alElegir(await fotos.preparar(archivo, uso)))
    alOcupar?.(false)
  }

  return (
    <div className="space-y-2">
      {/* `capture` obliga a abrir la cámara; sin él, el celular ofrece la galería. */}
      {camara && (
        <input
          ref={camaraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={recibir}
        />
      )}
      <input ref={galeria} type="file" accept="image/*" hidden onChange={recibir} />
      <div className="flex flex-wrap gap-2">
        {camara && (
          <Boton
            variante="secundario"
            icono={Camera}
            ocupado={ocupado}
            onClick={() => camaraRef.current?.click()}
          >
            Tomar foto
          </Boton>
        )}
        <Boton
          variante="secundario"
          icono={Images}
          ocupado={ocupado}
          onClick={() => galeria.current?.click()}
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
