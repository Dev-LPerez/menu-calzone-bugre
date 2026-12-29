import { Camera, Images, Trash2 } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import type { UsoFoto } from '../../aplicacion/puertos'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { Camara, hayVideo } from './Camara'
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

  // El comprobante se toma sin salir de la página. Las demás usan la cámara del celular,
  // que da mejores fotos.
  const [enVivo, setEnVivo] = useState(() => uso === 'comprobante' && hayVideo())
  const [abierta, setAbierta] = useState(false)
  const [sinCamara, setSinCamara] = useState(false)

  const recibir = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (archivo) void preparar(archivo)
  }

  const preparar = async (archivo: File) => {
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
            onClick={() => (enVivo ? setAbierta(!abierta) : camaraRef.current?.click())}
          >
            {abierta ? 'Cerrar la cámara' : 'Tomar foto'}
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
      {abierta && (
        <Camara
          instruccion="Encuadre el comprobante."
          alTomar={(foto) => {
            setAbierta(false)
            void preparar(foto)
          }}
          alFallar={() => {
            setEnVivo(false)
            setAbierta(false)
            setSinCamara(true)
          }}
        />
      )}
      <Aviso>
        {error ??
          (sinCamara ? 'No se pudo abrir la cámara aquí. Toque "Tomar foto" otra vez.' : null)}
      </Aviso>
    </div>
  )
}
