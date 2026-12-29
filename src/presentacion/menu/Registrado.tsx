import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCompartir } from '../contexto'
import { useMiPedido } from './estadoPedido'

/**
 * Espera a que la mesera guarde la comanda y se lo cuenta al cliente. Si el celular estaba
 * sin internet, el aviso llega al volver la conexión.
 */
export function Registrado() {
  const compartir = useCompartir()
  const pedidoId = useMiPedido((s) => (s.mostrado ? s.pedidoId : ''))
  const [aviso, setAviso] = useState<{ numero: number; actualizado: boolean } | null>(null)

  useEffect(() => {
    if (!pedidoId) return
    return compartir.observarRegistro(pedidoId, (registro) => {
      const previo = useMiPedido.getState().registro
      if (previo && previo.marca >= registro.marca) return
      useMiPedido.setState({ registro, actualizada: Date.now() })
      setAviso({ numero: registro.numero, actualizado: previo?.numero === registro.numero })
    })
  }, [pedidoId, compartir])

  return aviso && <Celebracion {...aviso} alCerrar={() => setAviso(null)} />
}

function Celebracion({
  numero,
  actualizado,
  alCerrar,
}: {
  numero: number
  actualizado: boolean
  alCerrar: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="registrado"
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
      className="madera m-0 h-dvh max-h-none w-full max-w-none p-0 text-crema"
    >
      <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-6 px-8 text-center">
        <svg viewBox="0 0 120 120" className="size-40 text-trigo" aria-hidden>
          <circle className="trazo" cx="60" cy="60" r="52" pathLength="1" />
          <path className="trazo trazo-segundo" d="M36 62l17 17 33-36" pathLength="1" />
        </svg>
        <h2
          id="registrado"
          className="asoma font-letrero text-5xl leading-tight font-bold text-balance [animation-delay:0.7s]"
        >
          {actualizado ? 'Su pedido se actualizó' : 'Su pedido quedó registrado'}
        </h2>
        <p className="asoma text-xl text-trigo-claro [animation-delay:0.85s]">
          Comanda <strong className="tabular-nums">{numero}</strong>
        </p>
        <button
          type="button"
          onClick={alCerrar}
          className="asoma mt-4 min-h-14 w-full rounded-full bg-trigo text-xl font-extrabold text-cacao-hondo [animation-delay:1s]"
        >
          Listo
        </button>
      </div>
    </dialog>
  )
}
