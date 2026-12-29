import { Minus, Plus } from 'lucide-react'
import { BotonIcono } from './ui'

export function Cantidad({
  valor,
  minimo,
  alCambiar,
}: {
  valor: number
  minimo: number
  alCambiar: (n: number) => void
}) {
  return (
    <div className="flex items-center rounded-full border border-[#b99b74] bg-white">
      <BotonIcono
        icono={Minus}
        nombre="Uno menos"
        disabled={valor <= minimo}
        onClick={() => alCambiar(valor - 1)}
      />
      <span className="w-7 text-center font-extrabold tabular-nums" aria-live="polite">
        {valor}
      </span>
      <BotonIcono
        icono={Plus}
        nombre="Uno más"
        disabled={valor >= 99}
        onClick={() => alCambiar(valor + 1)}
      />
    </div>
  )
}
