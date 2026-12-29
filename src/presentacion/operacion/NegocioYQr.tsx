import { Printer, Store } from 'lucide-react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { useRef, useState, type FormEvent } from 'react'
import { descargar } from '../componentes/descargar'
import { SelectorFoto } from '../componentes/SelectorFoto'
import { Aviso, Boton, Campo, Encabezado } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { campoNombre } from './campos'

export function NegocioYQr() {
  const { negocio } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error, setError } = useAccion()
  const [nombre, setNombre] = useState(negocio?.nombre ?? '')
  const [logo, setLogo] = useState(negocio?.logo ?? null)
  const [preparando, setPreparando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const url = `${window.location.origin}/`
  const { exportador } = useServicios()
  const descarga = useAccion()
  const lienzo = useRef<HTMLCanvasElement>(null)
  const esLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname)

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardado(false)
    const valido = campoNombre.safeParse(nombre)
    if (!valido.success) return setError(valido.error.issues[0]!.message)
    setGuardado(await ejecutar(() => edicion.guardarNegocio({ nombre: valido.data, logo })))
  }

  const descargarQr = () =>
    descarga.ejecutar(async () =>
      descargar(
        await exportador.tarjetasQr({
          nombre: negocio?.nombre || 'Menú',
          logo: negocio?.logo ?? null,
          url,
          qr: lienzo.current!.toDataURL('image/png'),
        }),
        'qr-para-imprimir.pdf',
      ),
    )

  return (
    <>
      <div className="no-imprimir">
        <Encabezado titulo="Negocio y QR" />
      </div>
      <div className="grid gap-10 md:grid-cols-2">
        <form onSubmit={guardar} className="no-imprimir space-y-5">
          <Campo etiqueta="Nombre del negocio" ayuda="Aparece en el menú de los clientes.">
            <input
              className="entrada"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                setGuardado(false)
              }}
            />
          </Campo>
          <div className="flex items-center gap-5">
            {logo ? (
              <img src={logo} alt="Logo actual" className="sello size-24 object-cover" />
            ) : (
              <div className="flex size-24 items-center justify-center rounded-full bg-trigo-claro text-corteza">
                <Store className="size-8" strokeWidth={1.5} aria-hidden />
              </div>
            )}
            <SelectorFoto
              uso="logo"
              texto="Elegir logo"
              puedeQuitar={!!logo}
              alElegir={(l) => {
                setLogo(l)
                setGuardado(false)
              }}
              alOcupar={setPreparando}
            />
          </div>
          <Aviso>{error}</Aviso>
          <div className="flex items-center gap-4">
            <Boton type="submit" ocupado={ocupado} disabled={preparando}>
              Guardar cambios
            </Boton>
            <span role="status" className="font-bold text-hoja">
              {guardado && 'Cambios guardados'}
            </span>
          </div>
        </form>
        <section className="space-y-4 text-center">
          <h2 className="font-letrero text-3xl font-bold">{negocio?.nombre}</h2>
          <p className="text-lg font-bold">Escanee para ver el menú</p>
          <QRCodeSVG
            value={url}
            level="M"
            marginSize={4}
            fgColor="#2a1306"
            className="mx-auto h-auto w-full max-w-72"
          />
          <p className="break-all">{url}</p>
          <div className="no-imprimir space-y-3">
            {esLocal && (
              <p className="rounded-lg bg-trigo-claro p-3 text-left">
                Este QR solo abre en este computador. Imprima el definitivo cuando la página esté
                publicada.
              </p>
            )}
            <Boton
              variante="secundario"
              icono={Printer}
              ocupado={descarga.ocupado}
              onClick={descargarQr}
            >
              Descargar QR para imprimir
            </Boton>
            <p className="text-sm text-corteza">
              Un PDF con cuatro tarjetas en una hoja. Usa el nombre y el logo guardados.
            </p>
            <Aviso>{descarga.error}</Aviso>
          </div>
          {/* Copia grande del código, de donde sale la imagen del PDF. */}
          <div hidden>
            <QRCodeCanvas ref={lienzo} value={url} level="M" size={900} marginSize={2} fgColor="#2a1306" />
          </div>
        </section>
      </div>
    </>
  )
}
