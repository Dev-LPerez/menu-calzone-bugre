import { useState } from 'react'
import { anularComanda } from '../../aplicacion/comandas'
import { RAZON_MINIMA } from '../../dominio/comanda'
import type { Comanda } from '../../dominio/modelo'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, Campo } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { avisar } from './avisos'
import { useUsuario } from './sesion'

export function Anular({ comanda, alCerrar }: { comanda: Comanda; alCerrar: () => void }) {
  const { comandas } = useServicios()
  const usuario = useUsuario()
  const { ejecutar, ocupado, error } = useAccion()
  const [razon, setRazon] = useState('')
  return (
    <Hoja
      titulo={`Anular comanda ${comanda.numero}`}
      alCerrar={alCerrar}
      pie={
        <Boton
          variante="peligro"
          className="w-full"
          ocupado={ocupado}
          disabled={razon.trim().length < RAZON_MINIMA}
          onClick={async () =>
            (await ejecutar(async () => {
              await anularComanda(comandas, comanda, razon, usuario)
              avisar(`Comanda ${comanda.numero} anulada`)
            })) && alCerrar()
          }
        >
          Anular comanda
        </Boton>
      }
    >
      <div className="space-y-4">
        <p>
          La comanda no contará en las ventas y no se podrá recuperar. El administrador verá su
          nombre, la hora y la razón.
        </p>
        <Campo etiqueta="Razón de la anulación">
          <textarea
            className="entrada"
            rows={3}
            maxLength={300}
            value={razon}
            onChange={(e) => setRazon(e.target.value)}
          />
        </Campo>
        <Aviso>{error}</Aviso>
      </div>
    </Hoja>
  )
}
