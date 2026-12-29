import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { nuevoId } from '../../aplicacion/id'
import { ubicarPedido } from '../../aplicacion/recibir'
import { agregarLinea } from '../../dominio/comanda'
import { descifrarLista, lineaDeEleccion } from '../../dominio/lista'
import { ErrorNegocio, type Comanda, type Linea } from '../../dominio/modelo'
import { aplicarPedido, diferencias, textoDiferencia } from '../../dominio/pedido'
import { puede } from '../../dominio/usuarios'
import { Aviso, Boton, BotonIcono, Campo, Encabezado } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { avisar } from './avisos'
import { useBorrador } from './borrador'
import { Escaner } from './Escaner'
import { useUsuario } from './sesion'

/** Convierte el pedido que armó el cliente en una comanda nueva sin guardar. */
export function Recibir() {
  const usuario = useUsuario()
  const { menu } = useDatos()
  const { listas, comandas } = useServicios()
  const ir = useNavigate()
  const { ejecutar, ocupado, error } = useAccion()
  const [codigo, setCodigo] = useState('')
  // Un pedido leído que espera porque hay otro a medias.
  const [recibido, setRecibido] = useState<string | null>(null)
  const borrador = useBorrador((s) => s.pedido)
  const hayOtro = !!borrador && borrador.numero === null && borrador.lineas.length > 0

  // La comanda que ya salió de este pedido y lo que cambiaría en ella.
  const [cambios, setCambios] = useState<{ comanda: Comanda; lineas: Linea[] } | null>(null)

  const irAComanda = (comanda: Comanda, propuesta?: Linea[]) => {
    useBorrador.getState().limpiar()
    void ir(`/operacion/comanda/${comanda.id}`, {
      replace: true,
      state: { revisar: true, propuesta },
    })
  }

  const abrir = async (datos: string) => {
    const { elecciones, perdidas, pedidoId } = descifrarLista(datos, menu, nuevoId)
    const lineas = elecciones.reduce<Linea[]>((todas, e) => {
      const linea = lineaDeEleccion(e, menu)
      return linea ? agregarLinea(todas, linea) : todas
    }, [])
    if (!lineas.length)
      throw new ErrorNegocio('Nada de ese pedido está en el menú actual.')

    const { abierta, porCobrar, cobradas } = await ubicarPedido(comandas, pedidoId, lineas)
    if (abierta) {
      if (diferencias(abierta.lineas, porCobrar).length === 0) {
        avisar(`Ese pedido ya está en la comanda ${abierta.numero}`)
        return irAComanda(abierta)
      }
      return setCambios({ comanda: abierta, lineas: porCobrar })
    }
    if (!porCobrar.length)
      throw new ErrorNegocio('Ese pedido ya está cobrado y no trae nada nuevo.')
    const { iniciar, cambiar } = useBorrador.getState()
    iniciar(pedidoId)
    cambiar(porCobrar)
    if (cobradas) avisar('Solo lo que falta por cobrar')
    void ir('/operacion/comanda/nueva', { replace: true, state: { revisar: true, perdidas } })
  }

  if (!puede(usuario, 'comandas')) return <Navigate to="/operacion" replace />

  return (
    <>
      <div className="mb-3 flex items-center gap-1">
        <BotonIcono
          icono={ArrowLeft}
          nombre="Volver a las comandas"
          className="-ml-3"
          onClick={() => ir('/operacion')}
        />
        <div className="-mb-5 flex-1">
          <Encabezado titulo="Recibir pedido" />
        </div>
      </div>
      <div className="max-w-sm space-y-4">
        <Aviso>{error}</Aviso>
        {ocupado && (
          <div role="status" className="flex items-center gap-3 rounded-lg bg-trigo-claro p-4 font-bold">
            <LoaderCircle className="size-6 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
            Pedido leído. Buscándolo…
          </div>
        )}
        {cambios ? (
          <>
            <h2 className="text-lg font-extrabold">
              Ese pedido ya es la comanda {cambios.comanda.numero}
            </h2>
            <p>El cliente trae estos cambios. Confírmelos con él:</p>
            <ul className="divide-y divide-linea border-y border-linea">
              {diferencias(cambios.comanda.lineas, cambios.lineas).map((d) => (
                <li key={textoDiferencia(d)} className="py-3 font-bold">
                  {textoDiferencia(d)}
                </li>
              ))}
            </ul>
            <Boton
              className="w-full"
              onClick={() =>
                irAComanda(cambios.comanda, aplicarPedido(cambios.comanda.lineas, cambios.lineas))
              }
            >
              Aplicar los cambios
            </Boton>
            <Boton variante="secundario" className="w-full" onClick={() => irAComanda(cambios.comanda)}>
              Dejar la comanda como está
            </Boton>
          </>
        ) : recibido !== null && hayOtro ? (
          <>
            <p>Hay otro pedido sin guardar en este equipo.</p>
            <Boton
              className="w-full"
              ocupado={ocupado}
              onClick={() => ejecutar(() => abrir(recibido))}
            >
              Reemplazarlo por el del cliente
            </Boton>
            <Boton
              variante="suave"
              className="w-full"
              onClick={() => ir('/operacion/comanda/nueva', { replace: true })}
            >
              Ver el que tenía
            </Boton>
          </>
        ) : (
          // Se esconde mientras busca, para que no se vuelva a escanear.
          <div className={ocupado ? 'hidden' : 'space-y-4'}>
          <Escaner
            alLeer={(datos) => {
              if (hayOtro) setRecibido(datos)
              else void ejecutar(() => abrir(datos))
            }}
          />
          <form
            className="space-y-4 border-t border-linea pt-4"
            onSubmit={(e) => {
              e.preventDefault()
              void ejecutar(async () => {
                const datos = await listas.leer(codigo)
                if (datos === null)
                  throw new ErrorNegocio(
                    'No hay un pedido con ese código. Pídale al cliente que lo muestre de nuevo.',
                  )
                if (hayOtro) setRecibido(datos)
                else await abrir(datos)
              })
            }}
          >
            <Campo etiqueta="Código de 4 números que muestra el cliente">
              <input
                className="entrada text-center text-3xl! font-extrabold tracking-widest"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
              />
            </Campo>
            <Boton type="submit" className="w-full" ocupado={ocupado} disabled={codigo.length < 4}>
              Recibir
            </Boton>
          </form>
          </div>
        )}
      </div>
    </>
  )
}
