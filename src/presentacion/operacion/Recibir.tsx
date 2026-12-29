import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { nuevoId } from '../../aplicacion/id'
import { agregarLinea } from '../../dominio/comanda'
import { descifrarLista, lineaDeEleccion } from '../../dominio/lista'
import { ErrorNegocio, type Linea } from '../../dominio/modelo'
import { puede } from '../../dominio/usuarios'
import { Aviso, Boton, BotonIcono, Campo, Encabezado } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { useBorrador } from './borrador'
import { Escaner } from './Escaner'
import { useUsuario } from './sesion'

/** Convierte el pedido que armó el cliente en una comanda nueva sin guardar. */
export function Recibir() {
  const usuario = useUsuario()
  const { menu } = useDatos()
  const { listas } = useServicios()
  const { hash } = useLocation()
  const ir = useNavigate()
  const { ejecutar, ocupado, error } = useAccion()
  const [codigo, setCodigo] = useState('')
  const [recibido, setRecibido] = useState<string | null>(() =>
    hash.startsWith('#p=') ? hash.slice(3) : null,
  )
  const borrador = useBorrador((s) => s.pedido)
  const hayOtro = !!borrador && borrador.numero === null && borrador.lineas.length > 0

  const abrir = (datos: string) => {
    const { elecciones, perdidas } = descifrarLista(datos, menu, nuevoId)
    const lineas = elecciones.reduce<Linea[]>((todas, e) => {
      const linea = lineaDeEleccion(e, menu)
      return linea ? agregarLinea(todas, linea) : todas
    }, [])
    if (!lineas.length) return false
    const { iniciar, cambiar } = useBorrador.getState()
    iniciar()
    cambiar(lineas)
    void ir('/operacion/comanda/nueva', { replace: true, state: { revisar: true, perdidas } })
    return true
  }

  // Lo que llega por QR se abre solo, salvo que haya otro pedido a medias.
  useEffect(() => {
    if (recibido !== null && !hayOtro) void ejecutar(async () => exigir(abrir(recibido)))
  }, [])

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
        {recibido !== null && hayOtro ? (
          <>
            <p>Hay otro pedido sin guardar en este equipo.</p>
            <Boton
              className="w-full"
              onClick={() => ejecutar(async () => exigir(abrir(recibido)))}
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
          <>
          <Escaner
            alLeer={(datos) => {
              if (hayOtro) setRecibido(datos)
              else void ejecutar(async () => exigir(abrir(datos)))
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
                else exigir(abrir(datos))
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
          </>
        )}
      </div>
    </>
  )
}

function exigir(abierto: boolean) {
  if (!abierto) throw new ErrorNegocio('Nada de ese pedido está en el menú actual.')
}
