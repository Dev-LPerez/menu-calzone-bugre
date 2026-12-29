import { useAccion } from '../ganchos'
import { Hoja } from './Hoja'
import { Aviso, Boton } from './ui'

export function Confirmar({
  titulo,
  texto,
  boton,
  accion,
  alCerrar,
}: {
  titulo: string
  texto: string
  boton: string
  accion: () => Promise<void>
  alCerrar: () => void
}) {
  const { ejecutar, ocupado, error } = useAccion()
  return (
    <Hoja
      titulo={titulo}
      alCerrar={alCerrar}
      pie={
        <div className="flex gap-3">
          <Boton variante="secundario" className="flex-1" onClick={alCerrar}>
            Volver
          </Boton>
          <Boton
            variante="peligro"
            className="flex-1"
            ocupado={ocupado}
            onClick={async () => (await ejecutar(accion)) && alCerrar()}
          >
            {boton}
          </Boton>
        </div>
      }
    >
      <p className="mb-3">{texto}</p>
      <Aviso>{error}</Aviso>
    </Hoja>
  )
}
