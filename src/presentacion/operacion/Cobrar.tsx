import { Banknote, Smartphone, SplitSquareHorizontal } from 'lucide-react'
import { useState } from 'react'
import { cobrarComanda } from '../../aplicacion/comandas'
import { billetes } from '../../dominio/cobro'
import { dinero, soloDigitos } from '../../dominio/formato'
import type { Comanda, MedioPago } from '../../dominio/modelo'
import { SelectorFoto } from '../componentes/SelectorFoto'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { avisar } from './avisos'
import { useUsuario } from './sesion'

const MEDIOS = [
  { valor: 'efectivo', nombre: 'Efectivo', icono: Banknote },
  { valor: 'transferencia', nombre: 'Transferencia', icono: Smartphone },
  { valor: 'mixto', nombre: 'Combinado', icono: SplitSquareHorizontal },
] as const

export function Cobrar({ comanda, alCerrar }: { comanda: Comanda; alCerrar: () => void }) {
  const { comandas } = useServicios()
  const usuario = useUsuario()
  const { ejecutar, ocupado, error } = useAccion()
  const [medio, setMedio] = useState<MedioPago | null>(null)
  const [comprobante, setComprobante] = useState<string | null>(null)
  const [preparando, setPreparando] = useState(false)
  // Se cobra lo que se vio al abrir; si alguien la cambia, el servicio lo avisa.
  const [vista] = useState(comanda)
  // Lo que entrega el cliente (efectivo) o la parte en efectivo (combinado).
  const [recibido, setRecibido] = useState(0)
  const devolver = medio === 'efectivo' && recibido ? recibido - vista.total : 0
  const incompleto = medio === 'mixto' && !(recibido > 0 && recibido < vista.total)
  return (
    <Hoja
      titulo={`Cobrar comanda ${vista.numero}`}
      alCerrar={alCerrar}
      pie={
        <Boton
          className="w-full"
          ocupado={ocupado}
          disabled={!medio || preparando || incompleto || devolver < 0}
          onClick={async () =>
            (await ejecutar(async () => {
              await cobrarComanda(comandas, vista, medio, comprobante, usuario, recibido)
              avisar(
                devolver > 0
                  ? `Comanda ${vista.numero} cobrada. Devuelva ${dinero(devolver)}`
                  : `Comanda ${vista.numero} cobrada`,
              )
            })) && alCerrar()
          }
        >
          Registrar pago
        </Boton>
      }
    >
      <p className="mb-5 text-center text-4xl font-extrabold tabular-nums">
        {dinero(vista.total)}
      </p>
      {vista.referencia && (
        <p className="-mt-3 mb-5 text-center font-bold text-corteza">{vista.referencia}</p>
      )}
      <fieldset className="grid grid-cols-3 gap-2">
        <legend className="mb-2 font-bold">Medio de pago</legend>
        {MEDIOS.map(({ valor, nombre, icono: Icono }) => (
          <label
            key={valor}
            className="relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border-2 border-linea bg-white font-bold has-checked:border-cacao has-checked:bg-trigo-claro has-focus-visible:outline-3 has-focus-visible:outline-trigo"
          >
            <input
              type="radio"
              name="medio"
              className="sr-only"
              checked={medio === valor}
              onChange={() => {
                setMedio(valor)
                setRecibido(0)
              }}
            />
            <Icono className="size-7" strokeWidth={1.75} aria-hidden />
            {nombre}
          </label>
        ))}
      </fieldset>
      {medio === 'efectivo' && (
        <div className="mt-5 space-y-3">
          <Montos
            titulo="Con cuánto paga (opcional)"
            otro="Otro valor recibido"
            rapidos={[vista.total, ...billetes(vista.total)]}
            total={vista.total}
            valor={recibido}
            alCambiar={setRecibido}
          />
          {recibido > 0 && (
            <p
              aria-live="polite"
              className={`rounded-xl p-4 text-center font-extrabold ${devolver < 0 ? 'text-tomate' : 'bg-trigo-claro'}`}
            >
              {devolver < 0 ? (
                `Faltan ${dinero(-devolver)}`
              ) : (
                <>
                  Devolver
                  <span className="block text-5xl tabular-nums">{dinero(devolver)}</span>
                </>
              )}
            </p>
          )}
        </div>
      )}
      {medio === 'mixto' && (
        <div className="mt-5 space-y-3">
          <Montos
            titulo="Cuánto en efectivo"
            otro="Otro valor en efectivo"
            rapidos={[5_000, 10_000, 20_000, 50_000].filter((v) => v < vista.total)}
            total={vista.total}
            valor={recibido}
            alCambiar={setRecibido}
          />
          {recibido > 0 && (
            <p
              aria-live="polite"
              className={`text-center text-xl font-extrabold tabular-nums ${incompleto ? 'text-tomate' : ''}`}
            >
              {incompleto
                ? 'El efectivo debe ser menor que el total'
                : `Transferencia ${dinero(vista.total - recibido)}`}
            </p>
          )}
        </div>
      )}
      {(medio === 'transferencia' || medio === 'mixto') && (
        <div className="mt-5 space-y-3">
          <p className="font-bold">Comprobante (opcional)</p>
          {comprobante && (
            <img
              src={comprobante}
              alt="Comprobante de la transferencia"
              className="max-h-60 rounded-lg border border-linea"
            />
          )}
          <SelectorFoto
            uso="comprobante"
            camara
            texto="Galería"
            puedeQuitar={!!comprobante}
            alElegir={setComprobante}
            alOcupar={setPreparando}
          />
        </div>
      )}
      <div className="mt-4">
        <Aviso>{error}</Aviso>
      </div>
    </Hoja>
  )
}

/** Botones de un toque para los valores usuales, y un campo para cualquier otro. */
function Montos({
  titulo,
  otro,
  rapidos,
  total,
  valor,
  alCambiar,
}: {
  titulo: string
  otro: string
  rapidos: number[]
  total: number
  valor: number
  alCambiar: (valor: number) => void
}) {
  // Lo escrito se conserva aunque a medio camino coincida con un botón.
  const [escrito, setEscrito] = useState('')
  return (
    <>
      <p className="font-bold">{titulo}</p>
      <div className="flex flex-wrap gap-2">
        {rapidos.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={!escrito && valor === v}
            onClick={() => {
              setEscrito('')
              alCambiar(v)
            }}
            className="min-h-12 flex-1 rounded-full border-2 border-linea bg-white px-4 font-extrabold whitespace-nowrap tabular-nums aria-pressed:border-cacao aria-pressed:bg-trigo-claro"
          >
            {v === total ? 'Exacto' : dinero(v)}
          </button>
        ))}
      </div>
      <input
        className="entrada"
        inputMode="numeric"
        aria-label={otro}
        placeholder={otro}
        maxLength={11}
        value={escrito}
        onChange={(e) => {
          const digitos = soloDigitos(e.target.value)
          setEscrito(digitos)
          alCambiar(Number(digitos))
        }}
      />
    </>
  )
}
